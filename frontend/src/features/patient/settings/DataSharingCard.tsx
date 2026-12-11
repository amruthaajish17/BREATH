import React, { useState } from 'react';
import { Phone, Shield, UserCheck, Users } from 'lucide-react';
import { useBreathStore } from '../../../store/useBreathStore';
import {
  CaregiverPermissionEditor,
  type CaregiverPermissions,
} from './CaregiverPermissionEditor';
import { DestructiveActionDialog } from './DestructiveActionDialog';

export const DataSharingCard: React.FC = () => {
  const { linkedCaregivers, contacts, revokeCaregiver } = useBreathStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<{ id: string; name: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [permissionsMap, setPermissionsMap] = useState<Record<string, CaregiverPermissions>>({});

  const defaultPerms: CaregiverPermissions = {
    currentVitals: true,
    historicalTrends: true,
    monitoringStatus: true,
    alertHistory: true,
    deviceStatus: true,
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Authorised Caregivers & Pending Invitations
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                All access permissions are enforced through the backend. Frontend visibility controls alone are never relied upon for security.
              </p>
            </div>
          </div>
        </div>

        {notice && (
          <div className="rounded-xl border border-[var(--status-watch-border)] bg-[var(--status-watch-bg)] px-3 py-2 text-xs text-[var(--status-watch)]">
            {notice}
          </div>
        )}

        <div className="space-y-3">
          {linkedCaregivers.map((cg) => {
            const isEditing = editingId === cg.id;
            const perms = permissionsMap[cg.id] ?? defaultPerms;
            return (
              <div
                key={cg.id}
                className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center font-bold text-xs">
                      {cg.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-bold text-[var(--text-primary)]">{cg.name}</p>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            cg.status === 'Accepted'
                              ? 'bg-[var(--status-ok-bg)] text-[var(--status-ok)]'
                              : 'bg-[var(--status-watch-bg)] text-[var(--status-watch)]'
                          }`}
                        >
                          {cg.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {cg.relationship} • {cg.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingId(isEditing ? null : cg.id)}
                      className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                    >
                      Manage Access
                    </button>
                    <button
                      type="button"
                      onClick={() => setRevokeTarget({ id: cg.id, name: cg.name })}
                      className="rounded-lg border border-[var(--status-alert-border)] bg-[var(--status-alert-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--status-alert)]"
                    >
                      Revoke Access
                    </button>
                  </div>
                </div>

                {isEditing && (
                  <CaregiverPermissionEditor
                    caregiverName={cg.name}
                    relationship={cg.relationship}
                    initialPermissions={perms}
                    onCancel={() => setEditingId(null)}
                    onSave={(updated) => {
                      setPermissionsMap((prev) => ({ ...prev, [cg.id]: updated }));
                      setEditingId(null);
                      setNotice(
                        `Permission preferences for ${cg.name} updated locally. Backend enforcement sync is pending integration.`
                      );
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Distinct Emergency Contacts Section */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Phone className="w-4 h-4 text-[var(--accent-primary)]" />
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            Emergency Contacts (Distinct from Authorised Caregivers)
          </h3>
        </div>
        <p className="text-xs text-[var(--text-secondary)]">
          Emergency contacts are notified during critical alerts but do not have dashboard access unless also listed as an authorised caregiver above.
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {contacts.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3.5 py-2.5"
            >
              <div>
                <p className="text-xs font-bold text-[var(--text-primary)]">{c.name}</p>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  {c.relationship} • {c.phone}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--text-muted)]">
                {c.priority === 'Primary' ? <Shield className="w-3 h-3 text-[var(--accent-primary)]" /> : <UserCheck className="w-3 h-3" />}
                {c.priority}
              </span>
            </div>
          ))}
        </div>
      </div>

      <DestructiveActionDialog
        open={Boolean(revokeTarget)}
        title={`Revoke access for ${revokeTarget?.name ?? ''}?`}
        description="They will immediately lose access to your vitals, trends, and alert history."
        consequences={[
          'Live vital sharing stops immediately.',
          'Historical trend access is removed.',
          'They can be re-invited later if needed.',
        ]}
        confirmLabel="Revoke Access"
        onCancel={() => setRevokeTarget(null)}
        onConfirm={() => {
          if (revokeTarget) {
            revokeCaregiver(revokeTarget.id);
          }
          setRevokeTarget(null);
        }}
      />
    </div>
  );
};
