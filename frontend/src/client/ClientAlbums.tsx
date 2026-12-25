import { useEffect, useState } from 'react';
import {
  ArrowLeft, Check, X as XIcon, Download, Send, ChevronLeft, ChevronRight,
  Image as ImageIcon, CheckCircle2,
} from 'lucide-react';
import { apiRequest, downloadWithAuth, resolveMediaUrl } from '../services/api';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';

export function ClientAlbums() {
  const [albums, setAlbums] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeAlbum, setActiveAlbum] = useState<any>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [busyDownload, setBusyDownload] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadAlbums = async () => {
    setLoading(true);
    try {
      setAlbums(await apiRequest<any[]>('/client/albums'));
    } finally {
      setLoading(false);
    }
  };

  const openAlbum = async (id: number) => {
    setError('');
    setNotice('');
    const detail = await apiRequest(`/client/albums/${id}`);
    setActiveAlbum(detail);
  };

  useEffect(() => {
    loadAlbums();
  }, []);

  const photos = (activeAlbum?.media || []).filter((m: any) => m.media_type === 'photo');

  useEffect(() => {
    if (lightboxIdx === null || photos.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') setLightboxIdx((i) => (i === null ? null : (i + 1) % photos.length));
      if (e.key === 'ArrowLeft') setLightboxIdx((i) => (i === null ? null : (i - 1 + photos.length) % photos.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, photos.length]);

  const setSelection = async (mediaId: number, status: 'pending' | 'selected' | 'rejected') => {
    if (!activeAlbum) return;
    setError('');
    try {
      const res = await apiRequest<any>(`/client/albums/${activeAlbum.id}/selection`, {
        method: 'POST',
        body: JSON.stringify({ media_file_id: mediaId, status }),
      });
      setActiveAlbum((prev: any) => ({
        ...prev,
        selected_count: res.selected_count,
        rejected_count: res.rejected_count,
        media: prev.media.map((m: any) => (m.id === mediaId ? { ...m, selection_status: res.status } : m)),
      }));
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleSubmitSelections = async () => {
    if (!activeAlbum) return;
    if (!window.confirm(`Submit your final selection of ${activeAlbum.selected_count} photo(s) to Vivah Photos Bharuch?`)) return;
    try {
      const res = await apiRequest<{ message: string }>(`/client/albums/${activeAlbum.id}/submit-selection`, {
        method: 'POST',
      });
      setNotice(res.message);
      openAlbum(activeAlbum.id);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDownload = async (endpoint: string, filename: string, key: string) => {
    setBusyDownload(key);
    setError('');
    try {
      await downloadWithAuth(endpoint, filename);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusyDownload('');
    }
  };

  if (activeAlbum) {
    const lbPhoto = lightboxIdx !== null ? photos[lightboxIdx] : null;
    const canSelect = activeAlbum.allow_selection && !activeAlbum.selection_submitted;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => { setActiveAlbum(null); loadAlbums(); }} className="btn-secondary !px-3 !py-2">
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
            <div>
              <h2 className="font-serif text-3xl font-medium text-dark">{activeAlbum.title}</h2>
              <p className="text-xs text-charcoal/65">
                {photos.length} photos • <strong className="text-emerald-700">{activeAlbum.selected_count} selected</strong> • {activeAlbum.rejected_count} not selected
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {activeAlbum.allow_downloads && (
              <>
                <button
                  type="button"
                  disabled={!!busyDownload}
                  onClick={() => handleDownload(`/client/albums/${activeAlbum.id}/download-all`, `${activeAlbum.title}_all.zip`, 'all')}
                  className="btn-secondary"
                >
                  <Download className="h-3.5 w-3.5" />
                  {busyDownload === 'all' ? 'Preparing ZIP...' : 'Download All ZIP'}
                </button>
                <button
                  type="button"
                  disabled={!!busyDownload || activeAlbum.selected_count === 0}
                  onClick={() => handleDownload(`/client/albums/${activeAlbum.id}/download-selected`, `${activeAlbum.title}_selected.zip`, 'sel')}
                  className="btn-secondary"
                >
                  <Download className="h-3.5 w-3.5" />
                  {busyDownload === 'sel' ? 'Preparing ZIP...' : `Selected ZIP (${activeAlbum.selected_count})`}
                </button>
              </>
            )}
            {canSelect && (
              <button type="button" onClick={handleSubmitSelections} className="btn-primary">
                <Send className="h-3.5 w-3.5" /> Submit Final Selection
              </button>
            )}
          </div>
        </div>

        {activeAlbum.selection_submitted && (
          <div className="rounded-sm border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            <span>Your final selection ({activeAlbum.selected_count} photos) has been submitted to Vivah Photos Bharuch.</span>
          </div>
        )}
        {error && <div className="rounded-sm border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}
        {notice && <div className="rounded-sm border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{notice}</div>}

        {photos.length === 0 ? (
          <EmptyState title="No Photos in This Album Yet" description="Check back once Vivah Photos Bharuch uploads your gallery photographs." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {photos.map((m: any, idx: number) => (
              <div
                key={m.id}
                className={`overflow-hidden rounded-sm border bg-white shadow-card transition ${
                  m.selection_status === 'selected'
                    ? 'border-emerald-500 ring-2 ring-emerald-500/30'
                    : m.selection_status === 'rejected'
                    ? 'border-rose-400 opacity-75'
                    : 'border-beige'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setLightboxIdx(idx)}
                  className="relative block aspect-square w-full overflow-hidden bg-beige/40"
                >
                  <img
                    src={resolveMediaUrl(m.thumb_url, true)}
                    alt={m.original_filename}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 hover:scale-105"
                  />
                  {m.selection_status !== 'pending' && (
                    <span
                      className={`absolute left-2 top-2 rounded-sm px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white ${
                        m.selection_status === 'selected' ? 'bg-emerald-600' : 'bg-rose-600'
                      }`}
                    >
                      {m.selection_status === 'selected' ? 'Selected' : 'Not Selected'}
                    </span>
                  )}
                </button>

                <div className="p-2.5 space-y-2">
                  <p className="truncate text-xs text-charcoal/70">{m.original_filename}</p>
                  <div className="flex items-center gap-1.5">
                    {canSelect && (
                      <>
                        <button
                          type="button"
                          onClick={() => setSelection(m.id, m.selection_status === 'selected' ? 'pending' : 'selected')}
                          className={`flex-1 inline-flex items-center justify-center gap-1 rounded-sm border px-2 py-1.5 text-[11px] font-medium transition ${
                            m.selection_status === 'selected'
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-beige bg-ivory text-charcoal hover:border-emerald-500'
                          }`}
                        >
                          <Check className="h-3 w-3" /> {m.selection_status === 'selected' ? 'Selected' : 'Select'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelection(m.id, m.selection_status === 'rejected' ? 'pending' : 'rejected')}
                          className={`inline-flex items-center justify-center rounded-sm border px-2 py-1.5 text-[11px] transition ${
                            m.selection_status === 'rejected'
                              ? 'border-rose-600 bg-rose-600 text-white'
                              : 'border-beige bg-ivory text-charcoal/70 hover:border-rose-400'
                          }`}
                          title="Reject / Not Selected"
                        >
                          <XIcon className="h-3 w-3" />
                        </button>
                      </>
                    )}
                    {activeAlbum.allow_downloads && (
                      <button
                        type="button"
                        onClick={() => handleDownload(`/client/media/${m.id}/download`, m.original_filename, `m-${m.id}`)}
                        className="inline-flex items-center justify-center rounded-sm border border-beige bg-ivory px-2 py-1.5 text-charcoal/70 hover:border-gold hover:text-dark"
                        title="Download Photo"
                      >
                        <Download className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Full-screen Lightbox */}
        {lbPhoto && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark/95 p-4" onClick={() => setLightboxIdx(null)}>
            <button type="button" className="absolute right-5 top-5 text-ivory/80 hover:text-gold" onClick={() => setLightboxIdx(null)}>
              <XIcon className="h-7 w-7" />
            </button>
            <button
              type="button"
              className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-ivory/10 p-2 text-ivory hover:bg-ivory/25"
              onClick={(e) => { e.stopPropagation(); setLightboxIdx((i) => (i === null ? null : (i - 1 + photos.length) % photos.length)); }}
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-ivory/10 p-2 text-ivory hover:bg-ivory/25"
              onClick={(e) => { e.stopPropagation(); setLightboxIdx((i) => (i === null ? null : (i + 1) % photos.length)); }}
            >
              <ChevronRight className="h-6 w-6" />
            </button>
            <div className="max-w-5xl text-center" onClick={(e) => e.stopPropagation()}>
              <img
                src={resolveMediaUrl(lbPhoto.file_url, true)}
                alt={lbPhoto.original_filename}
                className="mx-auto max-h-[75vh] w-auto rounded-sm object-contain"
              />
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-ivory">
                <span className="text-xs text-ivory/70">{lbPhoto.original_filename}</span>
                {canSelect && (
                  <>
                    <button
                      type="button"
                      onClick={() => setSelection(lbPhoto.id, lbPhoto.selection_status === 'selected' ? 'pending' : 'selected')}
                      className={`inline-flex items-center gap-1 rounded-sm px-4 py-1.5 text-xs font-medium ${
                        lbPhoto.selection_status === 'selected' ? 'bg-emerald-600 text-white' : 'bg-ivory text-dark'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" /> {lbPhoto.selection_status === 'selected' ? 'Selected' : 'Select Photo'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelection(lbPhoto.id, lbPhoto.selection_status === 'rejected' ? 'pending' : 'rejected')}
                      className={`inline-flex items-center gap-1 rounded-sm px-4 py-1.5 text-xs font-medium ${
                        lbPhoto.selection_status === 'rejected' ? 'bg-rose-600 text-white' : 'bg-ivory/15 text-ivory'
                      }`}
                    >
                      <XIcon className="h-3.5 w-3.5" /> Not Selected
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-medium text-dark">My Private Albums</h2>
        <p className="text-sm text-charcoal/65">Preview your event photographs, select your favorites, and download high-quality ZIP archives.</p>
      </div>

      {loading ? (
        <LoadingState message="Loading your albums" />
      ) : albums.length === 0 ? (
        <EmptyState
          icon={<ImageIcon className="h-5 w-5" />}
          title="No Albums Shared Yet"
          description="Your private event albums will appear here as soon as Vivah Photos Bharuch publishes them."
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {albums.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => openAlbum(a.id)}
              className="card-elegant overflow-hidden text-left transition hover:border-gold hover:shadow-soft"
            >
              <div className="aspect-[16/10] bg-beige/50">
                {a.cover_url ? (
                  <img src={resolveMediaUrl(a.cover_url, true)} alt={a.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-gold/70">
                    <ImageIcon className="h-8 w-8" />
                  </div>
                )}
              </div>
              <div className="p-4">
                <h3 className="font-serif text-xl font-medium text-dark">{a.title}</h3>
                {a.description && <p className="mt-1 line-clamp-2 text-xs text-charcoal/65">{a.description}</p>}
                <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-charcoal/70">
                  <span>{a.photos_count} photos</span>
                  <span>{a.videos_count} videos</span>
                  <span className="font-medium text-emerald-700">{a.selected_count} selected</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
