import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../api/client';
import { useProducts } from '../hooks/useProducts';
import { useSimulations } from '../hooks/useSimulations';
import { formatCurrency, formatPercent, productTypeLabel } from '../utils/format';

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
  const { allProducts } = useProducts();
  const { simulations, loading, error, create, update, remove, toggleFavorite, setError } = useSimulations();

  const [view, setView] = useState('list'); // list | detail | form
  const [selectedSim, setSelectedSim] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [simResult, setSimResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [photoMsg, setPhotoMsg] = useState('');

  const selectedProduct = useMemo(
    () => allProducts.find((p) => p.id === form.product_id) || null,
    [allProducts, form.product_id]
  );

  const detailSim = useMemo(
    () => (selectedSim ? simulations.find((s) => s.id === selectedSim.id) || selectedSim : null),
    [selectedSim, simulations]
  );

  useEffect(() => {
    const p = location.state?.product;
    if (p?.id) {
      setForm((prev) => ({
        ...prev,
        product_id: p.id,
        name: prev.name || `Simulação - ${p.product_name}`,
      }));
      setView('form');
    }
  }, [location.state]);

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
    setView('form');
  };

  const openDetail = (s) => {
    setSelectedSim(s);
    setView('detail');
  };

  const startEdit = (s) => {
    setEditingId(s.id);
    setSelectedSim(s);
    setForm({
      name: s.name || '',
      product_id: s.product_id || '',
      amount: s.amount ?? 10000,
      months: s.months ?? 24,
      photo_data: s.photo_data || null,
    });
    setSimResult(s.result_json || null);
    setPhotoMsg(s.photo_data ? 'Simulação com foto anexada.' : '');
    setView('form');
  };

  const onPhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('A imagem deve ter no máximo 5MB.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const dataUrl = await fileToDataUrl(file);
      const res = await api.post('/api/simulations/parse-photo', { imageData: dataUrl });
      setField('photo_data', res.photo_data || dataUrl);
      setPhotoMsg(res.message || 'Foto anexada. Preencha os dados e salve a simulação.');
      if (!form.name) setField('name', `Simulação por foto ${new Date().toLocaleDateString('pt-BR')}`);
    } catch (err) {
      setError(err.message || 'Erro ao processar foto.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const runSimulation = async () => {
    if (!form.product_id) return setError('Selecione um produto.');
    setBusy(true);
    setError('');
    try {
      const data = await api.post('/api/simulate', {
        product_id: form.product_id,
        amount: Number(form.amount),
        months: Number(form.months),
      });
      setSimResult(data);
      if (!form.name) setField('name', `Simulação - ${data.product_name}`);
    } catch (err) {
      setError(err.message || 'Erro ao simular.');
    } finally {
      setBusy(false);
    }
  };

  const saveSimulation = async () => {
    if (!form.name.trim()) return setError('Informe um nome para a simulação.');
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
      setError(err.message || 'Erro ao salvar simulação.');
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm('Excluir esta simulação?')) return;
    setBusy(true);
    setError('');
    try {
      await remove(id);
      if (selectedSim?.id === id) setSelectedSim(null);
      if (editingId === id) resetForm();
      setView('list');
    } catch (err) {
      setError(err.message || 'Erro ao excluir.');
    } finally {
      setBusy(false);
    }
  };

  const renderResult = (result) => {
    if (!result) return <div className="muted small">Sem resultado simulado salvo.</div>;
    return (
      <div className="sim-result" style={{ marginTop: 0, borderTop: 0, paddingTop: 0 }}>
        <div className="result-grid">
          <div className="result-item"><div className="label">Valor bruto final</div><div className="value">{formatCurrency(result.gross_value)}</div></div>
          <div className="result-item"><div className="label">Rendimento bruto</div><div className="value">{formatCurrency(result.gross_profit)}</div></div>
          <div className="result-item"><div className="label">IR estimado</div><div className="value">{result.is_tax_exempt ? 'Isento' : `${formatCurrency(result.ir_amount)} (${formatPercent(result.ir_rate, 1)})`}</div></div>
          <div className="result-item"><div className="label">Taxa B3</div><div className="value">{formatCurrency(result.b3_fee)}</div></div>
          <div className="result-item highlight" style={{ gridColumn: 'span 2' }}><div className="label">Valor líquido final</div><div className="value">{formatCurrency(result.net_value)}</div></div>
        </div>
        {result.alerts?.map((a, i) => <div key={i} className="alert">{a}</div>)}
      </div>
    );
  };

  return (
    <div>
      <div className="hero" style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div>
          <h1>Simulador</h1>
          <p>Gerencie suas simulações de forma simples: crie, visualize, edite, favorite ou exclua.</p>
        </div>
        {view === 'list' ? (
          <button className="btn btn-primary btn-sm" onClick={openNew}>+ Nova simulação</button>
        ) : (
          <button className="btn btn-secondary btn-sm" onClick={() => { resetForm(); setView('list'); }}>Voltar para lista</button>
        )}
      </div>

      {error && <div className="error-msg">{error}</div>}

      {view === 'list' && (
        <section>
          {loading ? (
            <div className="panel page-loading">Carregando simulações...</div>
          ) : simulations.length === 0 ? (
            <div className="panel" style={{ textAlign: 'center', padding: 32 }}>
              <p className="muted" style={{ marginBottom: 16 }}>Você ainda não tem simulações salvas.</p>
              <button className="btn btn-primary" onClick={openNew}>Criar primeira simulação</button>
            </div>
          ) : (
            <div className="sim-poster-grid">
              {simulations.map((s) => (
                <article key={s.id} className={`sim-poster ${s.is_favorite ? 'favorite' : ''}`} onClick={() => openDetail(s)}>
                  <div className="sim-poster-top">
                    <div>
                      <div className="sim-poster-title">{s.is_favorite ? '★ ' : ''}{s.name}</div>
                      <div className="small muted">{s.product_name || 'Produto não informado'}</div>
                    </div>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={(e) => { e.stopPropagation(); toggleFavorite(s.id); }}
                      title="Favoritar"
                    >
                      {s.is_favorite ? '★' : '☆'}
                    </button>
                  </div>

                  <div className="sim-poster-body">
                    <div className="sim-poster-metric"><span className="label">Valor</span><strong>{formatCurrency(s.amount)}</strong></div>
                    <div className="sim-poster-metric"><span className="label">Prazo</span><strong>{s.months} meses</strong></div>
                    <div className="sim-poster-metric"><span className="label">Líquido</span><strong>{s.net_value != null ? formatCurrency(s.net_value) : '-'}</strong></div>
                    <div className="sim-poster-metric"><span className="label">Tipo</span><strong>{s.product_type ? productTypeLabel(s.product_type) : '-'}</strong></div>
                  </div>

                  {s.photo_data && <img src={s.photo_data} alt="Foto da simulação" className="sim-poster-photo" />}

                  <div className="sim-poster-actions" onClick={(e) => e.stopPropagation()}>
                    <button className="btn btn-secondary btn-sm" onClick={() => openDetail(s)}>Ver</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => startEdit(s)}>Editar</button>
                    <button className="btn btn-secondary btn-sm danger-text" onClick={() => onDelete(s.id)}>Excluir</button>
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
              <div className="muted small">{detailSim.product_name || 'Produto não informado'} {detailSim.issuer ? `• ${detailSim.issuer}` : ''}</div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-secondary btn-sm" onClick={() => toggleFavorite(detailSim.id)}>{detailSim.is_favorite ? '★ Favorita' : '☆ Favoritar'}</button>
              <button className="btn btn-secondary btn-sm" onClick={() => startEdit(detailSim)}>Editar</button>
              <button className="btn btn-secondary btn-sm danger-text" onClick={() => onDelete(detailSim.id)}>Excluir</button>
            </div>
          </div>

          <div className="sim-poster-body" style={{ marginBottom: 16 }}>
            <div className="sim-poster-metric"><span className="label">Valor investido</span><strong>{formatCurrency(detailSim.amount)}</strong></div>
            <div className="sim-poster-metric"><span className="label">Prazo</span><strong>{detailSim.months} meses</strong></div>
            <div className="sim-poster-metric"><span className="label">Tipo</span><strong>{detailSim.product_type ? productTypeLabel(detailSim.product_type) : '-'}</strong></div>
            <div className="sim-poster-metric"><span className="label">Líquido</span><strong>{detailSim.net_value != null ? formatCurrency(detailSim.net_value) : '-'}</strong></div>
          </div>

          {renderResult(detailSim.result_json)}

          {detailSim.photo_data && (
            <div style={{ marginTop: 16 }}>
              <h3>Foto anexada</h3>
              <img src={detailSim.photo_data} alt="Foto da simulação" className="photo-preview" />
            </div>
          )}
        </section>
      )}

      {view === 'form' && (
        <section className="panel">
          <h2>{editingId ? 'Editar simulação' : 'Nova simulação'}</h2>

          <div className="field">
            <label>Nome da simulação</label>
            <input value={form.name} onChange={(e) => setField('name', e.target.value)} placeholder="Ex: Reserva de emergência" />
          </div>

          <div className="field">
            <label>Produto</label>
            <select value={form.product_id} onChange={(e) => setField('product_id', e.target.value)}>
              <option value="">Selecione um produto</option>
              {allProducts.map((p) => (
                <option key={p.id} value={p.id}>{p.product_name} — {p.issuer}</option>
              ))}
            </select>
          </div>

          <div className="sim-form-grid">
            <div className="field">
              <label>Valor (R$)</label>
              <input type="number" min="1" step="0.01" value={form.amount} onChange={(e) => setField('amount', e.target.value)} />
            </div>
            <div className="field">
              <label>Prazo (meses)</label>
              <input type="number" min="1" step="1" value={form.months} onChange={(e) => setField('months', e.target.value)} />
            </div>
          </div>

          <div className="field">
            <label>Criar a partir de uma foto</label>
            <input type="file" accept="image/*" onChange={onPhotoChange} />
            <div className="small muted" style={{ marginTop: 6 }}>Anexe uma foto do investimento/proposta. A foto será salva na simulação.</div>
          </div>

          {photoMsg && <div className="note">{photoMsg}</div>}
          {form.photo_data && (
            <div className="photo-preview-wrap">
              <img src={form.photo_data} alt="Foto da simulação" className="photo-preview" />
              <button type="button" className="btn btn-secondary" onClick={() => { setField('photo_data', null); setPhotoMsg(''); }}>Remover foto</button>
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
            <button className="btn btn-primary" onClick={runSimulation} disabled={busy}>{busy ? 'Processando...' : 'Simular'}</button>
            <button className="btn btn-secondary" onClick={saveSimulation} disabled={busy}>{editingId ? 'Salvar alterações' : 'Salvar simulação'}</button>
            <button className="btn btn-secondary" onClick={() => { resetForm(); setView('list'); }} disabled={busy}>Cancelar</button>
          </div>

          {simResult && (
            <div style={{ marginTop: 16 }}>
              <h3>Resultado</h3>
              {renderResult(simResult)}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
