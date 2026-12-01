import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProducts } from '../hooks/useProducts';
import { useI18n } from '../hooks/useI18n';
import ProductFilters from '../components/ProductFilters';
import ProductCard from '../components/ProductCard';

export default function ProdutosPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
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

  return (
    <div>
      <div className="hero">
        <h1>{t('products.title')}</h1>
        <p>{t('products.subtitle')}</p>
      </div>

      {bankCount > 0 && (
        <div className="note" style={{ marginBottom: 20 }}>
          {t('products.bankNotice', { count: Math.min(bankCount, 5) })}
        </div>
      )}

      <ProductFilters filters={filters} setFilters={setFilters} banks={banks} layout="horizontal" />

      <div className="products-toolbar">
        <div>
          <h2 className="products-toolbar-title">{t('products.listTitle')}</h2>
          <p className="small muted" style={{ margin: '4px 0 0' }}>
            {loading ? t('products.loading') : t(products.length === 1 ? 'products.found_one' : 'products.found_other', { count: products.length })}
          </p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={refresh}>{t('common.refresh')}</button>
      </div>

      {error && <div className="error-msg">{error}</div>}
      {loading ? (
        <div className="panel page-loading">{t('products.loading')}</div>
      ) : (
        <div className="products-list">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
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
