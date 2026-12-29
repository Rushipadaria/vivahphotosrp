import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Youtube } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { YouTubeVideoItem } from '../types';
import { LoadingState, Modal, EmptyState, StatusBadge } from '../components/ui/Common';

export function AdminVideosPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    youtubeUrl: '',
    title: '',
    description: '',
    category: 'Wedding Films',
    isFeatured: false,
    isPublished: true,
  });

  const { data: videos = [], isLoading } = useQuery({
    queryKey: ['admin-youtube'],
    queryFn: async () => {
      const res = await api.get<{ success: boolean; data: YouTubeVideoItem[] }>('/youtube/all');
      return res.data.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: () => api.post('/youtube', form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-youtube'] });
      setOpen(false);
      setForm({
        youtubeUrl: '',
        title: '',
        description: '',
        category: 'Wedding Films',
        isFeatured: false,
        isPublished: true,
      });
      setError(null);
    },
    onError: (err) => setError(getApiErrorMessage(err)),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      api.patch(`/youtube/${id}`, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-youtube'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/youtube/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-youtube'] }),
  });

  if (isLoading) return <LoadingState label="Loading YouTube videos..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-serif text-3xl text-charcoal">YouTube Video Gallery</h1>
          <p className="mt-1 text-sm text-charcoal/60">
            Paste any YouTube URL — video IDs are automatically extracted for embedded playback.
          </p>
        </div>
        <button type="button" onClick={() => setOpen(true)} className="btn-primary text-xs uppercase tracking-wider">
          <Plus className="h-4 w-4" />
          Add Video
        </button>
      </div>

      {videos.length === 0 ? (
        <EmptyState
          icon={<Youtube className="h-10 w-10" />}
          title="No videos added yet"
          description="Add your official YouTube videos to showcase them in the public video gallery."
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {videos.map((v) => (
            <div key={v.id} className="card-surface overflow-hidden">
              <div className="aspect-video bg-dark-charcoal">
                <iframe
                  className="h-full w-full"
                  src={`https://www.youtube.com/embed/${v.videoId}`}
                  title={v.title}
                  allowFullScreen
                />
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider text-gold">
                    {v.category || 'Film'}
                  </span>
                  <StatusBadge status={v.isPublished ? 'published' : 'pending'} />
                </div>
                <h3 className="mt-1 font-serif text-xl text-charcoal">{v.title}</h3>
                {v.description && (
                  <p className="mt-1 text-xs text-charcoal/65">{v.description}</p>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      toggleMutation.mutate({
                        id: v.id,
                        payload: { isPublished: !v.isPublished },
                      })
                    }
                    className="btn-outline px-3 py-1.5 text-xs"
                  >
                    {v.isPublished ? 'Unpublish' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      toggleMutation.mutate({
                        id: v.id,
                        payload: { isFeatured: !v.isFeatured },
                      })
                    }
                    className="btn-outline px-3 py-1.5 text-xs"
                  >
                    {v.isFeatured ? 'Unfeature' : 'Feature'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Delete "${v.title}"?`)) deleteMutation.mutate(v.id);
                    }}
                    className="ml-auto rounded-sm border border-charcoal/15 px-3 py-1.5 text-charcoal/60 hover:border-red-400 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Add YouTube Video">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          {error && (
            <div className="rounded-sm border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {error}
            </div>
          )}
          <div>
            <label className="label-field">YouTube URL *</label>
            <input
              required
              value={form.youtubeUrl}
              onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
              placeholder="https://www.youtube.com/watch?v=..."
              className="input-field"
            />
          </div>
          <div>
            <label className="label-field">Title *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-field">Category</label>
            <input
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-field">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="flex gap-5 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
              />
              Publish immediately
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
              />
              Feature on homepage
            </label>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-outline py-2">
              Cancel
            </button>
            <button type="submit" disabled={createMutation.isPending} className="btn-primary py-2">
              Add Video
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
