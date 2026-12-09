import { useI18n } from '../hooks/useI18n';
import { formatCurrency, formatDate, formatPercent, productTypeLabel, rateLabel } from '../utils/format';

export default function ProductCard({ product, selected, onSelect, onSimulate, rank }) {
  const { t, locale } = useI18n();

  const invest = (e) => {
    e?.stopPropagation?.();
    if (product.invest_url) window.open(product.invest_url, '_blank', 'noopener,noreferrer');
  };

  const openBroker = (e, url) => {
    e.stopPropagation();
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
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
  const isTop = rank != null && rank <= 3;
  const netPct = est ? Math.max(0, Math.min(100, (est.netAnnualized * 100) * 4)) : 0;
  const months = est?.months ?? '-';
  const brokers = Array.isArray(product.brokers) ? product.brokers : [];

  return (
    <article
      className={`product-card ${selected ? 'selected' : ''} ${isTop ? 'top-rank' : ''} ${rank === 1 ? 'top-rank-1' : ''}`}
      onClick={() => onSelect?.(product)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onSelect?.(product); }}
      aria-label={`${product.product_name} - ${t('products.simulate')}`}
    >
      <div className="product-card-top">
        <div className="product-card-badges">
          {isTop && <span className={`badge rank-badge rank-${rank}`}>#{rank} {t('products.bestBadge')}</span>}
          <span className={`badge ${isTesouro ? 'blue' : 'amber'}`}>{productTypeLabel(product.product_type, t)}</span>
          {product.is_tax_exempt && <span className="badge green">{t('products.taxExempt')}</span>}
          {product.has_fgc && <span className="badge green">{t('products.fgc')}</span>}
        </div>
        <span className={`risk-pill risk-${riskKey}`} title={t('products.risk')}>
          <span className={`risk-dot risk-dot-${riskKey}`} aria-hidden="true" />
          {riskLabel}
        </span>
      </div>

      <div className="product-card-main">
        <div className="product-card-identity">
          <p className="product-issuer-line">{product.issuer}{product.distributor && product.distributor !== product.issuer ? ` · ${product.distributor}` : ''}</p>
          <h3 className="product-name">{product.product_name}</h3>
          <div className="product-rate-line">
            <span className="rate-chip">{rateLabel(product, locale)}</span>
            <span className="muted small">{t('products.grossLabel').toLowerCase()}</span>
          </div>
        </div>

        <div className="product-yield">
          <span className="product-yield-label">{t('products.netAnnual')}</span>
          <strong className="product-yield-value">{est ? formatPercent(est.netAnnualized, 2, locale) : rateLabel(product, locale)}</strong>
          <div className="yield-bar" aria-hidden="true"><span className="yield-bar-fill" style={{ width: `${netPct}%` }} /></div>
          <span className="product-yield-sub">{t('products.netAfterTaxes')}</span>
        </div>
      </div>

      <div className="product-highlight">
        <div className="product-highlight-main">
          <span className="product-highlight-label">{t('products.netInPeriod', { months })}</span>
          <span className="product-highlight-value positive">{est ? formatCurrency(est.netProfit, locale) : '—'}</span>
        </div>
        <div className="product-highlight-sub muted small">{t('products.onAmount', { amount: formatCurrency(10000, locale) })}</div>
      </div>

      <div className="product-info-grid">
        <div className="product-info-item">
          <span className="label"><span className="info-icon" aria-hidden="true">📅</span>{t('products.maturityDate')}</span>
          <span className="value">{formatDate(product.maturity_date, locale)}</span>
        </div>
        <div className="product-info-item">
          <span className="label"><span className="info-icon" aria-hidden="true">💰</span>{t('products.minInvestment')}</span>
          <span className="value">{product.minimum_investment ? formatCurrency(product.minimum_investment, locale) : '—'}</span>
        </div>
        <div className="product-info-item">
          <span className="label"><span className="info-icon" aria-hidden="true">🛡️</span>{t('products.safety')}</span>
          <span className="value">{product.has_fgc ? t('products.fgc') : (isTesouro ? t('products.govGuaranteed') : t('products.issuerRisk'))}</span>
        </div>
      </div>

      <div className="product-brokers">
        <div className="product-brokers-label">{t('products.availableAt')}</div>
        <div className="product-brokers-list">
          {brokers.length > 0 ? brokers.slice(0, 4).map((b) => (
            <button key={`${b.name}-${b.url}`} type="button" className="broker-chip" onClick={(e) => openBroker(e, b.url)} title={`${t('products.buyAt')} ${b.name}`}>
              <span className="broker-chip-dot" aria-hidden="true" />
              {b.name}
            </button>
          )) : (
            <button type="button" className="broker-chip" onClick={invest}>
              <span className="broker-chip-dot" aria-hidden="true" />
              {product.distributor || t('products.invest')}
            </button>
          )}
        </div>
      </div>

      <div className="product-card-footer">
        <button className="btn btn-primary btn-sm" onClick={handleSimulate}>{t('products.simulate')}</button>
        <button className="btn btn-secondary btn-sm" onClick={invest}>{t('products.buyNow')}</button>
      </div>
    </article>
  );
}
