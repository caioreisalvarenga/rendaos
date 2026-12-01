import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../hooks/useI18n';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const { t } = useI18n();
  if (loading) return <div className="page-loading">{t('common.loading')}</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}
