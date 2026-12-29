import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  X,
  Download,
  Send,
  Images,
  ChevronLeft,
  ChevronRight,
  Lock,
} from 'lucide-react';
import { api, downloadProtectedFile, getApiErrorMessage } from '../services/api';
import { AlbumSummary, MediaFileItem } from '../types';
import {
  LoadingState,
  EmptyState,
  StatusBadge,
  ProtectedImage,
} from '../components/ui/Common';

export function ClientAlbumsPage() {
  const qc = useQueryClient();
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'selected' | 'rejected' | 'pending'>('all');
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data: albums = [], isLoading } = useQuery({
    queryKey: ['client-albums'],
    queryFn: async () => {
      const res = await api.get<{ success: boolean; data: AlbumSummary[] }>('/albums');
      return res.data.data;
    },
  });

  const { data: detail, isLoading: detailLoading } = useQuery({
    queryKey: ['client-album-detail', selectedAlbumId],
    enabled: Boolean(selectedAlbumId),
    queryFn: async () => {
      const res = await api.get<{
        success: boolean;
        data: {
          album: AlbumSummary;
          media: MediaFileItem[];
          counts: { totalPhotos: number; totalVideos: number; selected: number; rejected: number; pending: number };
        };
      }>(`/albums/${selectedAlbumId}`);
      return res.data.data;
    },
  });

  const selectionMutation = useMutation({
    mutationFn: ({ mediaId, status }: { mediaId: string; status: 'pending' | 'selected' | 'rejected' }) =>
      api.put(`/media/${mediaId}/selection`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['client-album-detail', selectedAlbumId] });
      qc.invalidateQueries({ queryKey: ['client-albums'] });
    },
    onError: (err) => setFeedback(getApiErrorMessage(err)),
  });

  const submitFinalMutation = useMutation({
    mutationFn: () => api.post(`/albums/${selectedAlbumId}/submit-selection`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['client-album-detail', selectedAlbumId] });
      qc.invalidateQueries({ queryKey: ['client-albums'] });
      setFeedback('Your final photo selections have been submitted to the studio.');
    },
    onError: (err) => setFeedback(getApiErrorMessage(err)),
  });

  if (isLoading) return <LoadingState label="Loading your private albums..." />;

  if (!selectedAlbumId) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl text-charcoal">My Private Albums</h1>
          <p className="mt-1 text-sm text-charcoal/60">
            Select an album to review photographs, mark selections, and download ZIP archives.
          </p>
        </div>

        {albums.length === 0 ? (
          <EmptyState
            icon={<Images className="h-10 w-10" />}
            title="No published albums yet"
            description="Your private event galleries will appear here once published by Vivah Photos Bharuch."
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {albums.map((a) => (
              <div key={a.id} className="card-surface flex flex-col justify-between p-6">
                <div>
                  <StatusBadge status={a.selectionStatus} />
                  <h3 className="mt-3 font-serif text-2xl text-charcoal">{a.title}</h3>
                  {a.description && (
                    <p className="mt-2 text-xs text-charcoal/65">{a.description}</p>
                  )}
                  <div className="mt-4 flex gap-4 text-xs text-charcoal/65">
                    <span>{a.photoCount} photos</span>
                    <span className="text-emerald-700">{a.selectedCount} selected</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFeedback(null);
                    setFilter('all');
                    setSelectedAlbumId(a.id);
                  }}
                  className="btn-primary mt-6 w-full py-2.5 text-xs uppercase tracking-wider"
                >
                  Open Album
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (detailLoading || !detail) {
    return <LoadingState label="Opening album..." />;
  }

  const { album, media, counts } = detail;
  const photos = media.filter((m) => m.mediaType === 'photo');
  const filteredPhotos =
    filter === 'all' ? photos : photos.filter((p) => p.selectionStatus === filter);
  const isLocked = album.selectionStatus === 'submitted' || !album.allowSelection;
  const previewItem = previewIndex !== null ? filteredPhotos[previewIndex] : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => {
              setSelectedAlbumId(null);
              setPreviewIndex(null);
            }}
            className="mb-2 inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-gold hover:underline"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            All Albums
          </button>
          <div className="flex items-center gap-3">
            <h1 className="font-serif text-3xl text-charcoal">{album.title}</h1>
            <StatusBadge status={album.selectionStatus} />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {album.allowDownloads && (
            <>
              <button
                type="button"
                onClick={() =>
                  downloadProtectedFile(
                    `/media/albums/${album.id}/zip?mode=all`,
                    `${album.title}_all_photos.zip`
                  )
                }
                className="btn-outline px-4 py-2 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                Download All ZIP
              </button>
              {counts.selected > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    downloadProtectedFile(
                      `/media/albums/${album.id}/zip?mode=selected`,
                      `${album.title}_selected_photos.zip`
                    )
                  }
                  className="btn-outline px-4 py-2 text-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  Selected ZIP ({counts.selected})
                </button>
              )}
            </>
          )}
          {!isLocked && (
            <button
              type="button"
              onClick={() => {
                if (
                  confirm(
                    `Submit final selection (${counts.selected} selected photos)? You will need studio approval to reopen afterward.`
                  )
                ) {
                  submitFinalMutation.mutate();
                }
              }}
              className="btn-gold px-4 py-2 text-xs"
            >
              <Send className="h-3.5 w-3.5" />
              Submit Final Selection
            </button>
          )}
        </div>
      </div>

      {isLocked && (
        <div className="flex items-center gap-2 rounded-sm border border-gold/30 bg-beige/60 px-4 py-3 text-xs text-charcoal">
          <Lock className="h-4 w-4 text-gold-dark" />
          <span>
            {album.selectionStatus === 'submitted'
              ? 'Your final photo selections have been submitted and locked. Contact the studio to reopen.'
              : 'Photo selection is currently disabled for this album.'}
          </span>
        </div>
      )}

      {feedback && (
        <div className="rounded-sm border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          {feedback}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { key: 'all', label: `All (${counts.totalPhotos})` },
            { key: 'selected', label: `Selected (${counts.selected})` },
            { key: 'rejected', label: `Rejected (${counts.rejected})` },
            { key: 'pending', label: `Pending (${counts.pending})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key as typeof filter)}
              className={`rounded-sm border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                filter === tab.key
                  ? 'border-dark-charcoal bg-dark-charcoal text-white'
                  : 'border-charcoal/15 bg-white text-charcoal/70 hover:border-gold'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filteredPhotos.length === 0 ? (
        <EmptyState title="No photos in this filter" />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {filteredPhotos.map((p, idx) => (
            <div
              key={p.id}
              className={`overflow-hidden rounded-sm border bg-white shadow-card transition-all ${
                p.selectionStatus === 'selected'
                  ? 'border-emerald-500 ring-1 ring-emerald-400'
                  : p.selectionStatus === 'rejected'
                  ? 'border-red-400 opacity-75'
                  : 'border-charcoal/10'
              }`}
            >
              <button
                type="button"
                onClick={() => setPreviewIndex(idx)}
                className="block w-full overflow-hidden bg-beige"
              >
                <ProtectedImage
                  src={`/media/${p.id}/thumbnail`}
                  alt={p.originalFilename}
                  className="aspect-square w-full object-cover transition-transform duration-300 hover:scale-105"
                />
              </button>
              <div className="space-y-2 p-3">
                <p className="truncate text-[11px] text-charcoal/65">{p.originalFilename}</p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() =>
                      selectionMutation.mutate({
                        mediaId: p.id,
                        status: p.selectionStatus === 'selected' ? 'pending' : 'selected',
                      })
                    }
                    className={`flex flex-1 items-center justify-center gap-1 rounded-sm border py-1.5 text-[11px] font-medium transition-colors ${
                      p.selectionStatus === 'selected'
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-charcoal/15 text-charcoal/75 hover:border-emerald-600 hover:text-emerald-700'
                    } disabled:opacity-50`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    Select
                  </button>
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() =>
                      selectionMutation.mutate({
                        mediaId: p.id,
                        status: p.selectionStatus === 'rejected' ? 'pending' : 'rejected',
                      })
                    }
                    className={`flex flex-1 items-center justify-center gap-1 rounded-sm border py-1.5 text-[11px] font-medium transition-colors ${
                      p.selectionStatus === 'rejected'
                        ? 'border-red-600 bg-red-600 text-white'
                        : 'border-charcoal/15 text-charcoal/75 hover:border-red-600 hover:text-red-600'
                    } disabled:opacity-50`}
                  >
                    <X className="h-3.5 w-3.5" />
                    Reject
                  </button>
                  {album.allowDownloads && (
                    <button
                      type="button"
                      onClick={() =>
                        downloadProtectedFile(`/media/${p.id}/download`, p.originalFilename)
                      }
                      className="rounded-sm border border-charcoal/15 p-1.5 text-charcoal/70 hover:border-gold hover:text-gold"
                      title="Download original"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {previewItem && previewIndex !== null && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/92 p-4">
          <button
            type="button"
            onClick={() => setPreviewIndex(null)}
            className="absolute right-5 top-5 rounded-sm bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <X className="h-6 w-6" />
          </button>

          {filteredPhotos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setPreviewIndex((previewIndex - 1 + filteredPhotos.length) % filteredPhotos.length)
                }
                className="absolute left-4 rounded-sm bg-white/10 p-3 text-white hover:bg-white/20"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewIndex((previewIndex + 1) % filteredPhotos.length)}
                className="absolute right-4 rounded-sm bg-white/10 p-3 text-white hover:bg-white/20"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <ProtectedImage
            src={`/media/${previewItem.id}/file`}
            alt={previewItem.originalFilename}
            className="max-h-[75vh] max-w-5xl object-contain"
          />

          <div className="mt-4 flex flex-wrap items-center gap-3 text-white">
            <span className="text-sm">{previewItem.originalFilename}</span>
            {!isLocked && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    selectionMutation.mutate({
                      mediaId: previewItem.id,
                      status: previewItem.selectionStatus === 'selected' ? 'pending' : 'selected',
                    })
                  }
                  className={`inline-flex items-center gap-1 rounded-sm px-4 py-1.5 text-xs font-medium ${
                    previewItem.selectionStatus === 'selected'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white/15 text-white hover:bg-emerald-600'
                  }`}
                >
                  <Check className="h-4 w-4" />
                  {previewItem.selectionStatus === 'selected' ? 'Selected' : 'Select'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    selectionMutation.mutate({
                      mediaId: previewItem.id,
                      status: previewItem.selectionStatus === 'rejected' ? 'pending' : 'rejected',
                    })
                  }
                  className={`inline-flex items-center gap-1 rounded-sm px-4 py-1.5 text-xs font-medium ${
                    previewItem.selectionStatus === 'rejected'
                      ? 'bg-red-600 text-white'
                      : 'bg-white/15 text-white hover:bg-red-600'
                  }`}
                >
                  <X className="h-4 w-4" />
                  {previewItem.selectionStatus === 'rejected' ? 'Rejected' : 'Reject'}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
