import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProducts } from '../hooks/useProducts';
import ProductFilters from '../components/ProductFilters';
import ProductCard from '../components/ProductCard';

export default function ProdutosPage() {
  const navigate = useNavigate();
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
    navigate('/simulador', { state: { product } });
  };

  return (
    <div>
      <div className="hero">
        <h1>Produtos</h1>
        <p>Compare Tesouro Direto e produtos bancários com filtros rápidos.</p>
      </div>

      {bankCount > 0 && (
        <div className="note" style={{ marginBottom: 20 }}>
          Exibindo os {Math.min(bankCount, 5)} melhores produtos bancários do dia. Para lista completa, consulte o site da Meelion.
        </div>
      )}

      <ProductFilters filters={filters} setFilters={setFilters} banks={banks} layout="horizontal" />

      <div className="panel" style={{ margin: '20px 0 14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
          <div>
            <h2 style={{ marginBottom: 4 }}>Lista de produtos</h2>
            <div className="small muted">{loading ? 'Carregando...' : `${products.length} produto(s) encontrado(s)`}</div>
          </div>
          <button className="btn btn-secondary" onClick={refresh}>Atualizar</button>
        </div>
      </div>

      {error && <div className="error-msg">{error}</div>}
      {loading ? (
        <div className="panel page-loading">Carregando produtos...</div>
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
          {!products.length && <div className="panel muted">Nenhum produto encontrado com os filtros atuais.</div>}
        </div>
      )}
    </div>
  );
}
