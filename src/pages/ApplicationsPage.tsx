import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Loader2, Plus, Printer, RefreshCw } from 'lucide-react';
import { useApplications } from '../hooks/useApplications';
import { useToast } from '../context/ToastContext';
import { formatDate, formatSerialNumber } from '../lib/utils';
import { printApplicationReceipt } from '../lib/printApplication';
import { APPLICATION_STATUSES, type Application, type ApplicationStatus } from '../types/database';
import { StatusBadge } from '../components/StatusBadge';
import { ApplicationDetailModal } from '../components/ApplicationDetailModal';

export function ApplicationsPage() {
  const {
    applications,
    loading,
    error,
    refetch,
    updateApplicationStatus,
    replaceApplicationInState,
  } = useApplications();
  const { showToast } = useToast();
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);

  const handleStatusChange = async (app: Application, nextStatus: ApplicationStatus) => {
    if (app.status === nextStatus) return;
    setUpdatingId(app.id);
    try {
      await updateApplicationStatus(app.id, nextStatus);
      showToast(`${app.application_number} updated to ${nextStatus}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Status update failed', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Application Management</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            View all student applications and update processing status immediately
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
          <Link
            to="/new-application"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Application
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-7 h-7 animate-spin text-navy-800" />
          </div>
        ) : applications.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No applications registered yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="py-3.5 px-4 font-semibold">S.No</th>
                  <th className="py-3.5 px-4 font-semibold">Application ID</th>
                  <th className="py-3.5 px-4 font-semibold">Student Name</th>
                  <th className="py-3.5 px-4 font-semibold">Mobile Number</th>
                  <th className="py-3.5 px-4 font-semibold">College</th>
                  <th className="py-3.5 px-4 font-semibold">Application Date</th>
                  <th className="py-3.5 px-4 font-semibold">Current Status</th>
                  <th className="py-3.5 px-5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map((app, index) => (
                  <tr key={app.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-600">
                      {app.serial_number != null
                        ? formatSerialNumber(app.serial_number)
                        : formatSerialNumber(applications.length - index)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-navy-900">
                      {app.application_number}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-900">{app.student_name}</td>
                    <td className="py-3.5 px-4 text-slate-700 font-mono text-xs">
                      {app.phone_number}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{app.college_name}</td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {formatDate(app.application_date)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center justify-end gap-2">
                        <select
                          aria-label={`Change status for ${app.application_number}`}
                          value={app.status}
                          disabled={updatingId === app.id}
                          onChange={(e) =>
                            handleStatusChange(app, e.target.value as ApplicationStatus)
                          }
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-navy-800 disabled:opacity-50"
                        >
                          {APPLICATION_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setSelectedApp(app)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => printApplicationReceipt(app)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                          title="Print Receipt"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Print
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ApplicationDetailModal
        application={selectedApp}
        onClose={() => setSelectedApp(null)}
        onUpdated={(updated) => {
          replaceApplicationInState(updated);
          setSelectedApp(updated);
        }}
      />
    </div>
  );
}
