import type { Application, ApplicationStatus } from '../types/database';

export function generateApplicationNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `BP-${y}${m}${d}-${rand}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function maskAadhaar(lastFour: string): string {
  return `XXXX-XXXX-${lastFour}`;
}

export function formatSerialNumber(serial: number | null | undefined): string {
  if (serial == null || Number.isNaN(serial)) return '—';
  return `#${String(serial).padStart(3, '0')}`;
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const STATUS_META: Record<
  ApplicationStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  PENDING: {
    label: 'Pending',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  'IN PROGRESS': {
    label: 'In Progress',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
    dotClass: 'bg-blue-500',
  },
  COMPLETED: {
    label: 'Completed',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    dotClass: 'bg-indigo-500',
  },
  DELIVERED: {
    label: 'Delivered',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
};

export function exportApplicationsToCSV(rows: Application[], filenamePrefix = 'bus-pass-report') {
  const headers = [
    'Serial No.',
    'Application ID',
    'Student Name',
    'Aadhaar (Masked)',
    'Mobile Number',
    'College / School',
    'Bus Route',
    'Application Date',
    'Status',
    'Received By',
    'Delivered To',
    'Remarks',
    'Delivered At',
    'Created At',
  ];

  const escapeCell = (val: string | null | undefined) => {
    const str = (val ?? '').toString().replace(/"/g, '""');
    return `"${str}"`;
  };

  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((app) =>
      [
        app.serial_number != null ? String(app.serial_number) : '',
        app.application_number,
        app.student_name,
        maskAadhaar(app.aadhaar_last_four),
        app.phone_number,
        app.college_name,
        app.bus_route,
        app.application_date,
        app.status,
        app.received_by ?? '',
        app.delivered_to ?? '',
        app.remarks ?? '',
        app.delivered_at ? formatDateTime(app.delivered_at) : '',
        formatDateTime(app.created_at),
      ]
        .map(escapeCell)
        .join(',')
    ),
  ];

  const blob = new Blob([csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filenamePrefix}-${getTodayISO()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
