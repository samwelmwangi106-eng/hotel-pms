/**
 * Shared placeholder template for Phase 1 operational modules (no fake database records).
 */
import { useState, type ReactNode } from 'react';
import { Badge, Button, Card, EmptyState, Modal } from '../components/ui';

export interface PlaceholderPageProps {
  title: string;
  description: string;
  phaseLabel?: string;
  plannedCapabilities: string[];
  icon: ReactNode;
}

export function PlaceholderPage({
  title,
  description,
  phaseLabel = 'Foundation Ready',
  plannedCapabilities,
  icon,
}: PlaceholderPageProps) {
  const [infoModalOpen, setInfoModalOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold text-slate-900">{title}</h2>
            <Badge variant="info">{phaseLabel}</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600">{description}</p>
        </div>

        <Button
          variant="secondary"
          onClick={() => setInfoModalOpen(true)}
        >
          Module Scope
        </Button>
      </div>

      <Card title={`${title} Workspace`} description="Operations-first module shell">
        <EmptyState
          icon={icon}
          title={`${title} module scaffolded`}
          description="Authentication, protected routing, and shared UI primitives are active. Detailed business workflows for this module will be implemented in the next phase."
          action={
            <Button variant="primary" onClick={() => setInfoModalOpen(true)}>
              View Planned Capabilities
            </Button>
          }
        />
      </Card>

      <Modal
        isOpen={infoModalOpen}
        onClose={() => setInfoModalOpen(false)}
        title={`${title} — Next Phase Scope`}
        footer={
          <Button variant="primary" onClick={() => setInfoModalOpen(false)}>
            Close
          </Button>
        }
      >
        <p className="text-sm text-slate-600">
          Planned operational capabilities for the <strong>{title}</strong> module:
        </p>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
          {plannedCapabilities.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Modal>
    </div>
  );
}
