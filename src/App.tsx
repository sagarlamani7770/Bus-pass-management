import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { NewApplicationPage } from './pages/NewApplicationPage';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { SearchPage } from './pages/SearchPage';
import { StatusPage } from './pages/StatusPage';
import { ReportsPage } from './pages/ReportsPage';
import { WorkersPage } from './pages/WorkersPage';

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />

            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<DashboardPage />} />
              <Route path="/new-application" element={<NewApplicationPage />} />
              <Route path="/applications" element={<ApplicationsPage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/status" element={<StatusPage />} />
              <Route
                path="/reports"
                element={
                  <ProtectedRoute requireAdmin>
                    <ReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/workers"
                element={
                  <ProtectedRoute requireAdmin>
                    <WorkersPage />
                  </ProtectedRoute>
                }
              />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
