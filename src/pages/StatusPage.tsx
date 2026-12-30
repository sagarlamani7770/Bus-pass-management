import { useMemo, useState } from 'react';
import { Eye, Loader2 } from 'lucide-react';
import { useApplications } from '../hooks/useApplications';
import { useToast } from '../context/ToastContext';
import { formatDate, formatSerialNumber, maskAadhaar } from '../lib/utils';
import {
  APPLICATION_STATUSES,
  type Application,
  type ApplicationStatus,
} from '../types/database';
import { StatusBadge } from '../components/StatusBadge';
import { ApplicationDetailModal } from '../components/ApplicationDetailModal';

type TabFilter = 'ALL' | ApplicationStatus;

const TABS: { key: TabFilter; label: string }[] = [
  { key: 'ALL', label: 'All Applications' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'IN PROGRESS', label: 'In Progress' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'DELIVERED', label: 'Delivered' },
];

export function StatusPage() {
  const {
    applications,
    loading,
    updateApplicationStatus,
    replaceApplicationInState,
  } = useApplications();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<TabFilter>('ALL');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);

  const counts = useMemo(() => {
    const map: Record<TabFilter, number> = {
      ALL: applications.length,
      PENDING: 0,
      'IN PROGRESS': 0,
      COMPLETED: 0,
      DELIVERED: 0,
    };
    for (const app of applications) {
      map[app.status] += 1;
    }
    return map;
  }, [applications]);

  const visibleApplications = useMemo(() => {
    if (activeTab === 'ALL') return applications;
    return applications.filter((a) => a.status === activeTab);
  }, [applications, activeTab]);

  const handleMoveStatus = async (app: Application, nextStatus: ApplicationStatus) => {
    if (app.status === nextStatus) return;
    setUpdatingId(app.id);
    try {
      await updateApplicationStatus(app.id, nextStatus);
      showToast(`${app.application_number} moved to ${nextStatus}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to move status', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Status Management</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Filter applications by stage and move them through the processing pipeline
        </p>
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                isActive
                  ? 'bg-navy-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-xs tabular-nums ${
                  isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {counts[tab.key]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-7 h-7 animate-spin text-navy-800" />
          </div>
        ) : visibleApplications.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No applications in this status.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="py-3.5 px-4 font-semibold">S.No</th>
                  <th className="py-3.5 px-4 font-semibold">Application ID</th>
                  <th className="py-3.5 px-4 font-semibold">Student</th>
                  <th className="py-3.5 px-4 font-semibold">Aadhaar</th>
                  <th className="py-3.5 px-4 font-semibold">Bus Route</th>
                  <th className="py-3.5 px-4 font-semibold">Date</th>
                  <th className="py-3.5 px-4 font-semibold">Status</th>
                  <th className="py-3.5 px-5 font-semibold text-right">Move To</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleApplications.map((app, index) => (
                  <tr key={app.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-600">
                      {app.serial_number != null
                        ? formatSerialNumber(app.serial_number)
                        : formatSerialNumber(visibleApplications.length - index)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-navy-900">
                      {app.application_number}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-900">{app.student_name}</p>
                      <p className="text-xs text-slate-500">{app.phone_number}</p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                      {maskAadhaar(app.aadhaar_last_four)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{app.bus_route}</td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {formatDate(app.application_date)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center justify-end gap-2">
                        <select
                          aria-label={`Move ${app.application_number} to status`}
                          value={app.status}
                          disabled={updatingId === app.id}
                          onChange={(e) =>
                            handleMoveStatus(app, e.target.value as ApplicationStatus)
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
                          className="p-1.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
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
