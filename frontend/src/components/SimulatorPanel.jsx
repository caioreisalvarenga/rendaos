import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useI18n } from '../hooks/useI18n';
import { formatCurrency, formatPercent, monthsUntilMaturity, rateLabel } from '../utils/format';

export default function SimulatorPanel({ product }) {
  const { t, locale } = useI18n();
  const derivedMonths = monthsUntilMaturity(product?.maturity_date);
  const [amount, setAmount] = useState(10000);
  const [months, setMonths] = useState(derivedMonths ?? 24);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setMonths(derivedMonths ?? 24);
    setResult(null);
    setError('');
  }, [product?.id, derivedMonths]);

  const simulate = async (e) => {
    e?.preventDefault?.();
    if (!product) return;
    setLoading(true);
    setError('');
    try {
      const data = await api.post('/api/simulate', {
        product_id: product.id,
        amount: Number(amount),
        months: Number(months),
      });
      setResult(data);
    } catch (err) {
      setError(err.message || t('simulatorPanel.simulateError'));
    } finally {
      setLoading(false);
    }
  };

  const invest = () => {
    if (product?.invest_url) window.open(product.invest_url, '_blank', 'noopener,noreferrer');
  };

  return (
    <aside className="panel">
      <h2>{t('simulatorPanel.title')}</h2>
      {!product ? (
        <p className="muted">{t('simulatorPanel.selectProduct')}</p>
      ) : (
        <>
          <div className="note" style={{ marginTop: 0 }}>
            <strong>{product.product_name}</strong>
            <div className="small muted" style={{ marginTop: 4 }}>{rateLabel(product, locale)} • {product.issuer}</div>
          </div>

          <form onSubmit={simulate}>
            <div className="field" style={{ marginTop: 16 }}>
              <label>{t('simulatorPanel.amount')}</label>
              <input type="number" min="1" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
            </div>
            <div className="field">
              <label>{t('simulatorPanel.term')}</label>
              <input type="number" min="1" step="1" value={months} readOnly disabled required />
              <div className="small muted" style={{ marginTop: 6 }}>{t('simulatorPanel.termAuto')}</div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? t('simulatorPanel.simulating') : t('simulatorPanel.simulate')}</button>
              <button className="btn btn-secondary" type="button" onClick={invest}>{t('simulatorPanel.invest')}</button>
            </div>
          </form>

          {error && <div className="error-msg" style={{ marginTop: 14 }}>{error}</div>}

          {result && (
            <div className="sim-result">
              <div className="result-grid">
                <div className="result-item">
                  <div className="label">{t('simulatorPanel.grossFinal')}</div>
                  <div className="value">{formatCurrency(result.gross_value, locale)}</div>
                </div>
                <div className="result-item">
                  <div className="label">{t('simulatorPanel.grossProfit')}</div>
                  <div className="value">{formatCurrency(result.gross_profit, locale)}</div>
                </div>
                <div className="result-item">
                  <div className="label">{t('simulatorPanel.estimatedIr')}</div>
                  <div className="value">{result.is_tax_exempt ? t('simulatorPanel.exempt') : `${formatCurrency(result.ir_amount, locale)} (${formatPercent(result.ir_rate, 1, locale)})`}</div>
                </div>
                <div className="result-item">
                  <div className="label">{t('simulatorPanel.b3Fee')}</div>
                  <div className="value">{formatCurrency(result.b3_fee, locale)}</div>
                </div>
                <div className="result-item highlight" style={{ gridColumn: 'span 2' }}>
                  <div className="label">{t('simulatorPanel.netFinal')}</div>
                  <div className="value">{formatCurrency(result.net_value, locale)}</div>
                </div>
              </div>
              {result.alerts?.map((a, i) => <div key={i} className="alert">{a}</div>)}
            </div>
          )}
        </>
      )}
    </aside>
  );
}
