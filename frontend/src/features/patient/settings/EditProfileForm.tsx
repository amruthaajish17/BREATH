import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Mail, Save, User, X } from 'lucide-react';
import { useBreathStore } from '../../../store/useBreathStore';
import { TriggerSelector } from './TriggerSelector';

interface EditProfileFormProps {
  onClose?: () => void;
}

export const EditProfileForm: React.FC<EditProfileFormProps> = ({ onClose }) => {
  const { role, patientName, userEmail, linkedPatients } = useBreathStore();

  const [fullName, setFullName] = useState(patientName);
  const [phone, setPhone] = useState('+44 7700 900123');
  const [language, setLanguage] = useState('English (UK)');
  const [timezone, setTimezone] = useState('Europe/London');

  // Patient-only optional fields
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [diagnosisStatus, setDiagnosisStatus] = useState('Clinician-diagnosed asthma');
  const [triggers, setTriggers] = useState<string[]>(['Pollen', 'Cold air']);
  const [medication, setMedication] = useState('');
  const [actionPlan, setActionPlan] = useState('');
  const [healthNotes, setHealthNotes] = useState('');

  // Caregiver-only fields
  const [notifyCritical, setNotifyCritical] = useState(true);
  const [notifyElevated, setNotifyElevated] = useState(true);

  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [emailChangeOpen, setEmailChangeOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');

  const markDirty = () => {
    setDirty(true);
    setSavedNotice(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    setDirty(false);
    setSavedNotice(
      'Profile changes validated locally. Backend profile persistence is pending integration.'
    );
  };

  const handleCancel = () => {
    if (dirty && !window.confirm('Discard unsaved profile changes?')) {
      return;
    }
    onClose?.();
  };

  return (
    <form onSubmit={handleSave} className="space-y-5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5">
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--border-color)]">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center font-bold text-sm">
            {fullName.slice(0, 2).toUpperCase() || <User className="w-4 h-4" />}
          </div>
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Edit {role === 'caregiver' ? 'Caregiver' : 'Patient'} Profile
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              {dirty ? 'You have unsaved changes' : 'All changes up to date'}
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={handleCancel}
            aria-label="Close profile editor"
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Core Identity */}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[var(--text-primary)]">Full Name *</span>
          <input
            type="text"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              markDirty();
            }}
            className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />
        </label>

        <div className="space-y-1">
          <span className="text-xs font-semibold text-[var(--text-primary)]">Verified Email</span>
          <div className="flex items-center gap-2">
            <input
              type="email"
              value={userEmail || 'helen@example.com'}
              disabled
              className="flex-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2 text-xs text-[var(--text-muted)]"
            />
            <button
              type="button"
              onClick={() => setEmailChangeOpen((v) => !v)}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2 text-xs font-semibold text-[var(--accent-primary)]"
            >
              <Mail className="w-3.5 h-3.5" />
              Change
            </button>
          </div>
        </div>

        {emailChangeOpen && (
          <div className="sm:col-span-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3 space-y-2">
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Verified Email Update Workflow
            </p>
            <div className="flex flex-wrap gap-2">
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Enter new email address"
                className="flex-1 min-w-[200px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
              />
              <button
                type="button"
                onClick={() =>
                  setSavedNotice(
                    'Email verification link workflow requires backend authentication service.'
                  )
                }
                className="rounded-xl bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Send Verification Link
              </button>
            </div>
          </div>
        )}

        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[var(--text-primary)]">Phone Number</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              markDirty();
            }}
            className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--text-primary)]">Language</span>
            <select
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value);
                markDirty();
              }}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
            >
              <option>English (UK)</option>
              <option>English (US)</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--text-primary)]">Time Zone</span>
            <select
              value={timezone}
              onChange={(e) => {
                setTimezone(e.target.value);
                markDirty();
              }}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
            >
              <option>Europe/London</option>
              <option>America/New_York</option>
              <option>Asia/Kolkata</option>
            </select>
          </label>
        </div>
      </div>

      {/* Patient-Specific Optional Health Information */}
      {role === 'patient' ? (
        <div className="space-y-4 pt-4 border-t border-[var(--border-color)]">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Optional Health Information
            </h4>
            <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
              Optional reference fields for your personal records. Self-reported information is not automatically fed into the machine learning model.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--text-primary)]">Date of Birth (Optional)</span>
              <input
                type="date"
                value={dob}
                onChange={(e) => {
                  setDob(e.target.value);
                  markDirty();
                }}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--text-primary)]">Gender (Optional)</span>
              <input
                type="text"
                value={gender}
                onChange={(e) => {
                  setGender(e.target.value);
                  markDirty();
                }}
                placeholder="Prefer not to say"
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--text-primary)]">Blood Group (Optional)</span>
              <select
                value={bloodGroup}
                onChange={(e) => {
                  setBloodGroup(e.target.value);
                  markDirty();
                }}
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
              >
                <option value="">Not specified</option>
                <option>A+</option>
                <option>A-</option>
                <option>B+</option>
                <option>B-</option>
                <option>AB+</option>
                <option>AB-</option>
                <option>O+</option>
                <option>O-</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              Self-Reported Asthma Diagnosis Status
            </span>
            <input
              type="text"
              value={diagnosisStatus}
              onChange={(e) => {
                setDiagnosisStatus(e.target.value);
                markDirty();
              }}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </label>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              Known Asthma Triggers
            </span>
            <TriggerSelector
              selected={triggers}
              onChange={(next) => {
                setTriggers(next);
                markDirty();
              }}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                Prescribed Medication Information
              </span>
              <textarea
                rows={2}
                value={medication}
                onChange={(e) => {
                  setMedication(e.target.value);
                  markDirty();
                }}
                placeholder="e.g. Salbutamol reliever inhaler as needed"
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                Asthma Action Plan Notes
              </span>
              <textarea
                rows={2}
                value={actionPlan}
                onChange={(e) => {
                  setActionPlan(e.target.value);
                  markDirty();
                }}
                placeholder="Clinician-provided action steps"
                className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              Additional Health Notes
            </span>
            <textarea
              rows={2}
              value={healthNotes}
              onChange={(e) => {
                setHealthNotes(e.target.value);
                markDirty();
              }}
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </label>
        </div>
      ) : (
        /* Caregiver-Specific Fields */
        <div className="space-y-4 pt-4 border-t border-[var(--border-color)]">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Linked Patients & Notification Preferences
          </h4>
          <div className="space-y-2">
            {linkedPatients.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-xs"
              >
                <span className="font-bold text-[var(--text-primary)]">{p.name}</span>
                <span className="text-[var(--text-secondary)]">Authorised Caregiver</span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-4 text-xs">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={notifyCritical}
                onChange={(e) => {
                  setNotifyCritical(e.target.checked);
                  markDirty();
                }}
                className="h-4 w-4 accent-[var(--accent-primary)]"
              />
              <span>Critical Alert Notifications</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={notifyElevated}
                onChange={(e) => {
                  setNotifyElevated(e.target.checked);
                  markDirty();
                }}
                className="h-4 w-4 accent-[var(--accent-primary)]"
              />
              <span>Elevated Risk Warnings</span>
            </label>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--status-alert-border)] bg-[var(--status-alert-bg)] px-3 py-2 text-xs text-[var(--status-alert)]">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--status-ok-border)] bg-[var(--status-ok-bg)] px-3 py-2 text-xs text-[var(--status-ok)]">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
        {onClose && (
          <button
            type="button"
            onClick={handleCancel}
            className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
        >
          <Save className="w-3.5 h-3.5" />
          Save Changes
        </button>
      </div>
    </form>
  );
};
