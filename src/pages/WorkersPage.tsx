import React, { useCallback, useEffect, useState } from 'react';
import { UserPlus, ShieldCheck, UserCheck, Loader2, RefreshCw } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../lib/utils';
import type { Profile, UserRole } from '../types/database';

export function WorkersPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [workers, setWorkers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Add Worker modal/form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('worker');
  const [creating, setCreating] = useState(false);

  const fetchWorkers = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      showToast(error.message, 'error');
    } else {
      setWorkers((data as Profile[]) || []);
    }
    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    fetchWorkers();
  }, [fetchWorkers]);

  const handleToggleActive = async (worker: Profile) => {
    if (worker.id === currentUser?.id) {
      showToast('You cannot deactivate your own admin account.', 'error');
      return;
    }
    setUpdatingId(worker.id);
    const { error } = await supabase
      .from('profiles')
      .update({ is_active: !worker.is_active })
      .eq('id', worker.id);

    if (error) {
      showToast(error.message, 'error');
    } else {
      setWorkers((prev) =>
        prev.map((w) => (w.id === worker.id ? { ...w, is_active: !w.is_active } : w))
      );
      showToast(
        `${worker.full_name} ${!worker.is_active ? 'activated' : 'deactivated'}.`,
        'success'
      );
    }
    setUpdatingId(null);
  };

  const handleRoleChange = async (worker: Profile, nextRole: UserRole) => {
    if (worker.id === currentUser?.id && nextRole !== 'admin') {
      showToast('You cannot remove your own admin role.', 'error');
      return;
    }
    setUpdatingId(worker.id);
    const { error } = await supabase
      .from('profiles')
      .update({ role: nextRole })
      .eq('id', worker.id);

    if (error) {
      showToast(error.message, 'error');
    } else {
      setWorkers((prev) =>
        prev.map((w) => (w.id === worker.id ? { ...w, role: nextRole } : w))
      );
      showToast(`${worker.full_name} role updated to ${nextRole}.`, 'success');
    }
    setUpdatingId(null);
  };

  const handleCreateWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const { data, error } = await supabase.functions.invoke('create-worker', {
        body: {
          email: email.trim(),
          password,
          full_name: fullName.trim(),
          role,
        },
      });

      if (error) {
        throw new Error(
          error.message ||
            'Edge Function create-worker not reachable. Deploy supabase/functions/create-worker or have the worker register on the login page.'
        );
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      showToast(`Staff account created for ${fullName.trim()}.`, 'success');
      setFullName('');
      setEmail('');
      setPassword('');
      setRole('worker');
      setShowAddForm(false);
      await fetchWorkers();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add worker', 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Worker &amp; Staff Management</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Manage computer centre workers, roles, and account access
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchWorkers()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            Add Worker
          </button>
        </div>
      </div>

      {showAddForm && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs">
          <h2 className="text-base font-semibold text-navy-900 mb-1">Register New Staff Member</h2>
          <p className="text-xs text-slate-500 mb-4">
            Uses the secure <code className="bg-slate-100 px-1 rounded">create-worker</code>{' '}
            Supabase Edge Function so no service-role key is exposed in the browser.
          </p>
          <form onSubmit={handleCreateWorker} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Priya Verma"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Work Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="priya@centre.org"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Temporary Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-navy-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy-800"
              >
                <option value="worker">Worker</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 disabled:opacity-60"
              >
                {creating && <Loader2 className="w-4 h-4 animate-spin" />}
                Create Account
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-7 h-7 animate-spin text-navy-800" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="py-3.5 px-5 font-semibold">Staff Member</th>
                  <th className="py-3.5 px-4 font-semibold">Email</th>
                  <th className="py-3.5 px-4 font-semibold">Role</th>
                  <th className="py-3.5 px-4 font-semibold">Account Status</th>
                  <th className="py-3.5 px-4 font-semibold">Joined</th>
                  <th className="py-3.5 px-5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {workers.map((worker) => (
                  <tr key={worker.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-medium text-slate-900">
                      {worker.full_name}
                      {worker.id === currentUser?.id && (
                        <span className="ml-2 text-[11px] px-2 py-0.5 rounded bg-navy-50 text-navy-800 font-semibold">
                          You
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{worker.email}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          worker.role === 'admin'
                            ? 'bg-navy-100 text-navy-900'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {worker.role === 'admin' ? (
                          <ShieldCheck className="w-3.5 h-3.5" />
                        ) : (
                          <UserCheck className="w-3.5 h-3.5" />
                        )}
                        {worker.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                          worker.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {worker.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{formatDate(worker.created_at)}</td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center justify-end gap-2">
                        <select
                          aria-label={`Role for ${worker.full_name}`}
                          value={worker.role}
                          disabled={updatingId === worker.id || worker.id === currentUser?.id}
                          onChange={(e) => handleRoleChange(worker, e.target.value as UserRole)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 disabled:opacity-50"
                        >
                          <option value="worker">worker</option>
                          <option value="admin">admin</option>
                        </select>
                        <button
                          type="button"
                          disabled={updatingId === worker.id || worker.id === currentUser?.id}
                          onClick={() => handleToggleActive(worker)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors disabled:opacity-50 ${
                            worker.is_active
                              ? 'border-red-200 text-red-700 hover:bg-red-50'
                              : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                          }`}
                        >
                          {worker.is_active ? 'Deactivate' : 'Activate'}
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
    </div>
  );
}
