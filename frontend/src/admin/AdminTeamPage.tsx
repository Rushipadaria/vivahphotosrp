import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, UserPlus } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { LoadingState, Modal, EmptyState } from '../components/ui/Common';

export function AdminTeamPage() {
  const qc = useQueryClient();
  const [memberModal, setMemberModal] = useState(false);
  const [assignModal, setAssignModal] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [memberForm, setMemberForm] = useState({
    fullName: '',
    role: 'photographer',
    phone: '',
    email: '',
    specialization: '',
  });
  const [assignForm, setAssignForm] = useState({
    eventId: '',
    teamMemberId: '',
    responsibility: '',
  });

  const { data: members = [], isLoading } = useQuery({
    queryKey: ['admin-team'],
    queryFn: async () => {
      const res = await api.get<{
        success: boolean;
        data: Array<{
          id: string;
          fullName: string;
          role: string;
          phone?: string | null;
          email?: string | null;
          specialization?: string | null;
          assignmentCount: number;
        }>;
      }>('/team');
      return res.data.data;
    },
  });

  const { data: assignments = [] } = useQuery({
    queryKey: ['admin-team-assignments'],
    queryFn: async () => {
      const res = await api.get<{
        success: boolean;
        data: Array<{
          id: string;
          memberName: string;
          memberRole: string;
          responsibility: string;
          eventTitle: string;
          assignedDate: string;
          eventLocation: string;
        }>;
      }>('/team/assignments');
      return res.data.data;
    },
  });

  const { data: calendarData } = useQuery({
    queryKey: ['admin-calendar-options'],
    queryFn: async () => {
      const res = await api.get<{
        success: boolean;
        data: { events: Array<{ id: string; title: string; eventDate: string }> };
      }>('/calendar');
      return res.data.data.events;
    },
  });

  const createMember = useMutation({
    mutationFn: () => api.post('/team', memberForm),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-team'] });
      setMemberModal(false);
      setMemberForm({ fullName: '', role: 'photographer', phone: '', email: '', specialization: '' });
      setError(null);
    },
    onError: (err) => setError(getApiErrorMessage(err)),
  });

  const assignMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post<{ warning?: string | null }>('/team/assignments', assignForm);
      return res.data;
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['admin-team-assignments'] });
      qc.invalidateQueries({ queryKey: ['admin-team'] });
      qc.invalidateQueries({ queryKey: ['admin-calendar'] });
      setWarning(res.warning || null);
      setAssignModal(false);
      setError(null);
    },
    onError: (err) => setError(getApiErrorMessage(err)),
  });

  const deleteMember = useMutation({
    mutationFn: (id: string) => api.delete(`/team/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-team'] }),
  });

  if (isLoading) return <LoadingState label="Loading team members..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-serif text-3xl text-charcoal">Team Management</h1>
          <p className="mt-1 text-sm text-charcoal/60">
            Manage photographers, videographers, drone operators, editors, and event assignments.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setAssignForm({
                eventId: calendarData?.[0]?.id || '',
                teamMemberId: members[0]?.id || '',
                responsibility: '',
              });
              setAssignModal(true);
            }}
            className="btn-outline text-xs uppercase tracking-wider"
          >
            <UserPlus className="h-4 w-4" />
            Assign to Event
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMemberModal(true);
            }}
            className="btn-primary text-xs uppercase tracking-wider"
          >
            <Plus className="h-4 w-4" />
            Add Member
          </button>
        </div>
      </div>

      {warning && (
        <div className="rounded-sm border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
          {warning}
        </div>
      )}

      {members.length === 0 ? (
        <EmptyState
          title="No team members added yet"
          description="Add your photographers, videographers, drone operators, editors, and support staff."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((m) => (
            <div key={m.id} className="card-surface flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-gold">
                      {m.role.replace('_', ' ')}
                    </p>
                    <h3 className="mt-1 font-serif text-xl text-charcoal">{m.fullName}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Remove ${m.fullName}?`)) deleteMember.mutate(m.id);
                    }}
                    className="text-charcoal/40 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                {m.phone && <p className="mt-2 text-sm text-charcoal/70">{m.phone}</p>}
                {m.specialization && (
                  <p className="mt-1 text-xs text-charcoal/55">{m.specialization}</p>
                )}
              </div>
              <p className="mt-4 border-t border-charcoal/10 pt-3 text-xs text-charcoal/60">
                {m.assignmentCount} event assignments
              </p>
            </div>
          ))}
        </div>
      )}

      {assignments.length > 0 && (
        <div className="card-surface overflow-x-auto p-6">
          <h2 className="mb-4 font-serif text-xl text-charcoal">Event Assignments</h2>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-charcoal/10 text-[11px] uppercase tracking-wider text-charcoal/55">
              <tr>
                <th className="pb-3 pr-4">Date</th>
                <th className="pb-3 pr-4">Member</th>
                <th className="pb-3 pr-4">Event</th>
                <th className="pb-3">Responsibility</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {assignments.map((a) => (
                <tr key={a.id}>
                  <td className="py-3 pr-4">{String(a.assignedDate).slice(0, 10)}</td>
                  <td className="py-3 pr-4 font-medium">
                    {a.memberName} ({a.memberRole.replace('_', ' ')})
                  </td>
                  <td className="py-3 pr-4">{a.eventTitle}</td>
                  <td className="py-3 text-charcoal/75">{a.responsibility}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={memberModal} onClose={() => setMemberModal(false)} title="Add Team Member">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMember.mutate();
          }}
          className="space-y-4"
        >
          {error && (
            <div className="rounded-sm border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {error}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-field">Full Name *</label>
              <input
                required
                value={memberForm.fullName}
                onChange={(e) => setMemberForm({ ...memberForm, fullName: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Role</label>
              <select
                value={memberForm.role}
                onChange={(e) => setMemberForm({ ...memberForm, role: e.target.value })}
                className="input-field"
              >
                <option value="photographer">Photographer</option>
                <option value="videographer">Videographer</option>
                <option value="drone_operator">Drone Operator</option>
                <option value="editor">Editor</option>
                <option value="support_staff">Support Staff</option>
              </select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-field">Phone</label>
              <input
                value={memberForm.phone}
                onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Email</label>
              <input
                type="email"
                value={memberForm.email}
                onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="label-field">Specialization</label>
            <input
              value={memberForm.specialization}
              onChange={(e) => setMemberForm({ ...memberForm, specialization: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setMemberModal(false)} className="btn-outline py-2">
              Cancel
            </button>
            <button type="submit" className="btn-primary py-2">
              Add Member
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={assignModal} onClose={() => setAssignModal(false)} title="Assign Team Member">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            assignMutation.mutate();
          }}
          className="space-y-4"
        >
          {error && (
            <div className="rounded-sm border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {error}
            </div>
          )}
          <div>
            <label className="label-field">Event *</label>
            <select
              required
              value={assignForm.eventId}
              onChange={(e) => setAssignForm({ ...assignForm, eventId: e.target.value })}
              className="input-field"
            >
              <option value="">Select event</option>
              {(calendarData || []).map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {String(ev.eventDate).slice(0, 10)} — {ev.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-field">Team Member *</label>
            <select
              required
              value={assignForm.teamMemberId}
              onChange={(e) => setAssignForm({ ...assignForm, teamMemberId: e.target.value })}
              className="input-field"
            >
              <option value="">Select member</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} ({m.role.replace('_', ' ')})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-field">Responsibility *</label>
            <input
              required
              value={assignForm.responsibility}
              onChange={(e) => setAssignForm({ ...assignForm, responsibility: e.target.value })}
              placeholder="e.g. Lead Candid Photographer"
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setAssignModal(false)} className="btn-outline py-2">
              Cancel
            </button>
            <button type="submit" className="btn-primary py-2">
              Assign
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
