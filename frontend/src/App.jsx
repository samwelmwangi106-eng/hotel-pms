/**
 * Root React Router configuration separating public login from protected staff routes.
 */
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AdminLayout } from './components/layout/AdminLayout';
import { AuthProvider } from './context/AuthContext';
import {
  BillingPage,
  DashboardPage,
  FrontDeskPage,
  HousekeepingPage,
  ReportsPage,
  ReservationsPage,
  RoomsPage,
  SettingsPage,
  UsersPage,
} from './pages';
import { LoginPage } from './pages/LoginPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="reservations" element={<ReservationsPage />} />
            <Route path="front-desk" element={<FrontDeskPage />} />
            <Route path="rooms" element={<RoomsPage />} />
            <Route path="housekeeping" element={<HousekeepingPage />} />
            <Route path="billing" element={<BillingPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route
              path="users"
              element={
                <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'MANAGER']}>
                  <UsersPage />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
