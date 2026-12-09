import { useMemo, useState } from 'react';
import { useI18n } from '../hooks/useI18n';
import { formatCurrency, formatPercent, productTypeLabel, rateLabel } from '../utils/format';
import { recommendProducts, GOAL_PRESETS } from '../utils/recommendations';

export default function AdvisorPanel({ products, onSimulate }) {
  const { t, locale } = useI18n();
  const [amount, setAmount] = useState(10000);
  const [objective, setObjective] = useState('');
  const [horizon, setHorizon] = useState('any');
  const [results, setResults] = useState(null);

  const presets = [
    { id: 'profit', label: t('advisor.presetProfit'), text: t('advisor.presetProfitText') },
    { id: 'emergency', label: t('advisor.presetEmergency'), text: t('advisor.presetEmergencyText') },
    { id: 'safety', label: t('advisor.presetSafety'), text: t('advisor.presetSafetyText') },
    { id: 'taxFree', label: t('advisor.presetTaxFree'), text: t('advisor.presetTaxFreeText') },
  ];

  const run = (obj = objective) => {
    const recs = recommendProducts(products, { amount: Number(amount) || 10000, objective: obj, horizon, locale });
    setResults(recs);
    if (obj !== objective) setObjective(obj);
  };

  const reasonLabel = (r) => t(`advisor.reason.${r}`) || r;

  return (
    <section className="panel advisor-panel">
      <div className="advisor-head">
        <div>
          <div className="eyebrow">{t('advisor.eyebrow')}</div>
          <h2 style={{ marginBottom: 6 }}>{t('advisor.title')}</h2>
          <p className="muted small" style={{ margin: 0, maxWidth: 760, lineHeight: 1.6 }}>{t('advisor.subtitle')}</p>
        </div>
        <div className="advisor-badge">✨ {t('advisor.badge')}</div>
      </div>


      <p className="small muted" style={{ marginTop: -6, marginBottom: 14, lineHeight: 1.6 }}>
        {t('advisor.optionalNote')}
      </p>
      <div className="advisor-form">
        <div className="field" style={{ marginBottom: 0 }}>
          <label>{t('advisor.amountLabel')}</label>
          <input type="number" min="1" step="100" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="10000" />
        </div>
        <div className="field" style={{ marginBottom: 0 }}>
          <label>{t('advisor.horizonLabel')}</label>
          <select value={horizon} onChange={(e) => setHorizon(e.target.value)}>
            <option value="any">{t('advisor.horizonAny')}</option>
            <option value="short">{t('advisor.horizonShort')}</option>
            <option value="medium">{t('advisor.horizonMedium')}</option>
            <option value="long">{t('advisor.horizonLong')}</option>
          </select>
        </div>
        <div className="field advisor-objective" style={{ marginBottom: 0 }}>
          <label>{t('advisor.objectiveLabel')}</label>
          <input value={objective} onChange={(e) => setObjective(e.target.value)} placeholder={t('advisor.objectivePlaceholder')} />
        </div>
        <div className="advisor-action">
          <label className="advisor-action-label">&nbsp;</label>
          <button className="btn btn-primary" onClick={() => run()} disabled={!products?.length}>{t('advisor.cta')}</button>
        </div>
      </div>

      <div className="advisor-presets">
        <span className="small muted">{t('advisor.quickGoals')}:</span>
        {presets.map((p) => (
          <button key={p.id} type="button" className="chip-btn" onClick={() => run(p.text)}>{p.label}</button>
        ))}
      </div>

      {results && (
        <div className="advisor-results">
          <div className="advisor-results-head">
            <h3 style={{ margin: 0 }}>{t('advisor.resultsTitle')}</h3>
            <span className="small muted">{t('advisor.resultsFor', { amount: formatCurrency(Number(amount) || 10000, locale) })}</span>
          </div>
          <div className="advisor-cards">
            {results.map(({ product: p, netAnnual, netProfit, months, reasons }, idx) => (
              <div key={p.id} className={`advisor-rec ${idx === 0 ? 'best' : ''}`}>
                <div className="advisor-rec-top">
                  <span className={`badge ${idx === 0 ? 'gold' : 'blue'}`}>{idx === 0 ? `★ ${t('advisor.bestMatch')}` : `#${idx + 1}`}</span>
                  <span className="small muted">{productTypeLabel(p.product_type, t)}</span>
                </div>
                <div className="advisor-rec-name">{p.product_name}</div>
                <div className="small muted" style={{ marginBottom: 10 }}>{p.issuer} · {rateLabel(p, locale)}</div>
                <div className="advisor-rec-metrics">
                  <div className="advisor-rec-metric">
                    <span className="label">{t('products.netAnnual')}</span>
                    <strong className="positive">{formatPercent(netAnnual, 2, locale)}</strong>
                  </div>
                  <div className="advisor-rec-metric">
                    <span className="label">{t('advisor.estimatedProfit')}</span>
                    <strong>{formatCurrency(netProfit, locale)}</strong>
                  </div>
                  <div className="advisor-rec-metric">
                    <span className="label">{t('advisor.term')}</span>
                    <strong>{months} {locale === 'en-US' ? 'mo.' : 'meses'}</strong>
                  </div>
                </div>
                <div className="advisor-reasons">
                  {reasons.map((r) => <span key={r} className="reason-chip">{reasonLabel(r)}</span>)}
                </div>
                <button className="btn btn-primary btn-sm" style={{ width: '100%', marginTop: 'auto' }} onClick={() => onSimulate?.(p, Number(amount) || 10000)}>
                  {t('advisor.simulateThis')}
                </button>
              </div>
            ))}
          </div>
          <p className="small muted" style={{ marginTop: 12, marginBottom: 0 }}>{t('advisor.disclaimer')}</p>
        </div>
      )}
    </section>
  );
}
