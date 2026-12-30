import { useMemo, useState } from 'react';
import {
  Search,
  CheckCircle2,
  UserCheck,
  Bus,
  Phone,
  CreditCard,
  GraduationCap,
  Calendar,
  Loader2,
  Eye,
  Printer,
} from 'lucide-react';
import { useApplications } from '../hooks/useApplications';
import { useToast } from '../context/ToastContext';
import { formatDate, formatDateTime, formatSerialNumber, maskAadhaar } from '../lib/utils';
import { printApplicationReceipt } from '../lib/printApplication';
import { StatusBadge } from '../components/StatusBadge';
import { ApplicationDetailModal } from '../components/ApplicationDetailModal';
import type { Application } from '../types/database';

export function SearchPage() {
  const {
    applications,
    loading,
    updateApplicationStatus,
    replaceApplicationInState,
  } = useApplications();
  const { showToast } = useToast();

  const [query, setQuery] = useState('');
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [deliveringId, setDeliveringId] = useState<string | null>(null);
  const [deliveredBanner, setDeliveredBanner] = useState<Application | null>(null);
  const [deliveredToNames, setDeliveredToNames] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return applications.slice(0, 12);

    return applications.filter((app) => {
      const serialStr = app.serial_number != null ? String(app.serial_number) : '';
      return (
        app.student_name.toLowerCase().includes(q) ||
        app.phone_number.toLowerCase().includes(q) ||
        app.application_number.toLowerCase().includes(q) ||
        app.aadhaar_last_four.toLowerCase().includes(q) ||
        serialStr.includes(q.replace(/^#/, ''))
      );
    });
  }, [applications, query]);

  const handleMarkDelivered = async (app: Application) => {
    setDeliveringId(app.id);
    try {
      const recipientName = (deliveredToNames[app.id] ?? app.delivered_to ?? app.student_name).trim();
      const updated = await updateApplicationStatus(app.id, 'DELIVERED', {
        delivered_to: recipientName || app.student_name,
      });
      setDeliveredBanner(updated);
      if (selectedApp?.id === updated.id) {
        setSelectedApp(updated);
      }
      showToast(
        `Bus pass ${updated.application_number} marked as DELIVERED.`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to mark as delivered', 'error');
    } finally {
      setDeliveringId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Search &amp; Deliver Bus Pass</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Search by Student Name, Mobile Number, Application ID, or Aadhaar last 4 digits
        </p>
      </div>

      {/* Prominent Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search student name, 10-digit mobile, BP-2026..., or last 4 digits of Aadhaar..."
            className="w-full pl-12 pr-4 py-3.5 rounded-xl border border-slate-300 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-navy-800 focus:border-transparent"
            autoFocus
          />
        </div>
        <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500">
          <span>
            {query.trim()
              ? `Found ${filtered.length} matching application${filtered.length === 1 ? '' : 's'}`
              : `Showing latest ${Math.min(12, applications.length)} applications`}
          </span>
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-navy-800 font-semibold hover:underline"
            >
              Clear Search
            </button>
          )}
        </div>
      </div>

      {/* Delivery Confirmation Banner */}
      {deliveredBanner && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3 text-emerald-900">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold">
              Delivery Confirmed — {deliveredBanner.application_number}
            </p>
            <p className="text-xs text-emerald-800 mt-0.5">
              Bus pass for <strong>{deliveredBanner.student_name}</strong> was marked as{' '}
              <strong>DELIVERED</strong> on {formatDateTime(deliveredBanner.delivered_at)}.
            </p>
          </div>
        </div>
      )}

      {/* Results */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-7 h-7 animate-spin text-navy-800" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <p className="text-slate-700 font-medium">No matching applications found</p>
          <p className="text-xs text-slate-500 mt-1">
            Verify the Application ID, mobile number, student name, or Aadhaar last 4 digits.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((app) => (
            <div
              key={app.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs hover:shadow-sm transition-shadow flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {app.serial_number != null && (
                        <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded-md border border-slate-200">
                          S.No {formatSerialNumber(app.serial_number)}
                        </span>
                      )}
                      <span className="font-mono text-xs font-bold text-navy-800 bg-navy-50 px-2.5 py-1 rounded-md border border-navy-100">
                        {app.application_number}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mt-2">{app.student_name}</h3>
                  </div>
                  <StatusBadge status={app.status} />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-mono">{app.phone_number}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-mono">{maskAadhaar(app.aadhaar_last_four)}</span>
                  </div>
                  <div className="flex items-center gap-1.5 col-span-2">
                    <GraduationCap className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{app.college_name}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Bus className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{app.bus_route}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{formatDate(app.application_date)}</span>
                  </div>
                </div>

                {(app.received_by || app.delivered_to) && (
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200/70">
                    <div>
                      <span className="text-slate-400">Received By:</span>{' '}
                      <span className="font-medium text-slate-800">{app.received_by || '—'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Delivered To:</span>{' '}
                      <span className="font-medium text-slate-800">{app.delivered_to || '—'}</span>
                    </div>
                  </div>
                )}

                {app.delivered_at && (
                  <p className="mt-3 text-xs text-emerald-700 font-medium bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200/70">
                    Delivered{app.delivered_to ? ` to ${app.delivered_to}` : ''} on{' '}
                    {formatDateTime(app.delivered_at)}
                  </p>
                )}
              </div>

              {app.status !== 'DELIVERED' && (
                <div>
                  <label
                    htmlFor={`delivered-to-${app.id}`}
                    className="block text-[11px] font-medium text-slate-500 mb-1"
                  >
                    Delivered To (Name)
                  </label>
                  <input
                    id={`delivered-to-${app.id}`}
                    type="text"
                    value={deliveredToNames[app.id] ?? app.delivered_to ?? app.student_name}
                    onChange={(e) =>
                      setDeliveredToNames((prev) => ({ ...prev, [app.id]: e.target.value }))
                    }
                    placeholder="Name of person receiving pass"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-navy-800"
                  />
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedApp(app)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Open &amp; Verify
                </button>

                <button
                  type="button"
                  onClick={() => printApplicationReceipt(app)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
                  title="Print Receipt"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>

                {app.status !== 'DELIVERED' && (
                  <button
                    type="button"
                    disabled={deliveringId === app.id}
                    onClick={() => handleMarkDelivered(app)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-60 transition-colors"
                  >
                    {deliveringId === app.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <UserCheck className="w-3.5 h-3.5" />
                    )}
                    MARK AS DELIVERED
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ApplicationDetailModal
        application={selectedApp}
        onClose={() => setSelectedApp(null)}
        onUpdated={(updated) => {
          replaceApplicationInState(updated);
          setSelectedApp(updated);
          if (updated.status === 'DELIVERED') {
            setDeliveredBanner(updated);
          }
        }}
      />
    </div>
  );
}
