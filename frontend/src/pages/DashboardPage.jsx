import { useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useProducts } from '../hooks/useProducts';
import ProductFilters from '../components/ProductFilters';
import ProductCard from '../components/ProductCard';
import SimulatorPanel from '../components/SimulatorPanel';
import ThemeToggle from '../components/ThemeToggle';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const { products, allProducts, loading, error, filters, setFilters, banks, refresh } = useProducts();
  const [selected, setSelected] = useState(null);

  const selectedProduct = useMemo(() => {
    if (!selected) return null;
    return allProducts.find((p) => p.id === selected.id) || selected;
  }, [selected, allProducts]);

  const bankCount = useMemo(() => allProducts.filter((p) => !String(p.product_type).startsWith('tesouro_')).length, [allProducts]);

  const onSimulate = (product) => {
    setSelected(product);
    // SimulatorPanel reacts to product selection; user clicks Simular inside panel for clarity/inputs.
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">Renda<span>OS</span></div>
        <div className="topbar-right">
          <ThemeToggle />
          <span className="small">Olá, {user?.name || user?.email}</span>
          <button className="btn btn-secondary" onClick={logout}>Sair</button>
        </div>
      </header>

      <main className="container">
        <div className="hero">
          <h1>Simulador de Renda Fixa</h1>
          <p>Compare Tesouro Direto e produtos bancários, simule rendimento líquido e invista com mais clareza.</p>
        </div>

        {bankCount > 0 && (
          <div className="note" style={{ marginBottom: 20 }}>
            Exibindo os {Math.min(bankCount, 5)} melhores produtos bancários do dia. Para lista completa, consulte o site da Meelion.
          </div>
        )}

        <div className="grid">
          <ProductFilters filters={filters} setFilters={setFilters} banks={banks} />

          <section>
            <div className="panel" style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
                <div>
                  <h2 style={{ marginBottom: 4 }}>Produtos</h2>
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
          </section>

          <SimulatorPanel product={selectedProduct} />
        </div>
      </main>
    </div>
  );
}
