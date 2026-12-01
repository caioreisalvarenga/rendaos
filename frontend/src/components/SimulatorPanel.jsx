import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { formatCurrency, formatPercent, rateLabel } from '../utils/format';

export default function SimulatorPanel({ product }) {
  const [amount, setAmount] = useState(10000);
  const [months, setMonths] = useState(24);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setResult(null);
    setError('');
  }, [product?.id]);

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
      setError(err.message || 'Erro ao simular.');
    } finally {
      setLoading(false);
    }
  };

  const invest = () => {
    if (product?.invest_url) window.open(product.invest_url, '_blank', 'noopener,noreferrer');
  };

  return (
    <aside className="panel">
      <h2>Simulador</h2>
      {!product ? (
        <p className="muted">Selecione um produto para simular.</p>
      ) : (
        <>
          <div className="note" style={{ marginTop: 0 }}>
            <strong>{product.product_name}</strong>
            <div className="small muted" style={{ marginTop: 4 }}>{rateLabel(product)} • {product.issuer}</div>
          </div>

          <form onSubmit={simulate}>
            <div className="field" style={{ marginTop: 16 }}>
              <label>Valor do investimento (R$)</label>
              <input type="number" min="1" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
            </div>
            <div className="field">
              <label>Prazo (meses)</label>
              <input type="number" min="1" step="1" value={months} onChange={(e) => setMonths(e.target.value)} required />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? 'Simulando...' : 'Simular'}</button>
              <button className="btn btn-secondary" type="button" onClick={invest}>Investir</button>
            </div>
          </form>

          {error && <div className="error-msg" style={{ marginTop: 14 }}>{error}</div>}

          {result && (
            <div className="sim-result">
              <div className="result-grid">
                <div className="result-item">
                  <div className="label">Valor bruto final</div>
                  <div className="value">{formatCurrency(result.gross_value)}</div>
                </div>
                <div className="result-item">
                  <div className="label">Rendimento bruto</div>
                  <div className="value">{formatCurrency(result.gross_profit)}</div>
                </div>
                <div className="result-item">
                  <div className="label">IR estimado</div>
                  <div className="value">{result.is_tax_exempt ? 'Isento' : `${formatCurrency(result.ir_amount)} (${formatPercent(result.ir_rate, 1)})`}</div>
                </div>
                <div className="result-item">
                  <div className="label">Taxa B3</div>
                  <div className="value">{formatCurrency(result.b3_fee)}</div>
                </div>
                <div className="result-item highlight" style={{ gridColumn: 'span 2' }}>
                  <div className="label">Valor líquido final</div>
                  <div className="value">{formatCurrency(result.net_value)}</div>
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
