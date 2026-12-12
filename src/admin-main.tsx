import { createRoot } from 'react-dom/client';
import { AppProvider } from './context/AppContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import './index.css';

createRoot(document.getElementById('admin-root')!).render(
  <ErrorBoundary>
    <AppProvider portal="admin">
      <AdminDashboardPage />
    </AppProvider>
  </ErrorBoundary>
);
