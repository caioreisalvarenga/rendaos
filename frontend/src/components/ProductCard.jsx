import { useI18n } from '../hooks/useI18n';
import { formatCurrency, formatDate, productTypeLabel, rateLabel } from '../utils/format';

export default function ProductCard({ product, selected, onSelect, onSimulate }) {
  const { t, locale } = useI18n();

  const invest = (e) => {
    e.stopPropagation();
    window.open(product.invest_url, '_blank', 'noopener,noreferrer');
  };

  const handleSimulate = (e) => {
    e.stopPropagation();
    onSelect?.(product);
    onSimulate?.(product);
  };

  const isTesouro = String(product.product_type).startsWith('tesouro_');
  const riskLabel = t(`risk.${product.risk_label}`) || product.risk_label;

  return (
    <article
      className={`product-card ${selected ? 'selected' : ''}`}
      onClick={() => onSelect?.(product)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onSelect?.(product); }}
    >
      <div className="product-card-top">
        <div className="product-card-badges">
          <span className={`badge ${isTesouro ? 'blue' : 'amber'}`}>{productTypeLabel(product.product_type, t)}</span>
          {product.is_tax_exempt && <span className="badge green">{t('products.taxExempt')}</span>}
          {product.has_fgc && <span className="badge green">{t('products.fgc')}</span>}
        </div>
        <span className={`risk-pill risk-${String(product.risk_label).toLowerCase().replace(/\s+/g, '-')}`}>
          {riskLabel}
        </span>
      </div>

      <div className="product-card-main">
        <div>
          <h3 className="product-name">{product.product_name}</h3>
          <div className="product-meta">{product.issuer}{product.distributor && product.distributor !== product.issuer ? ` • ${product.distributor}` : ''}</div>
        </div>
        <div className="product-yield">
          <span className="product-yield-label">{t('products.profitability')}</span>
          <strong className="product-yield-value">{rateLabel(product, locale)}</strong>
        </div>
      </div>

      <div className="product-info-grid">
        <div className="product-info-item">
          <span className="label">{t('products.maturityDate')}</span>
          <span className="value">{formatDate(product.maturity_date, locale)}</span>
        </div>
        <div className="product-info-item">
          <span className="label">{t('products.minInvestment')}</span>
          <span className="value">{product.minimum_investment ? formatCurrency(product.minimum_investment, locale) : '—'}</span>
        </div>
        <div className="product-info-item">
          <span className="label">{t('products.issuer')}</span>
          <span className="value">{product.issuer}</span>
        </div>
      </div>

      <div className="product-card-footer">
        <button className="btn btn-primary btn-sm" onClick={handleSimulate}>{t('products.simulate')}</button>
        <button className="btn btn-secondary btn-sm" onClick={invest}>{t('products.invest')}</button>
      </div>
    </article>
  );
}
