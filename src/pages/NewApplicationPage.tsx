import React, { useState } from 'react';
import {
  CheckCircle2,
  RotateCcw,
  Send,
  ShieldCheck,
  RefreshCw,
  Loader2,
  Printer,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import { formatSerialNumber, generateApplicationNumber, getTodayISO } from '../lib/utils';
import { printApplicationReceipt } from '../lib/printApplication';
import type { Application } from '../types/database';

interface FormErrors {
  studentName?: string;
  aadhaar?: string;
  phone?: string;
  college?: string;
  busRoute?: string;
  applicationDate?: string;
}

export function NewApplicationPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [applicationNumber, setApplicationNumber] = useState(generateApplicationNumber);
  const [studentName, setStudentName] = useState('');
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [busRoute, setBusRoute] = useState('');
  const [applicationDate, setApplicationDate] = useState(getTodayISO);
  const [receivedBy, setReceivedBy] = useState(profile?.full_name ?? '');
  const [remarks, setRemarks] = useState('');

  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lastCreatedApp, setLastCreatedApp] = useState<Application | null>(null);

  const validate = (): boolean => {
    const next: FormErrors = {};
    const cleanAadhaar = aadhaarNumber.replace(/\D/g, '');
    const cleanPhone = phoneNumber.replace(/\D/g, '');

    if (studentName.trim().length < 2) {
      next.studentName = 'Enter the student’s full name (at least 2 characters).';
    }
    if (cleanAadhaar.length !== 12) {
      next.aadhaar = 'Enter a valid 12-digit Aadhaar number (only last 4 digits will be stored).';
    }
    if (cleanPhone.length !== 10) {
      next.phone = 'Enter a valid 10-digit mobile number.';
    }
    if (collegeName.trim().length < 2) {
      next.college = 'Enter the college or school name.';
    }
    if (busRoute.trim().length < 2) {
      next.busRoute = 'Enter the bus route.';
    }
    if (!applicationDate) {
      next.applicationDate = 'Select an application date.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const clearForm = () => {
    setStudentName('');
    setAadhaarNumber('');
    setPhoneNumber('');
    setCollegeName('');
    setBusRoute('');
    setApplicationDate(getTodayISO());
    setReceivedBy(profile?.full_name ?? '');
    setRemarks('');
    setErrors({});
    setApplicationNumber(generateApplicationNumber());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setSubmitting(true);
    setLastCreatedApp(null);

    try {
      const activeUserId =
        user?.id ?? (await supabase.auth.getUser()).data.user?.id ?? null;

      if (!activeUserId) {
        const msg = 'Your session has expired. Please sign in again.';
        setSubmitError(msg);
        showToast(msg, 'error');
        return;
      }

      const cleanAadhaar = aadhaarNumber.replace(/\D/g, '');
      const aadhaarLastFour = cleanAadhaar.slice(-4);
      const cleanPhone = phoneNumber.replace(/\D/g, '');

      const { data, error } = await supabase
        .from('applications')
        .insert({
          application_number: applicationNumber,
          student_name: studentName.trim(),
          aadhaar_last_four: aadhaarLastFour,
          phone_number: cleanPhone,
          college_name: collegeName.trim(),
          bus_route: busRoute.trim(),
          application_date: applicationDate,
          received_by: receivedBy.trim() || null,
          remarks: remarks.trim() || null,
          status: 'PENDING',
          created_by: activeUserId,
        })
        .select('*')
        .single();

      if (error) {
        const detailParts = [error.message, error.details, error.hint].filter(Boolean);
        const fullMessage = error.code
          ? `[${error.code}] ${detailParts.join(' — ')}`
          : detailParts.join(' — ');
        setSubmitError(fullMessage);
        showToast(fullMessage, 'error');
        return;
      }

      const createdApp = data as Application;
      setLastCreatedApp(createdApp);
      showToast(`Application ${createdApp.application_number} registered successfully!`, 'success');
      clearForm();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err !== null && 'message' in err
            ? String((err as { message: unknown }).message)
            : 'Unexpected error while registering application';
      setSubmitError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">New Student Bus Pass Application</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Register a student application at the computer centre counter
        </p>
      </div>

      {submitError && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-800"
        >
          <p className="font-semibold">Application Submission Error</p>
          <p className="mt-0.5 text-xs">{submitError}</p>
        </div>
      )}

      {lastCreatedApp && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-3 text-emerald-900">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div className="text-sm">
              <span className="font-semibold">Application Submitted!</span>{' '}
              {lastCreatedApp.serial_number != null && (
                <>
                  Serial No:{' '}
                  <span className="font-mono font-bold bg-emerald-100 px-2 py-0.5 rounded mr-1.5">
                    {formatSerialNumber(lastCreatedApp.serial_number)}
                  </span>
                </>
              )}
              Application ID:{' '}
              <span className="font-mono font-bold bg-emerald-100 px-2 py-0.5 rounded">
                {lastCreatedApp.application_number}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => printApplicationReceipt(lastCreatedApp)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Receipt
          </button>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Auto-Generated Application ID
            </p>
            <p className="text-lg font-mono font-bold text-navy-900">{applicationNumber}</p>
          </div>
          <button
            type="button"
            onClick={() => setApplicationNumber(generateApplicationNumber())}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-navy-800 bg-white border border-slate-300 hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Regenerate ID
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* 1. Student Full Name */}
            <div className="sm:col-span-2">
              <label htmlFor="studentName" className="block text-sm font-medium text-slate-700 mb-1">
                Student Full Name <span className="text-red-500">*</span>
              </label>
              <input
                id="studentName"
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="e.g. Ananya Sharma"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-800 focus:border-transparent"
              />
              {errors.studentName && (
                <p className="mt-1 text-xs text-red-600">{errors.studentName}</p>
              )}
            </div>

            {/* 2. Aadhaar Number */}
            <div>
              <label htmlFor="aadhaar" className="block text-sm font-medium text-slate-700 mb-1">
                Aadhaar Number (12 digits) <span className="text-red-500">*</span>
              </label>
              <input
                id="aadhaar"
                type="text"
                inputMode="numeric"
                maxLength={14}
                value={aadhaarNumber}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '').slice(0, 12);
                  setAadhaarNumber(digits);
                }}
                placeholder="123456789012"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-navy-800 focus:border-transparent"
              />
              {errors.aadhaar ? (
                <p className="mt-1 text-xs text-red-600">{errors.aadhaar}</p>
              ) : (
                <p className="mt-1 text-[11px] text-slate-500 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  Privacy protected: only the last 4 digits are stored.
                </p>
              )}
            </div>

            {/* 3. Mobile Number */}
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-slate-700 mb-1">
                Mobile Number <span className="text-red-500">*</span>
              </label>
              <input
                id="phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={phoneNumber}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                  setPhoneNumber(digits);
                }}
                placeholder="9876543210"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-navy-800 focus:border-transparent"
              />
              {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
            </div>

            {/* 4. College / School Name */}
            <div className="sm:col-span-2">
              <label htmlFor="college" className="block text-sm font-medium text-slate-700 mb-1">
                College / School Name <span className="text-red-500">*</span>
              </label>
              <input
                id="college"
                type="text"
                value={collegeName}
                onChange={(e) => setCollegeName(e.target.value)}
                placeholder="e.g. Government Polytechnic College"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-800 focus:border-transparent"
              />
              {errors.college && <p className="mt-1 text-xs text-red-600">{errors.college}</p>}
            </div>

            {/* 5. Bus Route */}
            <div>
              <label htmlFor="busRoute" className="block text-sm font-medium text-slate-700 mb-1">
                Bus Route <span className="text-red-500">*</span>
              </label>
              <input
                id="busRoute"
                type="text"
                value={busRoute}
                onChange={(e) => setBusRoute(e.target.value)}
                placeholder="e.g. Route 14 - City Stand to Campus"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-800 focus:border-transparent"
              />
              {errors.busRoute && <p className="mt-1 text-xs text-red-600">{errors.busRoute}</p>}
            </div>

            {/* 6. Application Date */}
            <div>
              <label htmlFor="appDate" className="block text-sm font-medium text-slate-700 mb-1">
                Application Date <span className="text-red-500">*</span>
              </label>
              <input
                id="appDate"
                type="date"
                value={applicationDate}
                onChange={(e) => setApplicationDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-800 focus:border-transparent"
              />
              {errors.applicationDate && (
                <p className="mt-1 text-xs text-red-600">{errors.applicationDate}</p>
              )}
            </div>

            {/* 7. Received By */}
            <div className="sm:col-span-2">
              <label htmlFor="receivedBy" className="block text-sm font-medium text-slate-700 mb-1">
                Received By (Name)
              </label>
              <input
                id="receivedBy"
                type="text"
                value={receivedBy}
                onChange={(e) => setReceivedBy(e.target.value)}
                placeholder="Name of staff / person receiving the application"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-800 focus:border-transparent"
              />
            </div>

            {/* 8. Additional Remarks */}
            <div className="sm:col-span-2">
              <label htmlFor="remarks" className="block text-sm font-medium text-slate-700 mb-1">
                Additional Remarks
              </label>
              <textarea
                id="remarks"
                rows={3}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Optional notes (e.g., renewal pass, bonafide certificate verified)"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-800 focus:border-transparent"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <button
              type="button"
              onClick={clearForm}
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Clear Form
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 disabled:opacity-60 transition-colors shadow-xs"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              Submit Application
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
