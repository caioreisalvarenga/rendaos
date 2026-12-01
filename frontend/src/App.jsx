import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import ProdutosPage from './pages/ProdutosPage';
import SimuladorPage from './pages/SimuladorPage';
import { useAuth } from './hooks/useAuth';
import { useI18n } from './hooks/useI18n';

function PublicOnly({ children }) {
  const { user, loading } = useAuth();
  const { t } = useI18n();
  if (loading) return <div className="page-loading">{t('common.loading')}</div>;
  if (user) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<PublicOnly><LoginPage /></PublicOnly>} />
      <Route path="/register" element={<PublicOnly><RegisterPage /></PublicOnly>} />
      <Route path="/forgot-password" element={<PublicOnly><ForgotPasswordPage /></PublicOnly>} />
      <Route path="/reset-password" element={<PublicOnly><ResetPasswordPage /></PublicOnly>} />

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Navigate to="/products" replace />} />
          <Route path="/products" element={<ProdutosPage />} />
          <Route path="/simulator" element={<SimuladorPage />} />
          <Route path="/produtos" element={<Navigate to="/products" replace />} />
          <Route path="/simulador" element={<Navigate to="/simulator" replace />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
