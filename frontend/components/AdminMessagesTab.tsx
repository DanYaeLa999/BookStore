import { useState } from 'react';
import {
  CheckCheck,
  ChevronDown,
  ChevronUp,
  Mail,
  MailOpen,
  Reply,
  Trash2,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { apiRequest, formatDateTime } from '../lib/api';
import { ContactMessage } from '../types';

interface AdminMessagesTabProps {
  messages: ContactMessage[];
  onRefresh: () => void | Promise<void>;
}

export function AdminMessagesTab({ messages, onRefresh }: AdminMessagesTabProps) {
  const { t } = useLanguage();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const unreadCount = messages.filter((m) => !m.isRead).length;

  const handleMarkRead = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      await apiRequest(`/api/contact/${id}/read`, { method: 'PUT' });
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this message?')) return;
    setBusyId(id);
    setError(null);
    try {
      await apiRequest(`/api/contact/${id}`, { method: 'DELETE' });
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-bookhaven-ink">
            Contact messages
          </h2>
          <p className="mt-0.5 text-xs text-bookhaven-muted">
            {messages.length} total · {unreadCount} unread
          </p>
        </div>
        <button
          type="button"
          onClick={() => void onRefresh()}
          className="gallery-button gallery-button-secondary px-4 text-xs"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-bookhaven-rust/30 bg-bookhaven-rust/10 px-4 py-3 text-sm text-bookhaven-rust"
        >
          {error}
        </div>
      )}

      {/* List */}
      {messages.length === 0 ? (
        <div className="glass-card glass-card-sheen p-10 text-center">
          <Mail
            className="mx-auto h-10 w-10 text-bookhaven-muted"
            strokeWidth={1.2}
          />
          <p className="mt-3 font-display text-lg text-bookhaven-ink">
            No messages yet.
          </p>
          <p className="mt-1 text-sm text-bookhaven-muted">
            Messages sent from the contact page will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map((msg) => {
            const isOpen = expanded === msg._id;
            const isBusy = busyId === msg._id;
            return (
              <article
                key={msg._id}
                className={`glass-card glass-card-sheen relative overflow-hidden ${
                  !msg.isRead ? 'ring-2 ring-bookhaven-accent/40' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => setExpanded(isOpen ? null : msg._id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-start gap-3 p-4 text-left"
                >
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                      msg.isRead
                        ? 'bg-bookhaven-muted/20 text-bookhaven-muted'
                        : 'bg-bookhaven-accent/20 text-bookhaven-accent'
                    }`}
                  >
                    {msg.isRead ? (
                      <MailOpen className="h-4 w-4" strokeWidth={1.8} />
                    ) : (
                      <Mail className="h-4 w-4" strokeWidth={1.8} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm ${
                          msg.isRead
                            ? 'font-medium text-bookhaven-muted'
                            : 'font-semibold text-bookhaven-ink'
                        }`}
                      >
                        {msg.name}
                      </span>
                      {!msg.isRead && (
                        <span className="rounded-full bg-bookhaven-accent px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                          New
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-bookhaven-muted">
                      {msg.email}
                    </p>
                    <p
                      className={`mt-1.5 truncate text-sm ${
                        msg.isRead
                          ? 'text-bookhaven-muted'
                          : 'font-medium text-bookhaven-ink'
                      }`}
                    >
                      {msg.subject}
                    </p>
                    <p className="mt-1 text-xs text-bookhaven-muted">
                      {formatDateTime(msg.createdAt)}
                    </p>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-bookhaven-muted" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-bookhaven-muted" />
                  )}
                </button>

                {isOpen && (
                  <div className="border-t border-bookhaven-line px-4 py-4 sm:px-6">
                    <p className="whitespace-pre-wrap text-sm leading-6 text-bookhaven-ink">
                      {msg.message}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <a
                        href={`mailto:${msg.email}?subject=Re: ${encodeURIComponent(
                          msg.subject
                        )}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-bookhaven-accent px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-bookhaven-accent-light"
                      >
                        <Reply className="h-3.5 w-3.5" strokeWidth={1.8} />
                        Reply by email
                      </a>
                      {!msg.isRead && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleMarkRead(msg._id)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-bookhaven-line bg-white px-4 py-1.5 text-xs font-medium text-bookhaven-ink transition-colors hover:bg-bookhaven-paper disabled:opacity-40"
                        >
                          <CheckCheck className="h-3.5 w-3.5" strokeWidth={1.8} />
                          Mark as read
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(msg._id)}
                        className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-bookhaven-rust/30 bg-bookhaven-rust/10 px-4 py-1.5 text-xs font-medium text-bookhaven-rust transition-colors hover:bg-bookhaven-rust/20 disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}