import { useCallback, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Application, ApplicationStatus } from '../types/database';

export function useApplications() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchApplications = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setError(null);
    const { data, error: fetchErr } = await supabase
      .from('applications')
      .select('*')
      .order('created_at', { ascending: false });

    if (fetchErr) {
      setError(fetchErr.message);
    } else {
      setApplications((data as Application[]) || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchApplications();

    if (!isSupabaseConfigured) return;

    const handleFocus = () => {
      fetchApplications();
    };
    window.addEventListener('focus', handleFocus);

    const channel = supabase
      .channel('applications-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'applications' },
        () => {
          fetchApplications();
        }
      )
      .subscribe();

    return () => {
      window.removeEventListener('focus', handleFocus);
      supabase.removeChannel(channel);
    };
  }, [fetchApplications]);

  const updateApplicationStatus = useCallback(
    async (
      id: string,
      newStatus: ApplicationStatus,
      extra?: { delivered_to?: string | null; received_by?: string | null }
    ) => {
      const payload: Partial<Application> = { status: newStatus, ...extra };
      if (newStatus === 'DELIVERED') {
        payload.delivered_at = new Date().toISOString();
      }

      const { data, error: updateErr } = await supabase
        .from('applications')
        .update(payload)
        .eq('id', id)
        .select('*')
        .single();

      if (updateErr) {
        throw new Error(updateErr.message);
      }

      const updated = data as Application;
      setApplications((prev) => prev.map((app) => (app.id === id ? updated : app)));
      return updated;
    },
    []
  );

  const replaceApplicationInState = useCallback((updated: Application) => {
    setApplications((prev) => prev.map((app) => (app.id === updated.id ? updated : app)));
  }, []);

  return {
    applications,
    loading,
    error,
    refetch: fetchApplications,
    updateApplicationStatus,
    replaceApplicationInState,
  };
}
