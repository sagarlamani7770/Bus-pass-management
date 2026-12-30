import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Clock,
  RefreshCw,
  CheckCircle,
  PackageCheck,
  Plus,
  ArrowRight,
  CalendarDays,
  Loader2,
} from 'lucide-react';
import { useApplications } from '../hooks/useApplications';
import { formatDate, formatSerialNumber, getTodayISO, maskAadhaar } from '../lib/utils';
import { StatusBadge } from '../components/StatusBadge';
import { ApplicationDetailModal } from '../components/ApplicationDetailModal';
import type { Application } from '../types/database';

export function DashboardPage() {
  const { applications, loading, error, refetch, replaceApplicationInState } = useApplications();
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);

  const today = getTodayISO();

  const stats = useMemo(() => {
    const total = applications.length;
    const pending = applications.filter((a) => a.status === 'PENDING').length;
    const inProgress = applications.filter((a) => a.status === 'IN PROGRESS').length;
    const completed = applications.filter((a) => a.status === 'COMPLETED').length;
    const delivered = applications.filter((a) => a.status === 'DELIVERED').length;
    return { total, pending, inProgress, completed, delivered };
  }, [applications]);

  const todaysApplications = useMemo(
    () => applications.filter((a) => a.application_date === today),
    [applications, today]
  );

  const recentApplications = useMemo(() => applications.slice(0, 6), [applications]);

  const statCards = [
    {
      label: 'Total Applications',
      value: stats.total,
      icon: FileText,
      accent: 'bg-navy-900 text-white',
      border: 'border-slate-200',
    },
    {
      label: 'Pending Applications',
      value: stats.pending,
      icon: Clock,
      accent: 'bg-amber-50 text-amber-700',
      border: 'border-amber-200/80',
    },
    {
      label: 'In Progress',
      value: stats.inProgress,
      icon: RefreshCw,
      accent: 'bg-blue-50 text-blue-700',
      border: 'border-blue-200/80',
    },
    {
      label: 'Completed',
      value: stats.completed,
      icon: CheckCircle,
      accent: 'bg-indigo-50 text-indigo-700',
      border: 'border-indigo-200/80',
    },
    {
      label: 'Delivered',
      value: stats.delivered,
      icon: PackageCheck,
      accent: 'bg-emerald-50 text-emerald-700',
      border: 'border-emerald-200/80',
    },
  ];

  const overviewRows = [
    { label: 'Pending', count: stats.pending, color: 'bg-amber-500' },
    { label: 'In Progress', count: stats.inProgress, color: 'bg-blue-500' },
    { label: 'Completed', count: stats.completed, color: 'bg-indigo-500' },
    { label: 'Delivered', count: stats.delivered, color: 'bg-emerald-500' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-7 h-7 animate-spin text-navy-800" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Administrative Overview</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Live bus pass processing metrics and today&apos;s counter activity
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
          <Link
            to="/new-application"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Quick Add Application
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          Failed to load dashboard data: {error}
        </div>
      )}

      {/* 5 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`bg-white rounded-xl border ${card.border} p-5 shadow-2xs hover:shadow-sm transition-shadow`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                  {card.label}
                </span>
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${card.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">{card.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Status Overview */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <h2 className="text-base font-semibold text-navy-900">Application Status Overview</h2>
          <p className="text-xs text-slate-500 mt-0.5">Distribution across processing stages</p>

          <div className="mt-5 space-y-4">
            {overviewRows.map((row) => {
              const pct = stats.total > 0 ? Math.round((row.count / stats.total) * 100) : 0;
              return (
                <div key={row.label}>
                  <div className="flex items-center justify-between text-xs font-medium mb-1.5">
                    <span className="text-slate-700">{row.label}</span>
                    <span className="text-slate-900 font-semibold tabular-nums">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${row.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Delivery Completion Rate</span>
            <span className="font-bold text-emerald-700">
              {stats.total > 0 ? Math.round((stats.delivered / stats.total) * 100) : 0}%
            </span>
          </div>
        </div>

        {/* Today's Applications */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-navy-800" />
              <div>
                <h2 className="text-base font-semibold text-navy-900">
                  Today&apos;s Applications ({todaysApplications.length})
                </h2>
                <p className="text-xs text-slate-500">Applications dated {formatDate(today)}</p>
              </div>
            </div>
            <Link
              to="/applications"
              className="text-xs font-semibold text-navy-800 hover:text-navy-900 inline-flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {todaysApplications.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-lg border border-dashed border-slate-200">
              <p className="text-sm text-slate-500">No applications registered for today yet.</p>
              <Link
                to="/new-application"
                className="mt-2 inline-block text-xs font-semibold text-navy-800 hover:underline"
              >
                Register first application →
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                    <th className="py-2.5 pr-3 font-semibold">App ID</th>
                    <th className="py-2.5 px-3 font-semibold">Student</th>
                    <th className="py-2.5 px-3 font-semibold">Route</th>
                    <th className="py-2.5 pl-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {todaysApplications.slice(0, 5).map((app) => (
                    <tr
                      key={app.id}
                      onClick={() => setSelectedApp(app)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="py-3 pr-3 font-mono text-xs font-semibold text-navy-900">
                        {app.application_number}
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-medium text-slate-900">{app.student_name}</p>
                        <p className="text-xs text-slate-500">{app.college_name}</p>
                      </td>
                      <td className="py-3 px-3 text-slate-600">{app.bus_route}</td>
                      <td className="py-3 pl-3">
                        <StatusBadge status={app.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Recent Applications */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-navy-900">Recent Applications</h2>
            <p className="text-xs text-slate-500">Latest student submissions across all dates</p>
          </div>
          <Link
            to="/applications"
            className="text-xs font-semibold text-navy-800 hover:text-navy-900 inline-flex items-center gap-1"
          >
            Manage All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentApplications.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No applications found in the database.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="py-3 px-4 font-semibold">S.No</th>
                  <th className="py-3 px-4 font-semibold">Application ID</th>
                  <th className="py-3 px-4 font-semibold">Student Name</th>
                  <th className="py-3 px-4 font-semibold">Aadhaar</th>
                  <th className="py-3 px-4 font-semibold">Mobile</th>
                  <th className="py-3 px-4 font-semibold">Date</th>
                  <th className="py-3 px-5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentApplications.map((app, index) => (
                  <tr
                    key={app.id}
                    onClick={() => setSelectedApp(app)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-600">
                      {app.serial_number != null
                        ? formatSerialNumber(app.serial_number)
                        : formatSerialNumber(recentApplications.length - index)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-navy-900">
                      {app.application_number}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-900">{app.student_name}</p>
                      <p className="text-xs text-slate-500">{app.college_name}</p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                      {maskAadhaar(app.aadhaar_last_four)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{app.phone_number}</td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {formatDate(app.application_date)}
                    </td>
                    <td className="py-3.5 px-5">
                      <StatusBadge status={app.status} />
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
