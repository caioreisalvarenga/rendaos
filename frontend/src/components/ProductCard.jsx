import { formatCurrency, formatDate, productTypeLabel, rateLabel } from '../utils/format';

export default function ProductCard({ product, selected, onSelect, onSimulate }) {
  const invest = () => window.open(product.invest_url, '_blank', 'noopener,noreferrer');
  return (
    <div className={`product-card ${selected ? 'selected' : ''}`}>
      <div className="product-header">
        <div>
          <h3 className="product-name">{product.product_name}</h3>
          <div className="product-meta">{product.issuer} • {product.distributor}</div>
        </div>
        <button className="btn btn-secondary" onClick={invest}>Investir</button>
      </div>

      <div className="badges">
        <span className="badge blue">{productTypeLabel(product.product_type)}</span>
        <span className="badge">{product.risk_label}</span>
        {product.is_tax_exempt && <span className="badge green">Isento de IR</span>}
        {product.has_fgc && <span className="badge green">Coberto pelo FGC</span>}
      </div>

      <div className="product-stats">
        <div className="stat">
          <div className="stat-label">Rentabilidade</div>
          <div className="stat-value">{rateLabel(product)}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Vencimento</div>
          <div className="stat-value">{formatDate(product.maturity_date)}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Mínimo</div>
          <div className="stat-value">{product.minimum_investment ? formatCurrency(product.minimum_investment) : '-'}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Risco</div>
          <div className="stat-value">{product.risk_label}</div>
        </div>
      </div>

      {product.product_type === 'cdb' && (
        <div className="small muted">
          Regra FGC 2026: bancos com captação agressiva via CDB têm novas exigências e teto de captação garantida reduzido.
        </div>
      )}

      <div className="card-actions">
        <button className="btn btn-primary" onClick={() => { onSelect(product); onSimulate(product); }}>Simular</button>
        <button className="btn btn-secondary" onClick={() => onSelect(product)}>Selecionar</button>
      </div>
    </div>
  );
}
