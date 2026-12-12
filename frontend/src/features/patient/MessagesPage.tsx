import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Phone, Search, Send, WifiOff } from 'lucide-react';
import { useBreathStore } from '../../store/useBreathStore';

export const MessagesPage: React.FC = () => {
  const {
    role,
    patientName,
    messages,
    sendMessage,
    linkedCaregivers,
    linkedPatients,
    contacts,
    isOffline,
  } = useBreathStore();

  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  const conversations = useMemo(() => {
    const base =
      role === 'caregiver'
        ? linkedPatients.map((p) => ({
            id: p.id,
            name: p.name,
            relationship: 'Monitored Patient',
            phone: contacts[0]?.phone ?? '112',
          }))
        : linkedCaregivers.map((c) => ({
            id: c.id,
            name: c.name,
            relationship: c.relationship,
            phone: contacts[0]?.phone ?? '112',
          }));

    const q = search.trim().toLowerCase();
    return q
      ? base.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.relationship.toLowerCase().includes(q)
        )
      : base;
  }, [role, linkedCaregivers, linkedPatients, contacts, search]);

  const activeConv = conversations.find((c) => c.id === selectedId) ?? conversations[0] ?? null;
  const lastMsg = messages[messages.length - 1];

  const quickReplies =
    role === 'caregiver'
      ? ['Are you okay?', 'Calling you.', 'On my way.', 'Do you need help?']
      : ["I'm okay.", 'Need help.', 'Using my inhaler.', 'Please call me.'];

  const handleSend = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    sendMessage(trimmed);
    setDraft('');
  };

  return (
    <div className="space-y-4">
      {/* Mobile Conversation List (when no conversation is selected) */}
      {!selectedId && (
        <div className="md:hidden space-y-3">
          <header>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">Messages</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Direct messaging with your {role === 'caregiver' ? 'patients' : 'caregivers'}. Not a guaranteed emergency channel.
            </p>
          </header>

          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search conversations..."
              aria-label="Search conversations"
              className="w-full min-h-[48px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] pl-10 pr-4 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-2">
            {conversations.map((conv) => (
              <button
                key={conv.id}
                type="button"
                onClick={() => setSelectedId(conv.id)}
                className="w-full min-h-[64px] flex items-center gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-3.5 text-left"
              >
                <div className="w-11 h-11 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center font-bold text-sm shrink-0">
                  {conv.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {conv.name}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)] shrink-0">
                      {lastMsg ? new Date(lastMsg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                    {lastMsg?.text ?? conv.relationship}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Chat Interface (full-screen on mobile when selected, always visible on desktop) */}
      {activeConv && (
        <div className={`${selectedId ? 'flex' : 'hidden md:flex'} flex-col rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] min-h-[68dvh] overflow-hidden`}>
          {/* Chat Header */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[var(--border-color)] bg-[var(--bg-secondary)]">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Back to conversations"
                className="md:hidden min-w-[48px] min-h-[48px] -ml-2 flex items-center justify-center text-[var(--accent-primary)]"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="w-9 h-9 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center font-bold text-xs shrink-0">
                {activeConv.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                  {activeConv.name}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] truncate">
                  {activeConv.relationship}
                </p>
              </div>
            </div>

            <a
              href={`tel:${activeConv.phone}`}
              className="inline-flex items-center gap-1.5 min-h-[48px] px-3.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--accent-primary)]"
            >
              <Phone className="w-4 h-4" />
              <span>Call</span>
            </a>
          </div>

          {isOffline && (
            <div className="flex items-center gap-2 px-4 py-2 text-xs bg-[var(--status-watch-bg)] text-[var(--status-watch)] border-b border-[var(--status-watch-border)]">
              <WifiOff className="w-3.5 h-3.5 shrink-0" />
              <span>Offline — messages will be queued until connectivity returns.</span>
            </div>
          )}

          {/* Message History */}
          <div className="flex-1 p-4 space-y-3 overflow-y-auto">
            {messages.map((m) => {
              const isSelf =
                (role === 'patient' && m.sender === 'Patient') ||
                (role === 'caregiver' && m.sender === 'Caregiver');
              const isSystem = m.sender === 'BREATH';

              if (isSystem) {
                return (
                  <div
                    key={m.id}
                    className="rounded-xl border border-[var(--status-alert-border)] bg-[var(--msg-system-bg)] px-3.5 py-2.5 text-xs text-[var(--msg-system-text)]"
                  >
                    <p className="font-semibold">{m.text}</p>
                    <div className="mt-1 flex items-center justify-between text-[11px]">
                      <span>{new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      <Link
                        to={role === 'caregiver' ? '/caregiver/alerts' : '/patient/alerts'}
                        className="font-bold underline"
                      >
                        View Alert Details
                      </Link>
                    </div>
                  </div>
                );
              }

              return (
                <div key={m.id} className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}>
                  <div
                    className="max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed"
                    style={{
                      backgroundColor: isSelf ? 'var(--msg-outgoing-bg)' : 'var(--msg-incoming-bg)',
                      color: isSelf ? 'var(--msg-outgoing-text)' : 'var(--msg-incoming-text)',
                    }}
                  >
                    <p>{m.text}</p>
                  </div>
                  <span className="text-[10px] text-[var(--text-muted)] mt-1 px-1">
                    {m.sender === 'Patient' ? patientName : m.sender} •{' '}
                    {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    {isOffline ? ' • Queued offline' : ''}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Quick Replies & Composer */}
          <div className="p-3 border-t border-[var(--border-color)] bg-[var(--bg-secondary)] space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {quickReplies.map((qr) => (
                <button
                  key={qr}
                  type="button"
                  onClick={() => handleSend(qr)}
                  className="min-h-[36px] px-3 rounded-full border border-[var(--border-color)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                >
                  {qr}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend(draft);
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type a message..."
                aria-label="Message input"
                className="flex-1 min-h-[48px] rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)]"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="min-w-[48px] min-h-[48px] rounded-xl bg-[var(--accent-primary)] text-white flex items-center justify-center shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
