import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCheck } from 'lucide-react';
import { api } from '../services/api';
import { NotificationItem } from '../types';
import { LoadingState } from '../components/ui/Common';

export function AdminNotificationsPage() {
  const qc = useQueryClient();

  const { data: notifications = [], isLoading: nLoading } = useQuery({
    queryKey: ['admin-notifications'],
    queryFn: async () => {
      const res = await api.get<{ success: boolean; data: NotificationItem[] }>('/notifications');
      return res.data.data;
    },
  });

  const { data: logs = [], isLoading: lLoading } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: async () => {
      const res = await api.get<{
        success: boolean;
        data: Array<{
          id: string;
          userEmail?: string | null;
          userRole?: string | null;
          action: string;
          entityType?: string | null;
          ipAddress?: string | null;
          createdAt: string;
        }>;
      }>('/admin/audit-logs?limit=50');
      return res.data.data;
    },
  });

  const markRead = useMutation({
    mutationFn: () => api.patch('/notifications/read-all'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-notifications'] }),
  });

  if (nLoading || lLoading) return <LoadingState label="Loading notifications and audit logs..." />;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl text-charcoal">Notifications & Audit Logs</h1>
          <p className="mt-1 text-sm text-charcoal/60">
            Studio activity alerts and security audit trail.
          </p>
        </div>
        {notifications.length > 0 && (
          <button
            type="button"
            onClick={() => markRead.mutate()}
            className="btn-outline px-4 py-2 text-xs"
          >
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </button>
        )}
      </div>

      <div className="card-surface p-6">
        <h2 className="mb-4 font-serif text-xl text-charcoal">Recent Notifications</h2>
        {notifications.length === 0 ? (
          <p className="py-6 text-sm text-charcoal/55">No notifications yet.</p>
        ) : (
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-sm border p-3.5 text-sm ${
                  n.isRead
                    ? 'border-charcoal/10 bg-white'
                    : 'border-gold/40 bg-beige/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="font-medium text-charcoal">{n.title}</p>
                  <span className="text-[11px] text-charcoal/50">
                    {new Date(n.createdAt).toLocaleString('en-IN')}
                  </span>
                </div>
                <p className="mt-1 text-xs text-charcoal/70">{n.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card-surface overflow-x-auto p-6">
        <h2 className="mb-4 font-serif text-xl text-charcoal">Security Audit Log</h2>
        {logs.length === 0 ? (
          <p className="py-6 text-sm text-charcoal/55">No audit events recorded yet.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-charcoal/10 uppercase tracking-wider text-charcoal/55">
              <tr>
                <th className="pb-2.5 pr-4">Time</th>
                <th className="pb-2.5 pr-4">Action</th>
                <th className="pb-2.5 pr-4">User</th>
                <th className="pb-2.5 pr-4">Entity</th>
                <th className="pb-2.5">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="py-2.5 pr-4 text-charcoal/60">
                    {new Date(l.createdAt).toLocaleString('en-IN')}
                  </td>
                  <td className="py-2.5 pr-4 font-medium text-charcoal">{l.action}</td>
                  <td className="py-2.5 pr-4">{l.userEmail || '—'}</td>
                  <td className="py-2.5 pr-4">{l.entityType || '—'}</td>
                  <td className="py-2.5 text-charcoal/55">{l.ipAddress || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
