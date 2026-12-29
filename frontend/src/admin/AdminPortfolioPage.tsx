import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Upload, Trash2, CheckCircle2, Star } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { PORTFOLIO_CATEGORIES } from '../config/business';
import { PortfolioItem } from '../types';
import { LoadingState, Modal, EmptyState, ProtectedImage, StatusBadge } from '../components/ui/Common';

export function AdminPortfolioPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>('Wedding');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isApproved, setIsApproved] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['admin-portfolio'],
    queryFn: async () => {
      const res = await api.get<{ success: boolean; data: PortfolioItem[] }>('/portfolio/all');
      return res.data.data;
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('Please choose an image file');
      const fd = new FormData();
      fd.append('image', file);
      fd.append('title', title);
      fd.append('category', category);
      fd.append('location', location);
      fd.append('description', description);
      fd.append('isFeatured', String(isFeatured));
      fd.append('isApproved', String(isApproved));
      return api.post('/portfolio', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-portfolio'] });
      setOpen(false);
      setFile(null);
      setTitle('');
      setLocation('');
      setDescription('');
      setError(null);
    },
    onError: (err) => setError(getApiErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      api.patch(`/portfolio/${id}`, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-portfolio'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/portfolio/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-portfolio'] }),
  });

  if (isLoading) return <LoadingState label="Loading portfolio..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-serif text-3xl text-charcoal">Portfolio Management</h1>
          <p className="mt-1 text-sm text-charcoal/60">
            Upload, approve, feature, and organize public portfolio photography.
          </p>
        </div>
        <button type="button" onClick={() => setOpen(true)} className="btn-primary text-xs uppercase tracking-wider">
          <Upload className="h-4 w-4" />
          Upload Portfolio Photo
        </button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No portfolio images uploaded yet"
          description="Only approved images are displayed on the public website."
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div key={item.id} className="card-surface overflow-hidden">
              <ProtectedImage
                src={item.thumbnailUrl}
                alt={item.title}
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider text-gold">
                    {item.category}
                  </span>
                  <StatusBadge status={item.isApproved ? 'published' : 'pending'} />
                </div>
                <h3 className="mt-1 font-serif text-lg text-charcoal">{item.title}</h3>
                {item.location && <p className="text-xs text-charcoal/55">{item.location}</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateMutation.mutate({
                        id: item.id,
                        payload: { isApproved: !item.isApproved },
                      })
                    }
                    className="btn-outline flex-1 px-2 py-1.5 text-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {item.isApproved ? 'Unapprove' : 'Approve'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateMutation.mutate({
                        id: item.id,
                        payload: { isFeatured: !item.isFeatured },
                      })
                    }
                    className={`rounded-sm border px-2.5 py-1.5 text-xs ${
                      item.isFeatured
                        ? 'border-gold bg-gold/15 text-gold-dark'
                        : 'border-charcoal/15 text-charcoal/60'
                    }`}
                    title="Toggle Featured"
                  >
                    <Star className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Delete "${item.title}"?`)) deleteMutation.mutate(item.id);
                    }}
                    className="rounded-sm border border-charcoal/15 px-2.5 py-1.5 text-charcoal/60 hover:border-red-400 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Upload Portfolio Image">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            uploadMutation.mutate();
          }}
          className="space-y-4"
        >
          {error && (
            <div className="rounded-sm border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {error}
            </div>
          )}
          <div>
            <label className="label-field">Image File (JPG, PNG, WebP) *</label>
            <input
              type="file"
              required
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="input-field"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-field">Title *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-field"
              >
                {PORTFOLIO_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="label-field">Location</label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Bharuch, Gujarat"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-field">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-field"
            />
          </div>
          <div className="flex gap-5 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isApproved}
                onChange={(e) => setIsApproved(e.target.checked)}
              />
              Approve for public display
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              Feature on homepage
            </label>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-outline py-2">
              Cancel
            </button>
            <button type="submit" disabled={uploadMutation.isPending} className="btn-primary py-2">
              {uploadMutation.isPending ? 'Uploading...' : 'Upload'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
