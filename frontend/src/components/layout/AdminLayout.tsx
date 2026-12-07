/**
 * Operations-first Admin Layout with desktop sidebar navigation, native <dialog>
 * mobile navigation drawer, top bar with staff profile and logout, and main outlet.
 */
import {
  BedDouble,
  Building2,
  CalendarCheck,
  ClipboardList,
  CreditCard,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import type { StaffRole } from '../../types/auth';
import { Badge, Button } from '../ui';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles?: StaffRole[];
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/reservations', label: 'Reservations', icon: CalendarCheck },
  { to: '/front-desk', label: 'Front Desk', icon: ClipboardList },
  { to: '/rooms', label: 'Rooms', icon: BedDouble },
  { to: '/housekeeping', label: 'Housekeeping', icon: Sparkles },
  { to: '/billing', label: 'Billing', icon: CreditCard },
  { to: '/reports', label: 'Reports', icon: FileBarChart2 },
  { to: '/settings', label: 'Settings', icon: Settings },
  {
    to: '/users',
    label: 'Users',
    icon: Users,
    roles: ['SUPER_ADMIN', 'MANAGER'],
  },
];

const ROLE_LABELS: Record<StaffRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  MANAGER: 'Manager',
  RECEPTIONIST: 'Receptionist',
  HOUSEKEEPER: 'Housekeeper',
  ACCOUNTANT: 'Accountant',
};

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef<HTMLDialogElement>(null);

  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role))
  );

  const currentPageTitle =
    NAV_ITEMS.find((item) => location.pathname.startsWith(item.to))?.label ??
    'Operations';

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    if (drawerOpen && !dialog.open) {
      dialog.showModal();
    } else if (!drawerOpen && dialog.open) {
      dialog.close();
    }
  }, [drawerOpen]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const renderNavLinks = (onNavigate?: () => void) => (
    <ul className="space-y-1">
      {visibleNavItems.map((item) => {
        const Icon = item.icon;
        return (
          <li key={item.to}>
            <NavLink
              to={item.to}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Persistent Desktop Sidebar */}
      <aside
        aria-label="Primary navigation"
        className="hidden w-64 shrink-0 flex-col bg-slate-900 text-slate-100 lg:flex"
      >
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-800 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-white">
              Hotel PMS
            </p>
            <p className="text-xs text-slate-400">Staff Operations</p>
          </div>
        </div>

        <nav aria-label="Operations modules" className="flex-1 overflow-y-auto px-3 py-4">
          {renderNavLinks()}
        </nav>

        <div className="border-t border-slate-800 px-4 py-3 text-xs text-slate-400">
          Operations Console v1.0
        </div>
      </aside>

      {/* Mobile Navigation Drawer using native modal <dialog> */}
      <dialog
        ref={drawerRef}
        aria-label="Mobile navigation drawer"
        onClose={() => setDrawerOpen(false)}
        onCancel={(event) => {
          event.preventDefault();
          setDrawerOpen(false);
        }}
        className="m-0 h-full max-h-none w-72 max-w-[85vw] bg-slate-900 p-0 text-slate-100 shadow-2xl"
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <Building2 className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="text-sm font-bold text-white">Hotel PMS</span>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation menu"
              autoFocus
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-indigo-500"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <nav aria-label="Mobile operations modules" className="flex-1 overflow-y-auto px-3 py-4">
            {renderNavLinks(() => setDrawerOpen(false))}
          </nav>
        </div>
      </dialog>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-lg font-semibold text-slate-900">
              {currentPageTitle}
            </h1>
          </div>

          {user && (
            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-medium text-slate-900">
                  {user.fullName}
                </p>
                <p className="text-xs text-slate-500">{user.email}</p>
              </div>
              <Badge variant="info">{ROLE_LABELS[user.role]}</Badge>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void handleLogout()}
                isLoading={isLoggingOut}
                leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
              >
                Logout
              </Button>
            </div>
          )}
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
