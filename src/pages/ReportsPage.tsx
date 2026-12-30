import { useMemo, useState } from 'react';
import { Download, Printer, FileSpreadsheet, Loader2 } from 'lucide-react';
import { useApplications } from '../hooks/useApplications';
import {
  exportApplicationsToCSV,
  formatDate,
  formatDateTime,
  formatSerialNumber,
  getTodayISO,
  maskAadhaar,
} from '../lib/utils';
import { StatusBadge } from '../components/StatusBadge';

export function ReportsPage() {
  const { applications, loading } = useApplications();
  const today = getTodayISO();
  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedMonth, setSelectedMonth] = useState(today.slice(0, 7));

  const summary = useMemo(() => {
    const total = applications.length;
    const daily = applications.filter((a) => a.application_date === selectedDate).length;
    const monthly = applications.filter((a) =>
      a.application_date.startsWith(selectedMonth)
    ).length;
    const pending = applications.filter((a) => a.status === 'PENDING').length;
    const delivered = applications.filter((a) => a.status === 'DELIVERED').length;
    return { total, daily, monthly, pending, delivered };
  }, [applications, selectedDate, selectedMonth]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-7 h-7 animate-spin text-navy-800" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Reports &amp; Exports</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Daily, monthly, and overall bus pass processing summaries
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportApplicationsToCSV(applications, 'bus-pass-all-applications')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export CSV / Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 transition-colors"
          >
            <Printer className="w-4 h-4" />
            Print Report
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-4 no-print">
        <div>
          <label htmlFor="reportDate" className="block text-xs font-medium text-slate-500 mb-1">
            Daily Report Date
          </label>
          <input
            id="reportDate"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-800"
          />
        </div>

        <div>
          <label htmlFor="reportMonth" className="block text-xs font-medium text-slate-500 mb-1">
            Monthly Report Month
          </label>
          <input
            id="reportMonth"
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-800"
          />
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportApplicationsToCSV(
                applications.filter((a) => a.application_date.startsWith(selectedMonth)),
                `bus-pass-${selectedMonth}`
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" />
            Export Selected Month
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase">Total Applications</p>
          <p className="mt-2 text-3xl font-bold text-navy-900 tabular-nums">{summary.total}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase">
            Daily ({formatDate(selectedDate)})
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">{summary.daily}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500 uppercase">
            Monthly ({selectedMonth})
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">{summary.monthly}</p>
        </div>
        <div className="bg-white rounded-xl border border-amber-200 p-5">
          <p className="text-xs font-medium text-amber-700 uppercase">Pending Applications</p>
          <p className="mt-2 text-3xl font-bold text-amber-700 tabular-nums">{summary.pending}</p>
        </div>
        <div className="bg-white rounded-xl border border-emerald-200 p-5">
          <p className="text-xs font-medium text-emerald-700 uppercase">Delivered Applications</p>
          <p className="mt-2 text-3xl font-bold text-emerald-700 tabular-nums">
            {summary.delivered}
          </p>
        </div>
      </div>

      {/* Printable Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-navy-900">
              Complete Application Register
            </h2>
            <p className="text-xs text-slate-500">
              Generated on {formatDateTime(new Date().toISOString())}
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500">
            {applications.length} total records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
              <tr>
                <th className="py-3 px-3 font-semibold">S.No</th>
                <th className="py-3 px-3 font-semibold">App ID</th>
                <th className="py-3 px-3 font-semibold">Student Name</th>
                <th className="py-3 px-3 font-semibold">Aadhaar</th>
                <th className="py-3 px-3 font-semibold">Mobile</th>
                <th className="py-3 px-3 font-semibold">College</th>
                <th className="py-3 px-3 font-semibold">Route</th>
                <th className="py-3 px-3 font-semibold">Date</th>
                <th className="py-3 px-3 font-semibold">Received By</th>
                <th className="py-3 px-3 font-semibold">Delivered To</th>
                <th className="py-3 px-3 font-semibold">Status</th>
                <th className="py-3 px-3 font-semibold">Delivered At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {applications.map((app, index) => (
                <tr key={app.id}>
                  <td className="py-2.5 px-3 font-mono font-semibold text-slate-600">
                    {app.serial_number != null
                      ? formatSerialNumber(app.serial_number)
                      : formatSerialNumber(applications.length - index)}
                  </td>
                  <td className="py-2.5 px-3 font-mono font-semibold text-navy-900">
                    {app.application_number}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-900">{app.student_name}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-600">
                    {maskAadhaar(app.aadhaar_last_four)}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-700">{app.phone_number}</td>
                  <td className="py-2.5 px-3 text-slate-600">{app.college_name}</td>
                  <td className="py-2.5 px-3 text-slate-600">{app.bus_route}</td>
                  <td className="py-2.5 px-3 text-slate-600">{formatDate(app.application_date)}</td>
                  <td className="py-2.5 px-3 text-slate-700">{app.received_by || '—'}</td>
                  <td className="py-2.5 px-3 text-slate-700">{app.delivered_to || '—'}</td>
                  <td className="py-2.5 px-3">
                    <StatusBadge status={app.status} />
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">
                    {app.delivered_at ? formatDateTime(app.delivered_at) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
