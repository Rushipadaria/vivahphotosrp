import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Save, Plus, Trash2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { TestimonialItem } from '../types';
import { LoadingState, Modal, StatusBadge } from '../components/ui/Common';

export function AdminCmsPage() {
  const qc = useQueryClient();
  const [heroHeading, setHeroHeading] = useState('Vivah Photos Bharuch');
  const [heroTagline, setHeroTagline] = useState('Capturing Your Beautiful Moments');
  const [heroDescription, setHeroDescription] = useState(
    'Fine Arts graduate & professional photographer since 1989. Crafting timeless wedding stories, live productions, and industrial visuals across India, Canada, and the United Kingdom.'
  );
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const [testModal, setTestModal] = useState(false);
  const [tForm, setTForm] = useState({
    clientName: '',
    eventType: '',
    location: '',
    quote: '',
    isPublished: true,
  });

  const { data: testimonials = [], isLoading } = useQuery({
    queryKey: ['admin-testimonials'],
    queryFn: async () => {
      const res = await api.get<{ success: boolean; data: TestimonialItem[] }>(
        '/cms/testimonials/all'
      );
      return res.data.data;
    },
  });

  const saveHero = useMutation({
    mutationFn: () =>
      api.put('/cms/sections/hero', {
        title: 'Homepage Hero',
        content: {
          heading: heroHeading,
          tagline: heroTagline,
          description: heroDescription,
        },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cms-public'] });
      setSavedMsg('Homepage hero content saved to database.');
    },
    onError: (err) => setSavedMsg(getApiErrorMessage(err)),
  });

  const addTestimonial = useMutation({
    mutationFn: () => api.post('/cms/testimonials', tForm),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-testimonials'] });
      setTestModal(false);
      setTForm({ clientName: '', eventType: '', location: '', quote: '', isPublished: true });
    },
  });

  const deleteTestimonial = useMutation({
    mutationFn: (id: string) => api.delete(`/cms/testimonials/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-testimonials'] }),
  });

  if (isLoading) return <LoadingState label="Loading CMS content..." />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl text-charcoal">Website CMS</h1>
        <p className="mt-1 text-sm text-charcoal/60">
          Update homepage copy and client testimonials stored in PostgreSQL.
        </p>
      </div>

      <div className="card-surface p-6">
        <h2 className="font-serif text-xl text-charcoal">Homepage Hero Section</h2>
        {savedMsg && (
          <div className="mt-4 rounded-sm border border-gold/30 bg-beige/60 p-3 text-xs text-charcoal">
            {savedMsg}
          </div>
        )}
        <div className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-field">Heading</label>
              <input
                value={heroHeading}
                onChange={(e) => setHeroHeading(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Tagline</label>
              <input
                value={heroTagline}
                onChange={(e) => setHeroTagline(e.target.value)}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="label-field">Introduction Copy</label>
            <textarea
              rows={3}
              value={heroDescription}
              onChange={(e) => setHeroDescription(e.target.value)}
              className="input-field"
            />
          </div>
          <button
            type="button"
            onClick={() => saveHero.mutate()}
            disabled={saveHero.isPending}
            className="btn-primary text-xs"
          >
            <Save className="h-4 w-4" />
            Save Hero Section
          </button>
        </div>
      </div>

      <div className="card-surface p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-xl text-charcoal">Client Testimonials</h2>
          <button
            type="button"
            onClick={() => setTestModal(true)}
            className="btn-outline px-4 py-2 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Testimonial
          </button>
        </div>
        {testimonials.length === 0 ? (
          <p className="py-8 text-center text-sm text-charcoal/55">
            No real client testimonials added yet.
          </p>
        ) : (
          <div className="space-y-3">
            {testimonials.map((t) => (
              <div
                key={t.id}
                className="flex items-start justify-between gap-4 rounded-sm border border-charcoal/10 bg-ivory/60 p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-charcoal">{t.clientName}</p>
                    <StatusBadge status={t.isPublished ? 'published' : 'pending'} />
                  </div>
                  <p className="mt-1 text-sm italic text-charcoal/75">“{t.quote}”</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteTestimonial.mutate(t.id)}
                  className="text-charcoal/40 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={testModal} onClose={() => setTestModal(false)} title="Add Client Testimonial">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addTestimonial.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="label-field">Client Name *</label>
            <input
              required
              value={tForm.clientName}
              onChange={(e) => setTForm({ ...tForm, clientName: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-field">Event Type</label>
              <input
                value={tForm.eventType}
                onChange={(e) => setTForm({ ...tForm, eventType: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Location</label>
              <input
                value={tForm.location}
                onChange={(e) => setTForm({ ...tForm, location: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="label-field">Quote *</label>
            <textarea
              required
              rows={3}
              value={tForm.quote}
              onChange={(e) => setTForm({ ...tForm, quote: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setTestModal(false)} className="btn-outline py-2">
              Cancel
            </button>
            <button type="submit" className="btn-primary py-2">
              Save
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
