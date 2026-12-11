import { useState } from 'react';
import { Edit2, Phone, Plus, ShieldCheck, Trash2, UserCheck, X } from 'lucide-react';
import { useBreathStore } from '../../store/useBreathStore';
import type { EmergencyContact } from '../../types/breath';
import { ConfirmationDialog } from '../../shared/ConfirmationDialog';

export function PatientContacts() {
  const { contacts, linkedCaregivers, addContact, editContact, deleteContact, revokeCaregiver } = useBreathStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EmergencyContact | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EmergencyContact | null>(null);

  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [priority, setPriority] = useState<'Primary' | 'Secondary'>('Primary');

  const openAdd = () => {
    setEditing(null);
    setName('');
    setRelationship('Family');
    setPhone('+91 ');
    setPriority(contacts.length === 0 ? 'Primary' : 'Secondary');
    setModalOpen(true);
  };

  const openEdit = (c: EmergencyContact) => {
    setEditing(c);
    setName(c.name);
    setRelationship(c.relationship);
    setPhone(c.phone);
    setPriority(c.priority);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    if (editing) {
      editContact(editing.id, { name: name.trim(), relationship, phone: phone.trim(), priority });
    } else {
      await addContact({
        name: name.trim(),
        relationship,
        phone: phone.trim(),
        priority,
        channels: ['push', 'email'],
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Emergency Contacts & Caregivers
          </h1>
          <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
            Manage who is notified during unacknowledged alerts and who has consented access to your data.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          style={{ backgroundColor: 'var(--accent-primary)', color: '#000000' }}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          <span>Add Contact</span>
        </button>
      </header>

      {/* Escalation Order */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
          Escalation Order
        </h2>

        {contacts.length === 0 ? (
          <div
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
            className="rounded-xl border border-dashed p-8 text-center text-sm"
          >
            <p style={{ color: 'var(--text-secondary)' }}>No emergency contacts configured yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {contacts.map((c, idx) => (
              <div
                key={c.id}
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
                className="rounded-xl border p-5 flex items-start justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <div
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                  >
                    {c.name
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                        {idx + 1}. {c.name}
                      </span>
                      <span
                        style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}
                        className="rounded px-2 py-0.5 text-[10px] font-semibold"
                      >
                        {c.priority}
                      </span>
                    </div>
                    <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      {c.relationship} • {c.phone}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {c.channels.map((ch) => (
                        <span
                          key={ch}
                          style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                          className="rounded border px-2 py-0.5 text-[10px] uppercase font-medium"
                        >
                          {ch}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={`tel:${c.phone.replace(/\s+/g, '')}`}
                    aria-label={`Call ${c.name}`}
                    style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border hover:opacity-80"
                  >
                    <Phone className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => openEdit(c)}
                    aria-label={`Edit ${c.name}`}
                    style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border hover:opacity-80"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(c)}
                    aria-label={`Delete ${c.name}`}
                    style={{ borderColor: 'var(--border-color)', color: 'var(--status-alert)' }}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border hover:opacity-80"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Linked Caregivers (Consented Portal Access) */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <UserCheck className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
          <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            Linked Caregivers (Portal Access)
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {linkedCaregivers.map((cg) => (
            <div
              key={cg.id}
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
              className="rounded-xl border p-4 flex items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{cg.name}</span>
                  <span
                    style={{
                      color: cg.status === 'Accepted' ? 'var(--status-ok)' : 'var(--text-secondary)',
                      backgroundColor: 'var(--bg-secondary)',
                    }}
                    className="rounded px-2 py-0.5 text-[10px] font-semibold"
                  >
                    {cg.status}
                  </span>
                </div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {cg.relationship} • {cg.email}
                </div>
              </div>
              {cg.status === 'Accepted' && (
                <button
                  type="button"
                  onClick={() => revokeCaregiver(cg.id)}
                  style={{ color: 'var(--status-alert)', borderColor: 'var(--border-color)' }}
                  className="min-h-[36px] rounded-lg border px-3 py-1 text-xs font-semibold hover:opacity-80"
                >
                  Revoke
                </button>
              )}
            </div>
          ))}
        </div>
        <p className="text-xs flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
          <ShieldCheck className="h-3.5 w-3.5" style={{ color: 'var(--status-ok)' }} />
          Only caregivers who have accepted an invitation and consented can view your live vitals.
        </p>
      </section>

      {/* Add/Edit Contact Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}
            className="w-full max-w-md rounded-xl border p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">{editing ? 'Edit Contact' : 'Add Emergency Contact'}</h3>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close modal">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
                  className="w-full rounded-lg border px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Phone Number (E.164)
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
                  className="w-full rounded-lg border px-3 py-2.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Relationship
                  </label>
                  <input
                    type="text"
                    value={relationship}
                    onChange={(e) => setRelationship(e.target.value)}
                    style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
                    className="w-full rounded-lg border px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Designation
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as 'Primary' | 'Secondary')}
                    style={{ backgroundColor: 'var(--bg-app)', borderColor: 'var(--border-color)' }}
                    className="w-full rounded-lg border px-3 py-2.5 text-sm"
                  >
                    <option value="Primary">Primary</option>
                    <option value="Secondary">Secondary</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  style={{ borderColor: 'var(--border-color)' }}
                  className="min-h-[44px] rounded-lg border px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ backgroundColor: 'var(--accent-primary)', color: '#000000' }}
                  className="min-h-[44px] rounded-lg px-5 py-2 text-xs font-bold"
                >
                  Save Contact
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title="Remove Emergency Contact"
        description={`Are you sure you want to remove ${deleteTarget?.name} from your emergency escalation list?`}
        confirmLabel="Remove"
        destructive
        onConfirm={() => {
          if (deleteTarget) deleteContact(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
