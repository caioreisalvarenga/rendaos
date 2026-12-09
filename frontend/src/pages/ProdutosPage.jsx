import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProducts } from '../hooks/useProducts';
import { useI18n } from '../hooks/useI18n';
import ProductFilters from '../components/ProductFilters';
import ProductCard from '../components/ProductCard';
import { formatCurrency, formatPercent } from '../utils/format';

export default function ProdutosPage() {
  const navigate = useNavigate();
  const { t, locale } = useI18n();
  const { products, allProducts, loading, error, filters, setFilters, banks, refresh } = useProducts();
  const [selected, setSelected] = useState(null);

  const selectedProduct = useMemo(() => {
    if (!selected) return null;
    return allProducts.find((p) => p.id === selected.id) || selected;
  }, [selected, allProducts]);

  const bankCount = useMemo(
    () => allProducts.filter((p) => !String(p.product_type).startsWith('tesouro_')).length,
    [allProducts]
  );

  const onSimulate = (product) => {
    setSelected(product);
    navigate('/simulator', { state: { product } });
  };

  const best = products[0];
  const bestEst = best?._est;
  const amountBase = 10000;

  return (
    <div>
      <div className="hero hero-products">
        <div>
          <div className="eyebrow">{t('products.eyebrow')}</div>
          <h1>{t('products.title')}</h1>
          <p>{t('products.subtitle')}</p>
        </div>
      </div>

      {!loading && best && bestEst && (
        <div className="opportunity-banner panel">
          <div className="opportunity-banner-main">
            <div className="opportunity-label">{t('products.topOpportunity')}</div>
            <div className="opportunity-title">{best.product_name}</div>
            <div className="muted small">{best.issuer}{best.distributor && best.distributor !== best.issuer ? ` · ${best.distributor}` : ''}</div>
            <div className="opportunity-note muted small">{t('products.topOpportunityNote')}</div>
          </div>
          <div className="opportunity-stats">
            <div className="opp-stat">
              <span className="opp-stat-label">{t('products.netAnnual')}</span>
              <strong className="opp-stat-value positive">{formatPercent(bestEst.netAnnualized, 2, locale)}</strong>
            </div>
            <div className="opp-stat">
              <span className="opp-stat-label">{t('products.netProfitOn', { amount: formatCurrency(amountBase, locale) })}</span>
              <strong className="opp-stat-value">{formatCurrency(bestEst.netProfit, locale)}</strong>
            </div>
            <div className="opp-stat">
              <span className="opp-stat-label">{t('products.inMonths', { months: bestEst.months })}</span>
              <strong className="opp-stat-value">{formatCurrency(bestEst.netValue, locale)}</strong>
            </div>
            <button className="btn btn-primary" onClick={() => onSimulate(best)}>{t('products.simulateBest')}</button>
          </div>
        </div>
      )}

      <ProductFilters filters={filters} setFilters={setFilters} banks={banks} layout="horizontal" />

      <div className="products-toolbar">
        <div>
          <h2 className="products-toolbar-title">{t('products.listTitle')}</h2>
          <p className="small muted" style={{ margin: '4px 0 0' }}>
            {loading ? t('products.loading') : t(products.length === 1 ? 'products.found_one' : 'products.found_other', { count: products.length })}
            {!loading && products.length > 0 ? ` · ${t('products.sortedByBest')}` : ''}
          </p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={refresh}>{t('common.refresh')}</button>
      </div>

      {error && <div className="error-msg">{error}</div>}
      {loading ? (
        <div className="panel page-loading">{t('products.loading')}</div>
      ) : (
        <div className="products-list">
          {products.map((p, idx) => (
            <ProductCard
              key={p.id}
              product={p}
              rank={idx + 1}
              selected={selectedProduct?.id === p.id}
              onSelect={setSelected}
              onSimulate={onSimulate}
            />
          ))}
          {!products.length && (
            <div className="panel products-empty">
              <strong>{t('products.emptyTitle')}</strong>
              <span className="muted small">{t('products.emptySubtitle')}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
