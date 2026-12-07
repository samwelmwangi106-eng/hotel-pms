/**
 * Phase 1 placeholder pages for all Hotel PMS operational modules.
 */
import {
  BedDouble,
  CalendarCheck,
  ClipboardList,
  CreditCard,
  FileBarChart2,
  LayoutDashboard,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react';
import { PlaceholderPage } from './PlaceholderPage';

export function DashboardPage() {
  return (
    <PlaceholderPage
      title="Dashboard"
      description="Live operational overview of arrivals, departures, occupancy, and shift alerts."
      icon={<LayoutDashboard className="h-6 w-6" aria-hidden="true" />}
      plannedCapabilities={[
        'Real-time occupancy and ADR/RevPAR summary cards',
        'Today’s arrivals, in-house stays, and due departures',
        'Housekeeping readiness and pending folio balances',
      ]}
    />
  );
}

export function ReservationsPage() {
  return (
    <PlaceholderPage
      title="Reservations"
      description="Create, modify, confirm, and cancel staff-managed room reservations."
      icon={<CalendarCheck className="h-6 w-6" aria-hidden="true" />}
      plannedCapabilities={[
        'Availability search by room type and date range',
        'Group and corporate booking management',
        'Deposit tracking and cancellation policies',
      ]}
    />
  );
}

export function FrontDeskPage() {
  return (
    <PlaceholderPage
      title="Front Desk"
      description="Handle guest check-ins, check-outs, room assignments, and walk-ins."
      icon={<ClipboardList className="h-6 w-6" aria-hidden="true" />}
      plannedCapabilities={[
        'Express check-in and room key assignment',
        'Stay extensions, room moves, and early check-outs',
        'Guest profile verification and shift handover notes',
      ]}
    />
  );
}

export function RoomsPage() {
  return (
    <PlaceholderPage
      title="Rooms"
      description="Configure room inventory, room types, rate plans, and maintenance blocks."
      icon={<BedDouble className="h-6 w-6" aria-hidden="true" />}
      plannedCapabilities={[
        'Room rack grid by floor and wing',
        'Room type pricing and seasonal rate plans',
        'Out-of-order and maintenance scheduling',
      ]}
    />
  );
}

export function HousekeepingPage() {
  return (
    <PlaceholderPage
      title="Housekeeping"
      description="Track room cleanliness status, attendant assignments, and inspections."
      icon={<Sparkles className="h-6 w-6" aria-hidden="true" />}
      plannedCapabilities={[
        'Dirty / Clean / Inspected / Out-of-Service status board',
        'Daily attendant task assignment by floor',
        'Maintenance issue escalation to engineering',
      ]}
    />
  );
}

export function BillingPage() {
  return (
    <PlaceholderPage
      title="Billing"
      description="Manage guest folios, nightly room postings, payments, and invoices."
      icon={<CreditCard className="h-6 w-6" aria-hidden="true" />}
      plannedCapabilities={[
        'Split folios and incidental charge posting',
        'Multi-tender payment recording and refunds',
        'Night audit posting and tax breakdown',
      ]}
    />
  );
}

export function ReportsPage() {
  return (
    <PlaceholderPage
      title="Reports"
      description="Operational, housekeeping, revenue, and audit log reporting."
      icon={<FileBarChart2 className="h-6 w-6" aria-hidden="true" />}
      plannedCapabilities={[
        'Daily Manager Flash & Night Audit reports',
        'Occupancy, ADR, and RevPAR trend exports',
        'Security and staff AuditLog inspection',
      ]}
    />
  );
}

export function SettingsPage() {
  return (
    <PlaceholderPage
      title="Settings"
      description="Property configuration, tax rules, check-in/out times, and integrations."
      icon={<Settings className="h-6 w-6" aria-hidden="true" />}
      plannedCapabilities={[
        'Property profile, currency, and tax schedules',
        'Standard check-in / check-out cutoff times',
        'Optional Python analytics service integration settings',
      ]}
    />
  );
}

export function UsersPage() {
  return (
    <PlaceholderPage
      title="Users"
      description="Manage internal hotel staff accounts, role assignments, and active status."
      icon={<Users className="h-6 w-6" aria-hidden="true" />}
      plannedCapabilities={[
        'Staff directory backed by /api/users (SUPER_ADMIN & MANAGER)',
        'Create staff accounts via POST /api/auth/register',
        'Update roles and deactivate accounts with AuditLog tracking',
      ]}
    />
  );
}
