import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MessageCircle } from 'lucide-react';
import { api } from '../services/api';
import { LoadingState, EmptyState, StatusBadge } from '../components/ui/Common';

export function AdminMessagesPage() {
  const qc = useQueryClient();

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['admin-contact-messages'],
    queryFn: async () => {
      const res = await api.get<{
        success: boolean;
        data: Array<{
          id: string;
          fullName: string;
          phone: string;
          email: string;
          eventType: string;
          eventDate?: string | null;
          eventLocation: string;
          message?: string | null;
          status: string;
          whatsappUrl?: string | null;
          createdAt: string;
        }>;
      }>('/contact');
      return res.data.data;
    },
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/contact/${id}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-contact-messages'] }),
  });

  if (isLoading) return <LoadingState label="Loading inquiries..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl text-charcoal">Contact Inquiries</h1>
        <p className="mt-1 text-sm text-charcoal/60">
          Website inquiries submitted through the contact & WhatsApp form.
        </p>
      </div>

      {messages.length === 0 ? (
        <EmptyState title="No inquiries yet" description="Inquiries submitted from the Contact page appear here." />
      ) : (
        <div className="space-y-4">
          {messages.map((m) => (
            <div key={m.id} className="card-surface p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="font-serif text-xl text-charcoal">{m.fullName}</h3>
                    <StatusBadge status={m.status} />
                  </div>
                  <p className="mt-1 text-xs text-charcoal/60">
                    {m.phone} · {m.email}
                  </p>
                  <p className="mt-2 text-sm text-charcoal">
                    <strong>{m.eventType}</strong>
                    {m.eventDate ? ` on ${String(m.eventDate).slice(0, 10)}` : ''} — {m.eventLocation}
                  </p>
                  {m.message && (
                    <p className="mt-2 text-sm text-charcoal/75">{m.message}</p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={m.status}
                    onChange={(e) => updateStatus.mutate({ id: m.id, status: e.target.value })}
                    className="input-field py-1.5 text-xs"
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="converted">Converted</option>
                    <option value="archived">Archived</option>
                  </select>
                  {m.whatsappUrl && (
                    <a
                      href={m.whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-gold px-3 py-1.5 text-xs"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
