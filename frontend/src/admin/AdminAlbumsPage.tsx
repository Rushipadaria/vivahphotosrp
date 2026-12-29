import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Upload, Download, RotateCcw, Trash2, Check, X } from 'lucide-react';
import { api, downloadProtectedFile, getApiErrorMessage } from '../services/api';
import { AlbumSummary, MediaFileItem } from '../types';
import {
  LoadingState,
  Modal,
  EmptyState,
  StatusBadge,
  ProtectedImage,
} from '../components/ui/Common';

export function AdminAlbumsPage() {
  const qc = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [activeAlbumId, setActiveAlbumId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    clientId: '',
    title: '',
    description: '',
    allowDownloads: true,
    allowSelection: true,
    isPublished: true,
  });

  const { data: albums = [], isLoading } = useQuery({
    queryKey: ['admin-albums'],
    queryFn: async () => {
      const res = await api.get<{ success: boolean; data: AlbumSummary[] }>('/albums');
      return res.data.data;
    },
  });

  const { data: clients = [] } = useQuery({
    queryKey: ['admin-clients-options'],
    queryFn: async () => {
      const res = await api.get<{
        success: boolean;
        data: Array<{ id: string; fullName: string }>;
      }>('/clients');
      return res.data.data;
    },
  });

  const { data: albumDetail, isLoading: detailLoading } = useQuery({
    queryKey: ['admin-album-detail', activeAlbumId],
    enabled: Boolean(activeAlbumId),
    queryFn: async () => {
      const res = await api.get<{
        success: boolean;
        data: {
          album: AlbumSummary;
          media: MediaFileItem[];
          counts: { totalPhotos: number; totalVideos: number; selected: number; rejected: number; pending: number };
        };
      }>(`/albums/${activeAlbumId}`);
      return res.data.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: () => api.post('/albums', form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-albums'] });
      setCreateOpen(false);
      setError(null);
    },
    onError: (err) => setError(getApiErrorMessage(err)),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      api.patch(`/albums/${id}`, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-albums'] });
      qc.invalidateQueries({ queryKey: ['admin-album-detail', activeAlbumId] });
    },
  });

  const reopenMutation = useMutation({
    mutationFn: (id: string) => api.post(`/albums/${id}/reopen-selection`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-albums'] });
      qc.invalidateQueries({ queryKey: ['admin-album-detail', activeAlbumId] });
    },
  });

  const deleteAlbumMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/albums/${id}`),
    onSuccess: () => {
      setActiveAlbumId(null);
      qc.invalidateQueries({ queryKey: ['admin-albums'] });
    },
  });

  const deleteMediaMutation = useMutation({
    mutationFn: (mediaId: string) => api.delete(`/media/${mediaId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-album-detail', activeAlbumId] });
      qc.invalidateQueries({ queryKey: ['admin-albums'] });
    },
  });

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length || !activeAlbumId) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append('files', f));
      await api.post(`/media/albums/${activeAlbumId}/upload`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      qc.invalidateQueries({ queryKey: ['admin-album-detail', activeAlbumId] });
      qc.invalidateQueries({ queryKey: ['admin-albums'] });
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  if (isLoading) return <LoadingState label="Loading albums..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-serif text-3xl text-charcoal">Albums & Media Management</h1>
          <p className="mt-1 text-sm text-charcoal/60">
            Create private client galleries, upload photos & videos, manage selections, and export ZIPs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setForm({
              clientId: clients[0]?.id || '',
              title: '',
              description: '',
              allowDownloads: true,
              allowSelection: true,
              isPublished: true,
            });
            setCreateOpen(true);
          }}
          className="btn-primary text-xs uppercase tracking-wider"
        >
          <Plus className="h-4 w-4" />
          New Album
        </button>
      </div>

      {albums.length === 0 ? (
        <EmptyState
          title="No client albums yet"
          description="Create a private album linked to a client to start uploading photographs and videos."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {albums.map((a) => (
            <div key={a.id} className="card-surface flex flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge status={a.isPublished ? 'published' : 'pending'} />
                  <StatusBadge status={a.selectionStatus} />
                </div>
                <h3 className="mt-3 font-serif text-xl text-charcoal">{a.title}</h3>
                <p className="text-xs text-gold">{a.clientName}</p>
                {a.description && (
                  <p className="mt-2 line-clamp-2 text-xs text-charcoal/65">{a.description}</p>
                )}
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-sm bg-ivory p-3 text-center text-xs">
                  <div>
                    <p className="font-medium text-charcoal">{a.photoCount}</p>
                    <p className="text-charcoal/50">Photos</p>
                  </div>
                  <div>
                    <p className="font-medium text-emerald-700">{a.selectedCount}</p>
                    <p className="text-charcoal/50">Selected</p>
                  </div>
                  <div>
                    <p className="font-medium text-charcoal">{a.videoCount}</p>
                    <p className="text-charcoal/50">Videos</p>
                  </div>
                </div>
              </div>
              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setActiveAlbumId(a.id);
                  }}
                  className="btn-primary flex-1 py-2 text-xs"
                >
                  Open Gallery
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`Delete album "${a.title}" and all its media?`)) {
                      deleteAlbumMutation.mutate(a.id);
                    }
                  }}
                  className="rounded-sm border border-charcoal/15 px-3 text-charcoal/60 hover:border-red-400 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Album Detail Modal */}
      <Modal
        open={Boolean(activeAlbumId)}
        onClose={() => setActiveAlbumId(null)}
        title={albumDetail?.album.title || 'Album Gallery'}
        maxWidth="max-w-5xl"
      >
        {detailLoading || !albumDetail ? (
          <LoadingState label="Loading album media..." />
        ) : (
          <div className="space-y-5">
            {error && (
              <div className="rounded-sm border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-charcoal/10 bg-white p-4">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span>
                  Photos: <strong>{albumDetail.counts.totalPhotos}</strong>
                </span>
                <span className="text-emerald-700">
                  Selected: <strong>{albumDetail.counts.selected}</strong>
                </span>
                <span className="text-red-700">
                  Rejected: <strong>{albumDetail.counts.rejected}</strong>
                </span>
                <span className="text-charcoal/60">
                  Pending: <strong>{albumDetail.counts.pending}</strong>
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <label className="btn-gold cursor-pointer px-4 py-2 text-xs">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? 'Uploading...' : 'Upload Photos / Videos'}
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
                    className="hidden"
                    onChange={handleUploadFiles}
                    disabled={uploading}
                  />
                </label>
                {albumDetail.counts.selected > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      downloadProtectedFile(
                        `/media/albums/${albumDetail.album.id}/zip?mode=selected`,
                        `${albumDetail.album.title}_selected.zip`
                      )
                    }
                    className="btn-outline px-3 py-2 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Selected ZIP
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    downloadProtectedFile(
                      `/exports/photo-selections?albumId=${albumDetail.album.id}`,
                      `${albumDetail.album.title}_selections.xlsx`
                    )
                  }
                  className="btn-outline px-3 py-2 text-xs"
                >
                  Excel Report
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() =>
                  toggleMutation.mutate({
                    id: albumDetail.album.id,
                    payload: { isPublished: !albumDetail.album.isPublished },
                  })
                }
                className="btn-outline px-3 py-1.5 text-xs"
              >
                {albumDetail.album.isPublished ? 'Unpublish Album' : 'Publish Album'}
              </button>
              <button
                type="button"
                onClick={() =>
                  toggleMutation.mutate({
                    id: albumDetail.album.id,
                    payload: { allowDownloads: !albumDetail.album.allowDownloads },
                  })
                }
                className="btn-outline px-3 py-1.5 text-xs"
              >
                Downloads: {albumDetail.album.allowDownloads ? 'Enabled' : 'Disabled'}
              </button>
              <button
                type="button"
                onClick={() =>
                  toggleMutation.mutate({
                    id: albumDetail.album.id,
                    payload: { allowSelection: !albumDetail.album.allowSelection },
                  })
                }
                className="btn-outline px-3 py-1.5 text-xs"
              >
                Selection: {albumDetail.album.allowSelection ? 'Enabled' : 'Disabled'}
              </button>
              {albumDetail.album.selectionStatus === 'submitted' && (
                <button
                  type="button"
                  onClick={() => reopenMutation.mutate(albumDetail.album.id)}
                  className="btn-outline border-amber-300 px-3 py-1.5 text-xs text-amber-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reopen Selection
                </button>
              )}
            </div>

            {albumDetail.media.length === 0 ? (
              <div className="rounded-sm border border-dashed border-charcoal/20 p-12 text-center text-sm text-charcoal/60">
                No files uploaded yet. Click &ldquo;Upload Photos / Videos&rdquo; above.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {albumDetail.media.map((m) => (
                  <div
                    key={m.id}
                    className="group relative overflow-hidden rounded-sm border border-charcoal/10 bg-white"
                  >
                    {m.mediaType === 'photo' ? (
                      <ProtectedImage
                        src={`/media/${m.id}/thumbnail`}
                        alt={m.originalFilename}
                        className="aspect-square w-full object-cover"
                      />
                    ) : (
                      <div className="flex aspect-square items-center justify-center bg-dark-charcoal p-3 text-center text-xs text-white/80">
                        VIDEO: {m.originalFilename}
                      </div>
                    )}
                    <div className="flex items-center justify-between p-2 text-[11px]">
                      <span className="truncate pr-1 text-charcoal/70">{m.originalFilename}</span>
                      {m.selectionStatus === 'selected' && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                      )}
                      {m.selectionStatus === 'rejected' && (
                        <X className="h-3.5 w-3.5 shrink-0 text-red-600" />
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Delete ${m.originalFilename}?`)) {
                          deleteMediaMutation.mutate(m.id);
                        }
                      }}
                      className="absolute right-1.5 top-1.5 rounded-sm bg-dark-charcoal/80 p-1 text-white opacity-0 transition-opacity hover:bg-red-600 group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Private Album">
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
            <label className="label-field">Client *</label>
            <select
              required
              value={form.clientId}
              onChange={(e) => setForm({ ...form, clientId: e.target.value })}
              className="input-field"
            >
              <option value="">Select client</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-field">Album Title *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Wedding Ceremony — Main Gallery"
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
          <div className="flex flex-wrap gap-5 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
              />
              Publish to client portal
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.allowDownloads}
                onChange={(e) => setForm({ ...form, allowDownloads: e.target.checked })}
              />
              Allow downloads
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.allowSelection}
                onChange={(e) => setForm({ ...form, allowSelection: e.target.checked })}
              />
              Allow photo selection
            </label>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-outline py-2">
              Cancel
            </button>
            <button type="submit" disabled={createMutation.isPending} className="btn-primary py-2">
              Create Album
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
