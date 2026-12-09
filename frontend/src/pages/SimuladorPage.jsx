import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../api/client';
import { useI18n } from '../hooks/useI18n';
import { useProducts } from '../hooks/useProducts';
import { useSimulations } from '../hooks/useSimulations';
import { formatCurrency, formatPercent, monthsUntilMaturity, productTypeLabel } from '../utils/format';
import AdvisorPanel from '../components/AdvisorPanel';

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const emptyForm = {
  name: '',
  product_id: '',
  amount: 10000,
  months: 24,
  photo_data: null,
};

export default function SimuladorPage() {
  const location = useLocation();
  const { t, locale } = useI18n();
  const { allProducts } = useProducts();
  const { simulations, loading, error, create, update, remove, toggleFavorite, setError } = useSimulations();

  const [view, setView] = useState('list'); // list | detail | form
  const [selectedSim, setSelectedSim] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [simResult, setSimResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [photoMsg, setPhotoMsg] = useState('');
  const [isClean, setIsClean] = useState(false);
  const [showAdvisor, setShowAdvisor] = useState(false);

  const handleAdvisorSimulate = (p, suggestedAmount) => {
    if (!p?.id) return;
    setIsClean(false);
    setEditingId(null);
    setSimResult(null);
    setSelectedSim(null);
    setForm((prev) => ({
      ...prev,
      product_id: p.id,
      name: `${t('simulator.newSimulationTitle')} - ${p.product_name}`,
      amount: Number(suggestedAmount) || prev.amount || 10000,
    }));
    setView('form');
    setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 50);
  };

  const selectedProduct = useMemo(
    () => allProducts.find((p) => p.id === form.product_id) || null,
    [allProducts, form.product_id]
  );

  const derivedMonths = selectedProduct ? monthsUntilMaturity(selectedProduct.maturity_date) : null;

  useEffect(() => {
    if (derivedMonths == null) return;
    setForm((prev) => (prev.months === derivedMonths ? prev : { ...prev, months: derivedMonths }));
  }, [derivedMonths]);

  const detailSim = useMemo(
    () => (selectedSim ? simulations.find((s) => s.id === selectedSim.id) || selectedSim : null),
    [selectedSim, simulations]
  );

  useEffect(() => {
    const p = location.state?.product;
    if (p?.id) {
      setIsClean(false);
      setForm((prev) => ({
        ...prev,
        product_id: p.id,
        name: prev.name || `${t('simulator.newSimulationTitle')} - ${p.product_name}`,
      }));
      setView('form');
    }
  }, [location.state, t]);

  const setField = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setSimResult(null);
    setPhotoMsg('');
  };

  const openNew = () => {
    resetForm();
    setSelectedSim(null);
    setIsClean(true);
    setView('form');
  };

  const openDetail = (s) => {
    setSelectedSim(s);
    setView('detail');
  };

  const startEdit = (s) => {
    setEditingId(s.id);
    setSelectedSim(s);
    setIsClean(false);
    setForm({
      name: s.name || '',
      product_id: s.product_id || '',
      amount: s.amount ?? 10000,
      months: s.months ?? 24,
      photo_data: s.photo_data || null,
    });
    setSimResult(s.result_json || null);
    setPhotoMsg(s.photo_data ? t('simulator.attachedPhoto') : '');
    setView('form');
  };

  const onPhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError(t('simulator.photoTooLarge'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      const dataUrl = await fileToDataUrl(file);
      const res = await api.post('/api/simulations/parse-photo', { imageData: dataUrl });
      setField('photo_data', res.photo_data || dataUrl);
      setPhotoMsg(res.message || t('simulator.photoReceived'));
      if (!form.name) setField('name', `${t('simulator.newSimulationTitle')} ${new Date().toLocaleDateString(locale)}`);
    } catch (err) {
      setError(err.message || t('simulator.photoError'));
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const runSimulation = async () => {
    if (!form.product_id) return setError(t('simulator.selectProductError'));
    setBusy(true);
    setError('');
    try {
      const data = await api.post('/api/simulate', {
        product_id: form.product_id,
        amount: Number(form.amount),
        months: Number(form.months),
      });
      setSimResult(data);
      if (!form.name) setField('name', `${t('simulator.newSimulationTitle')} - ${data.product_name}`);
    } catch (err) {
      setError(err.message || t('simulator.simulateError'));
    } finally {
      setBusy(false);
    }
  };

  const saveSimulation = async () => {
    if (!form.name.trim()) return setError(t('simulator.nameRequired'));
    setBusy(true);
    setError('');
    try {
      const payload = {
        name: form.name.trim(),
        product_id: form.product_id || null,
        product_name: simResult?.product_name || selectedProduct?.product_name || null,
        product_type: selectedProduct?.product_type || null,
        issuer: selectedProduct?.issuer || null,
        amount: Number(form.amount),
        months: Number(form.months),
        gross_value: simResult?.gross_value ?? null,
        net_value: simResult?.net_value ?? null,
        ir_amount: simResult?.ir_amount ?? null,
        b3_fee: simResult?.b3_fee ?? null,
        is_tax_exempt: !!simResult?.is_tax_exempt,
        result_json: simResult,
        photo_data: form.photo_data || null,
      };
      let saved;
      if (editingId) saved = await update(editingId, payload);
      else saved = await create(payload);
      setSelectedSim(saved);
      resetForm();
      setView('detail');
    } catch (err) {
      setError(err.message || t('simulator.saveError'));
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm(t('simulator.deleteConfirm'))) return;
    setBusy(true);
    setError('');
    try {
      await remove(id);
      if (selectedSim?.id === id) setSelectedSim(null);
      if (editingId === id) resetForm();
      setView('list');
    } catch (err) {
      setError(err.message || t('simulator.deleteError'));
    } finally {
      setBusy(false);
    }
  };

  const renderResult = (result) => {
    if (!result) return <div className="muted small">{t('simulator.noResult')}</div>;
    return (
      <div className="sim-result" style={{ marginTop: 0, borderTop: 0, paddingTop: 0 }}>
        <div className="result-grid">
          <div className="result-item"><div className="label">{t('simulator.grossFinal')}</div><div className="value">{formatCurrency(result.gross_value, locale)}</div></div>
          <div className="result-item"><div className="label">{t('simulator.grossProfit')}</div><div className="value">{formatCurrency(result.gross_profit, locale)}</div></div>
          <div className="result-item"><div className="label">{t('simulator.estimatedIr')}</div><div className="value">{result.is_tax_exempt ? t('simulator.exempt') : `${formatCurrency(result.ir_amount, locale)} (${formatPercent(result.ir_rate, 1, locale)})`}</div></div>
          <div className="result-item"><div className="label">{t('simulator.b3Fee')}</div><div className="value">{formatCurrency(result.b3_fee, locale)}</div></div>
          <div className="result-item highlight" style={{ gridColumn: 'span 2' }}><div className="label">{t('simulator.netFinal')}</div><div className="value">{formatCurrency(result.net_value, locale)}</div></div>
        </div>
        {result.alerts?.map((a, i) => <div key={i} className="alert">{a}</div>)}
      </div>
    );
  };

  return (
    <div>
      <div className="hero" style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div>
          <h1>{t('simulator.title')}</h1>
          <p>{t('simulator.subtitle')}</p>
        </div>
        {view === 'list' ? (
          <button className="btn btn-primary btn-sm" onClick={openNew}>{t('simulator.newSimulation')}</button>
        ) : (
          <button className="btn btn-secondary btn-sm" onClick={() => { resetForm(); setView('list'); }}>{t('simulator.backToList')}</button>
        )}
      </div>

      {error && <div className="error-msg">{error}</div>}

      <div style={{ marginBottom: 20 }}>
        <button className="btn btn-secondary" onClick={() => setShowAdvisor((v) => !v)} style={{ marginBottom: showAdvisor ? 12 : 0 }}>
          {showAdvisor ? t('advisor.hide') : `? ${t('advisor.show')}`}
        </button>
        {showAdvisor && <AdvisorPanel products={allProducts} onSimulate={handleAdvisorSimulate} />}
      </div>

      {view === 'list' && (
        <section>
          <div className="products-toolbar" style={{ marginTop: 0 }}>
            <div>
              <h2 className="products-toolbar-title">{t('simulator.listTitle')}</h2>
              <p className="small muted" style={{ margin: '4px 0 0' }}>
                {loading ? t('simulator.loading') : `${simulations.length} ${simulations.length === 1 ? (locale === 'pt-BR' ? 'simulação' : 'simulation') : (locale === 'pt-BR' ? 'simulações' : 'simulations')}`}
              </p>
            </div>
          </div>
          {loading ? (
            <div className="panel page-loading">{t('simulator.loading')}</div>
          ) : simulations.length === 0 ? (
            <div className="panel products-empty">
              <strong>{t('simulator.empty')}</strong>
              <span className="muted small" style={{ marginBottom: 8 }}>{locale === 'pt-BR' ? 'Crie uma simulação para começar a comparar.' : 'Create a simulation to start comparing.'}</span>
              <button className="btn btn-primary btn-sm" onClick={openNew}>{t('simulator.createFirst')}</button>
            </div>
          ) : (
            <div className="sim-poster-grid">
              {simulations.map((s) => (
                <article key={s.id} className={`sim-poster ${s.is_favorite ? 'favorite' : ''}`} onClick={() => openDetail(s)}>
                  <div className="sim-poster-top">
                    <div>
                      <div className="sim-poster-title">{s.is_favorite ? '★ ' : ''}{s.name}</div>
                      <div className="small muted">{s.product_name || t('simulator.productNotInformed')}</div>
                    </div>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={(e) => { e.stopPropagation(); toggleFavorite(s.id); }}
                      title={t('simulator.favorite')}
                    >
                      {s.is_favorite ? '★' : '☆'}
                    </button>
                  </div>

                  <div className="sim-poster-body">
                    <div className="sim-poster-metric"><span className="label">{t('simulator.amount')}</span><strong>{formatCurrency(s.amount, locale)}</strong></div>
                    <div className="sim-poster-metric"><span className="label">{t('simulator.term')}</span><strong>{t('simulator.monthsSuffix', { count: s.months })}</strong></div>
                    <div className="sim-poster-metric"><span className="label">{t('simulator.net')}</span><strong>{s.net_value != null ? formatCurrency(s.net_value, locale) : '-'}</strong></div>
                    <div className="sim-poster-metric"><span className="label">{t('simulator.type')}</span><strong>{s.product_type ? productTypeLabel(s.product_type, t) : '-'}</strong></div>
                  </div>

                  {s.photo_data && <img src={s.photo_data} alt={t('simulator.attachedPhoto')} className="sim-poster-photo" />}

                  <div className="sim-poster-actions" onClick={(e) => e.stopPropagation()}>
                    <button className="btn btn-secondary btn-sm" onClick={() => openDetail(s)}>{t('common.view')}</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => startEdit(s)}>{t('common.edit')}</button>
                    <button className="btn btn-secondary btn-sm danger-text" onClick={() => onDelete(s.id)}>{t('common.delete')}</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {view === 'detail' && detailSim && (
        <section className="panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap', marginBottom: 16 }}>
            <div>
              <h2 style={{ marginBottom: 4 }}>{detailSim.is_favorite ? '★ ' : ''}{detailSim.name}</h2>
              <div className="muted small">{detailSim.product_name || t('simulator.productNotInformed')} {detailSim.issuer ? `• ${detailSim.issuer}` : ''}</div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-secondary btn-sm" onClick={() => toggleFavorite(detailSim.id)}>{detailSim.is_favorite ? t('simulator.favorited') : t('simulator.notFavorited')}</button>
              <button className="btn btn-secondary btn-sm" onClick={() => startEdit(detailSim)}>{t('common.edit')}</button>
              <button className="btn btn-secondary btn-sm danger-text" onClick={() => onDelete(detailSim.id)}>{t('common.delete')}</button>
            </div>
          </div>

          <div className="sim-poster-body" style={{ marginBottom: 16 }}>
            <div className="sim-poster-metric"><span className="label">{t('simulator.investedAmount')}</span><strong>{formatCurrency(detailSim.amount, locale)}</strong></div>
            <div className="sim-poster-metric"><span className="label">{t('simulator.term')}</span><strong>{t('simulator.monthsSuffix', { count: detailSim.months })}</strong></div>
            <div className="sim-poster-metric"><span className="label">{t('simulator.type')}</span><strong>{detailSim.product_type ? productTypeLabel(detailSim.product_type, t) : '-'}</strong></div>
            <div className="sim-poster-metric"><span className="label">{t('simulator.net')}</span><strong>{detailSim.net_value != null ? formatCurrency(detailSim.net_value, locale) : '-'}</strong></div>
          </div>

          {renderResult(detailSim.result_json)}

          {detailSim.photo_data && (
            <div style={{ marginTop: 16 }}>
              <h3>{t('simulator.attachedPhoto')}</h3>
              <img src={detailSim.photo_data} alt={t('simulator.attachedPhoto')} className="photo-preview" />
            </div>
          )}
        </section>
      )}

      {view === 'form' && (
        <section className="panel">
          <h2>{editingId ? t('simulator.editSimulation') : t('simulator.newSimulationTitle')}</h2>

          <div className="field">
            <label>{t('simulator.name')}</label>
            <input value={form.name} onChange={(e) => setField('name', e.target.value)} placeholder={t('simulator.namePlaceholder')} />
          </div>

          <div className="field">
            <label>{t('simulator.product')}</label>
            <select value={form.product_id} onChange={(e) => setField('product_id', e.target.value)}>
              <option value="">{t('simulator.selectProduct')}</option>
              {allProducts.map((p) => (
                <option key={p.id} value={p.id}>{p.product_name} — {p.issuer}</option>
              ))}
            </select>
          </div>

          <div className="sim-form-grid">
            <div className="field">
              <label>{t('simulator.amount')}</label>
              <input type="number" min="1" step="0.01" value={form.amount} onChange={(e) => setField('amount', e.target.value)} />
            </div>
            <div className="field">
              <label>{t('simulator.termMonths')}</label>
              <input type="number" min="1" step="1" value={derivedMonths ?? form.months} readOnly disabled />
              <div className="small muted" style={{ marginTop: 6 }}>
                {selectedProduct ? t('simulator.termAuto') : t('simulator.termSelectProduct')}
              </div>
            </div>
          </div>

          {isClean && !editingId && (
            <div className="field">
              <label>{t('simulator.attachPhoto')}</label>
              <input type="file" accept="image/*" onChange={onPhotoChange} />
              <div className="small muted" style={{ marginTop: 6 }}>{t('simulator.photoHint')}</div>
            </div>
          )}

          {photoMsg && <div className="note">{photoMsg}</div>}
          {form.photo_data && (
            <div className="photo-preview-wrap">
              <img src={form.photo_data} alt={t('simulator.attachedPhoto')} className="photo-preview" />
              <button type="button" className="btn btn-secondary" onClick={() => { setField('photo_data', null); setPhotoMsg(''); }}>{t('simulator.removePhoto')}</button>
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
            <button className="btn btn-primary" onClick={runSimulation} disabled={busy}>{busy ? t('simulator.processing') : t('simulator.simulate')}</button>
            <button className="btn btn-secondary" onClick={saveSimulation} disabled={busy}>{editingId ? t('simulator.saveChanges') : t('simulator.save')}</button>
            <button className="btn btn-secondary" onClick={() => { resetForm(); setView('list'); }} disabled={busy}>{t('common.cancel')}</button>
          </div>

          {simResult && (
            <div style={{ marginTop: 16 }}>
              <h3>{t('simulator.result')}</h3>
              {renderResult(simResult)}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
