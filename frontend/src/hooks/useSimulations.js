import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { useI18n } from './useI18n';

export function useSimulations() {
  const { t } = useI18n();
  const [simulations, setSimulations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.get('/api/simulations');
      setSimulations(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || t('simulator.loadError'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { refresh(); }, [refresh]);

  const create = async (payload) => {
    const created = await api.post('/api/simulations', payload);
    setSimulations((prev) => [created, ...prev]);
    return created;
  };

  const update = async (id, payload) => {
    const updated = await api.put(`/api/simulations/${id}`, payload);
    setSimulations((prev) => prev.map((s) => (s.id === id ? updated : s)));
    return updated;
  };

  const remove = async (id) => {
    await api.del(`/api/simulations/${id}`);
    setSimulations((prev) => prev.filter((s) => s.id !== id));
  };

  const toggleFavorite = async (id) => {
    const updated = await api.patch(`/api/simulations/${id}/favorite`);
    setSimulations((prev) => prev.map((s) => (s.id === id ? updated : s)));
    return updated;
  };

  return { simulations, loading, error, refresh, create, update, remove, toggleFavorite, setError };
}
