/**
 * Route guard enforcing staff authentication and optional role-based access control.
 */
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Card, ErrorAlert, Spinner } from '../ui';
import { useAuth } from '../../context/AuthContext';
import type { StaffRole } from '../../types/auth';

export interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: StaffRole[];
}

export function ProtectedRoute({
  children,
  allowedRoles,
}: ProtectedRouteProps) {
  const { user, isLoading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Spinner size="lg" label="Checking staff session" />
          <p className="text-sm font-medium text-slate-600">
            Verifying staff session...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <Card title="Access Restricted">
          <ErrorAlert
            title="Insufficient Permissions"
            message={`Your role (${user.role}) does not have access to this section.`}
          />
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
