import { useEffect, useState } from 'react';
import {
  X,
  CheckCircle2,
  Clock,
  Phone,
  GraduationCap,
  Bus,
  Calendar,
  CreditCard,
  History,
  Loader2,
  Printer,
  UserCheck,
  Save,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatDate, formatDateTime, formatSerialNumber, maskAadhaar } from '../lib/utils';
import { printApplicationReceipt } from '../lib/printApplication';
import {
  APPLICATION_STATUSES,
  type Application,
  type ApplicationStatus,
  type ApplicationStatusHistory,
} from '../types/database';
import { StatusBadge } from './StatusBadge';
import { useToast } from '../context/ToastContext';

interface ApplicationDetailModalProps {
  application: Application | null;
  onClose: () => void;
  onUpdated: (updated: Application) => void;
}

export function ApplicationDetailModal({
  application,
  onClose,
  onUpdated,
}: ApplicationDetailModalProps) {
  const { showToast } = useToast();
  const [history, setHistory] = useState<ApplicationStatusHistory[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [receivedBy, setReceivedBy] = useState('');
  const [deliveredTo, setDeliveredTo] = useState('');
  const [savingNames, setSavingNames] = useState(false);

  useEffect(() => {
    if (!application) return;
    setReceivedBy(application.received_by ?? '');
    setDeliveredTo(application.delivered_to ?? '');
    let mounted = true;
    setLoadingHistory(true);

    supabase
      .from('application_status_history')
      .select('*, changer:profiles!changed_by(id, full_name, email)')
      .eq('application_id', application.id)
      .order('changed_at', { ascending: false })
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) {
          console.error('Error loading status history:', error.message);
        } else {
          setHistory((data as ApplicationStatusHistory[]) || []);
        }
        setLoadingHistory(false);
      });

    return () => {
      mounted = false;
    };
  }, [application]);

  if (!application) return null;

  const handleSaveNames = async () => {
    setSavingNames(true);
    try {
      const { data, error } = await supabase
        .from('applications')
        .update({
          received_by: receivedBy.trim() || null,
          delivered_to: deliveredTo.trim() || null,
        })
        .eq('id', application.id)
        .select('*')
        .single();

      if (error) throw error;
      const updated = data as Application;
      onUpdated(updated);
      showToast('Received By & Delivered To names saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save names', 'error');
    } finally {
      setSavingNames(false);
    }
  };

  const handleStatusChange = async (newStatus: ApplicationStatus) => {
    if (newStatus === application.status) return;
    setUpdating(true);
    try {
      const payload: Partial<Application> = {
        status: newStatus,
        received_by: receivedBy.trim() || null,
        delivered_to:
          newStatus === 'DELIVERED'
            ? deliveredTo.trim() || application.student_name
            : deliveredTo.trim() || null,
      };
      if (newStatus === 'DELIVERED') {
        payload.delivered_at = new Date().toISOString();
      }

      const { data, error } = await supabase
        .from('applications')
        .update(payload)
        .eq('id', application.id)
        .select('*')
        .single();

      if (error) throw error;

      const updated = data as Application;
      onUpdated(updated);
      showToast(
        newStatus === 'DELIVERED'
          ? `Bus pass ${updated.application_number} marked as DELIVERED.`
          : `Status updated to ${newStatus}.`,
        'success'
      );

      // Refresh history
      const { data: histData } = await supabase
        .from('application_status_history')
        .select('*, changer:profiles!changed_by(id, full_name, email)')
        .eq('application_id', application.id)
        .order('changed_at', { ascending: false });
      if (histData) setHistory(histData as ApplicationStatusHistory[]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update status', 'error');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-navy-900 text-white flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-navy-200 font-medium uppercase tracking-wider">
              Application Record • S.No {formatSerialNumber(application.serial_number)}
            </p>
            <h3 className="text-lg font-bold">{application.application_number}</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                printApplicationReceipt({
                  ...application,
                  received_by: receivedBy.trim() || application.received_by,
                  delivered_to: deliveredTo.trim() || application.delivered_to,
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Receipt
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-navy-200 hover:text-white hover:bg-navy-800 transition-colors"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h4 className="text-xl font-bold text-slate-900">{application.student_name}</h4>
              <p className="text-sm text-slate-500 mt-0.5">
                Registered on {formatDate(application.application_date)}
              </p>
            </div>
            <StatusBadge status={application.status} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <CreditCard className="w-4 h-4 text-navy-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Aadhaar (Masked)</p>
                <p className="font-semibold text-slate-900 font-mono">
                  {maskAadhaar(application.aadhaar_last_four)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <Phone className="w-4 h-4 text-navy-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Mobile Number</p>
                <p className="font-semibold text-slate-900">{application.phone_number}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <GraduationCap className="w-4 h-4 text-navy-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">College / School</p>
                <p className="font-semibold text-slate-900">{application.college_name}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <Bus className="w-4 h-4 text-navy-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Bus Route</p>
                <p className="font-semibold text-slate-900">{application.bus_route}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <Calendar className="w-4 h-4 text-navy-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Application Date</p>
                <p className="font-semibold text-slate-900">
                  {formatDate(application.application_date)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <Clock className="w-4 h-4 text-navy-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Delivered At</p>
                <p className="font-semibold text-slate-900">
                  {application.delivered_at ? formatDateTime(application.delivered_at) : 'Not yet delivered'}
                </p>
              </div>
            </div>
          </div>

          {application.remarks && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-sm">
              <p className="text-xs font-medium text-slate-500 mb-1">Additional Remarks</p>
              <p className="text-slate-800">{application.remarks}</p>
            </div>
          )}

          {/* Received By & Delivered To Names */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-navy-700" />
                Handling &amp; Delivery Names
              </p>
              <button
                type="button"
                disabled={savingNames}
                onClick={handleSaveNames}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 disabled:opacity-60 transition-colors"
              >
                {savingNames ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                Save Names
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="modalReceivedBy"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Received By (Name)
                </label>
                <input
                  id="modalReceivedBy"
                  type="text"
                  value={receivedBy}
                  onChange={(e) => setReceivedBy(e.target.value)}
                  placeholder="Staff / receiver name"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-navy-800"
                />
              </div>
              <div>
                <label
                  htmlFor="modalDeliveredTo"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Delivered To (Name)
                </label>
                <input
                  id="modalDeliveredTo"
                  type="text"
                  value={deliveredTo}
                  onChange={(e) => setDeliveredTo(e.target.value)}
                  placeholder={application.student_name}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-navy-800"
                />
              </div>
            </div>
          </div>

          {/* Status Update Controls */}
          <div className="p-4 rounded-xl bg-navy-50 border border-navy-200 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-navy-900">Update Processing Status</p>
              {updating && <Loader2 className="w-4 h-4 animate-spin text-navy-800" />}
            </div>
            <div className="flex flex-wrap gap-2">
              {APPLICATION_STATUSES.map((st) => (
                <button
                  key={st}
                  type="button"
                  disabled={updating || application.status === st}
                  onClick={() => handleStatusChange(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                    application.status === st
                      ? 'bg-navy-900 text-white border-navy-900 cursor-default'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-navy-700 hover:text-navy-900 disabled:opacity-50'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {application.status !== 'DELIVERED' && (
              <button
                type="button"
                disabled={updating}
                onClick={() => handleStatusChange('DELIVERED')}
                className="w-full mt-2 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60 transition-colors shadow-xs"
              >
                <CheckCircle2 className="w-4 h-4" />
                MARK AS DELIVERED
              </button>
            )}
          </div>

          {/* Audit History */}
          <div>
            <h5 className="text-sm font-semibold text-slate-900 flex items-center gap-2 mb-3">
              <History className="w-4 h-4 text-navy-700" />
              Status History
            </h5>
            {loadingHistory ? (
              <p className="text-xs text-slate-500">Loading status history...</p>
            ) : history.length === 0 ? (
              <p className="text-xs text-slate-500">No history entries recorded yet.</p>
            ) : (
              <div className="space-y-2.5">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 text-xs p-2.5 rounded-lg bg-slate-50 border border-slate-200/70"
                  >
                    <div>
                      <p className="font-semibold text-slate-800">
                        {item.old_status ? `${item.old_status} → ${item.new_status}` : item.new_status}
                      </p>
                      <p className="text-slate-500 mt-0.5">
                        {item.note || 'Status changed'} • by{' '}
                        <span className="font-medium text-slate-700">
                          {item.changer?.full_name || 'Staff'}
                        </span>
                      </p>
                    </div>
                    <span className="text-slate-400 shrink-0">{formatDateTime(item.changed_at)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
