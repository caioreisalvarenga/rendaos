import { useI18n } from '../hooks/useI18n';
import { formatCurrency, formatDate, formatPercent, productTypeLabel, rateLabel } from '../utils/format';

export default function ProductCard({ product, selected, onSelect, onSimulate, rank }) {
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
  const est = product._est;
  const riskKey = String(product.risk_label).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-');

  return (
    <article
      className={`product-card ${selected ? 'selected' : ''} ${rank != null && rank <= 3 ? 'top-rank' : ''}`}
      onClick={() => onSelect?.(product)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onSelect?.(product); }}
    >
      <div className="product-card-top">
        <div className="product-card-badges">
          {rank != null && rank <= 3 && <span className="badge gold">#{rank} {t('products.bestBadge')}</span>}
          <span className={`badge ${isTesouro ? 'blue' : 'amber'}`}>{productTypeLabel(product.product_type, t)}</span>
          {product.is_tax_exempt && <span className="badge green">{t('products.taxExempt')}</span>}
          {product.has_fgc && <span className="badge green">{t('products.fgc')}</span>}
        </div>
        <span className={`risk-pill risk-${riskKey}`}>{riskLabel}</span>
      </div>

      <div className="product-card-main">
        <div>
          <h3 className="product-name">{product.product_name}</h3>
          <div className="product-meta">{product.issuer}{product.distributor && product.distributor !== product.issuer ? ` · ${product.distributor}` : ''}</div>
        </div>
        <div className="product-yield">
          <span className="product-yield-label">{t('products.netAnnual')}</span>
          <strong className="product-yield-value">{est ? formatPercent(est.netAnnualized, 2, locale) : rateLabel(product, locale)}</strong>
          <span className="product-yield-sub">{t('products.grossLabel')}: {rateLabel(product, locale)}</span>
        </div>
      </div>

      <div className="product-info-grid">
        <div className="product-info-item">
          <span className="label">{t('products.netInPeriod', { months: est?.months ?? '-' })}</span>
          <span className="value positive">{est ? formatCurrency(est.netProfit, locale) : '—'}</span>
        </div>
        <div className="product-info-item">
          <span className="label">{t('products.maturityDate')}</span>
          <span className="value">{formatDate(product.maturity_date, locale)}</span>
        </div>
        <div className="product-info-item">
          <span className="label">{t('products.minInvestment')}</span>
          <span className="value">{product.minimum_investment ? formatCurrency(product.minimum_investment, locale) : '—'}</span>
        </div>
      </div>

      <div className="product-card-footer">
        <button className="btn btn-primary btn-sm" onClick={handleSimulate}>{t('products.simulate')}</button>
        <button className="btn btn-secondary btn-sm" onClick={invest}>{t('products.invest')}</button>
      </div>
    </article>
  );
}
