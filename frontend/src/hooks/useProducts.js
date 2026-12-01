import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import { useI18n } from './useI18n';

const DEFAULT_FILTERS = {
  type: 'all',
  bank: 'all',
  maxMonths: 0,
  sort: 'yield_desc',
};

export function useProducts() {
  const { t } = useI18n();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.get('/api/products');
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || t('products.loading'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const banks = useMemo(() => {
    const set = new Set();
    products.forEach((p) => {
      if (p.distributor && p.distributor !== 'Todas as corretoras') set.add(p.distributor);
    });
    return ['all', ...Array.from(set).sort()];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const now = new Date();
    let list = [...products];

    if (filters.type !== 'all') {
      list = list.filter((p) => p.product_type === filters.type);
    }
    if (filters.bank !== 'all') {
      list = list.filter((p) => p.distributor === filters.bank || p.distributor === 'Todas as corretoras');
    }
    if (filters.maxMonths) {
      list = list.filter((p) => {
        if (!p.maturity_date) return true;
        const m = (new Date(p.maturity_date).getFullYear() - now.getFullYear()) * 12 + (new Date(p.maturity_date).getMonth() - now.getMonth());
        return m <= Number(filters.maxMonths);
      });
    }

    const riskOrder = { 'Muito Baixo': 0, 'Baixo': 1, 'Médio': 2, 'Alto': 3 };
    list.sort((a, b) => {
      switch (filters.sort) {
        case 'yield_asc':
          return a.annual_rate - b.annual_rate;
        case 'risk_asc':
          return (riskOrder[a.risk_label] ?? 9) - (riskOrder[b.risk_label] ?? 9);
        case 'risk_desc':
          return (riskOrder[b.risk_label] ?? 9) - (riskOrder[a.risk_label] ?? 9);
        case 'yield_desc':
        default:
          return b.annual_rate - a.annual_rate;
      }
    });
    return list;
  }, [products, filters]);

  return {
    products: filteredProducts,
    allProducts: products,
    loading,
    error,
    filters,
    setFilters,
    banks,
    refresh: fetchProducts,
  };
}
