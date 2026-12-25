import { useEffect, useState } from 'react';
import {
  Plus, Upload, Trash2, ArrowLeft, Download, RotateCcw,
  FolderPlus, CheckCircle2, XCircle, Clock, Film, Image as ImageIcon,
} from 'lucide-react';
import { apiRequest, downloadWithAuth, resolveMediaUrl } from '../services/api';
import { formatFileSize } from '../services/constants';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';

export function AdminAlbums() {
  const [albums, setAlbums] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeAlbum, setActiveAlbum] = useState<any>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [filterSel, setFilterSel] = useState<'all' | 'selected' | 'rejected' | 'pending'>('all');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    client_id: '',
    booking_id: '',
    parent_album_id: '',
    title: '',
    description: '',
    is_published: false,
    allow_downloads: true,
    allow_selection: true,
  });

  const loadList = async () => {
    setLoading(true);
    try {
      const [a, c, b] = await Promise.all([
        apiRequest<any[]>('/admin/albums'),
        apiRequest<any[]>('/admin/clients'),
        apiRequest<any[]>('/admin/bookings'),
      ]);
      setAlbums(a);
      setClients(c);
      setBookings(b);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const openAlbum = async (id: number) => {
    setError('');
    setNotice('');
    const detail = await apiRequest(`/admin/albums/${id}`);
    setActiveAlbum(detail);
  };

  useEffect(() => {
    loadList();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const created = await apiRequest('/admin/albums', {
        method: 'POST',
        body: JSON.stringify({
          client_id: Number(form.client_id),
          booking_id: form.booking_id ? Number(form.booking_id) : null,
          parent_album_id: form.parent_album_id ? Number(form.parent_album_id) : null,
          title: form.title,
          description: form.description,
          is_published: form.is_published,
          allow_downloads: form.allow_downloads,
          allow_selection: form.allow_selection,
        }),
      });
      setShowCreate(false);
      setForm({ client_id: '', booking_id: '', parent_album_id: '', title: '', description: '', is_published: false, allow_downloads: true, allow_selection: true });
      await loadList();
      if (created?.id) openAlbum(created.id);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleBulkUpload = async (files: FileList | null) => {
    if (!files || !files.length || !activeAlbum) return;
    setUploading(true);
    setError('');
    setNotice('');
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append('files', f));
      const res = await apiRequest<any>(`/admin/albums/${activeAlbum.id}/upload`, {
        method: 'POST',
        body: fd,
      });
      setNotice(`Uploaded ${res.uploaded_count} file(s).${res.errors?.length ? ` ${res.errors.length} failed.` : ''}`);
      await openAlbum(activeAlbum.id);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleCoverUpload = async (file: File | null) => {
    if (!file || !activeAlbum) return;
    const fd = new FormData();
    fd.append('file', file);
    await apiRequest(`/admin/albums/${activeAlbum.id}/cover`, { method: 'POST', body: fd });
    setNotice('Album cover updated.');
    openAlbum(activeAlbum.id);
  };

  const toggleFlag = async (field: 'is_published' | 'allow_downloads' | 'allow_selection') => {
    if (!activeAlbum) return;
    await apiRequest(`/admin/albums/${activeAlbum.id}`, {
      method: 'PUT',
      body: JSON.stringify({ [field]: !activeAlbum[field] }),
    });
    openAlbum(activeAlbum.id);
  };

  const handleDeleteMedia = async (mediaId: number) => {
    if (!window.confirm('Delete this file permanently?')) return;
    await apiRequest(`/admin/media/${mediaId}`, { method: 'DELETE' });
    openAlbum(activeAlbum.id);
  };

  const handleReopenSelection = async () => {
    await apiRequest(`/admin/albums/${activeAlbum.id}/reopen-selection`, { method: 'POST' });
    setNotice('Photo selection reopened for the client.');
    openAlbum(activeAlbum.id);
  };

  const handleDeleteAlbum = async (id: number) => {
    if (!window.confirm('Delete this entire album and all its files?')) return;
    await apiRequest(`/admin/albums/${id}`, { method: 'DELETE' });
    setActiveAlbum(null);
    loadList();
  };

  if (activeAlbum) {
    const mediaList = (activeAlbum.media || []).filter((m: any) =>
      filterSel === 'all' ? true : m.selection_status === filterSel
    );

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => { setActiveAlbum(null); loadList(); }} className="btn-secondary !px-3 !py-2">
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
            <div>
              <h2 className="font-serif text-3xl font-medium text-dark">{activeAlbum.title}</h2>
              <p className="text-xs text-charcoal/65">Client: {activeAlbum.client_name} • {activeAlbum.photos_count} photos • {activeAlbum.videos_count} videos</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => downloadWithAuth(`/admin/albums/${activeAlbum.id}/selected-zip`, `${activeAlbum.title}_selected.zip`).catch((e) => setError(e.message))}
              className="btn-secondary"
            >
              <Download className="h-4 w-4" /> Selected ZIP ({activeAlbum.selected_count})
            </button>
            <button
              type="button"
              onClick={() => downloadWithAuth(`/admin/exports/album_selections?album_id=${activeAlbum.id}`, `selections_${activeAlbum.id}.xlsx`).catch((e) => setError(e.message))}
              className="btn-secondary"
            >
              Export Selections
            </button>
            {activeAlbum.selection_submitted && (
              <button type="button" onClick={handleReopenSelection} className="btn-secondary">
                <RotateCcw className="h-4 w-4" /> Reopen Selection
              </button>
            )}
            <button type="button" onClick={() => handleDeleteAlbum(activeAlbum.id)} className="btn-ghost text-rose-700">
              <Trash2 className="h-4 w-4" /> Delete Album
            </button>
          </div>
        </div>

        {error && <div className="rounded-sm border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}
        {notice && <div className="rounded-sm border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{notice}</div>}

        {/* Controls */}
        <div className="card-elegant grid gap-4 p-5 md:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => toggleFlag('is_published')}
            className={`rounded-sm border px-4 py-2.5 text-xs font-medium uppercase tracking-[0.14em] ${activeAlbum.is_published ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-beige bg-ivory text-charcoal/70'}`}
          >
            {activeAlbum.is_published ? 'Published (Visible to Client)' : 'Draft (Hidden)'}
          </button>
          <button
            type="button"
            onClick={() => toggleFlag('allow_downloads')}
            className={`rounded-sm border px-4 py-2.5 text-xs font-medium uppercase tracking-[0.14em] ${activeAlbum.allow_downloads ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-beige bg-ivory text-charcoal/70'}`}
          >
            Downloads: {activeAlbum.allow_downloads ? 'Enabled' : 'Disabled'}
          </button>
          <button
            type="button"
            onClick={() => toggleFlag('allow_selection')}
            className={`rounded-sm border px-4 py-2.5 text-xs font-medium uppercase tracking-[0.14em] ${activeAlbum.allow_selection ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-beige bg-ivory text-charcoal/70'}`}
          >
            Selection: {activeAlbum.allow_selection ? 'Enabled' : 'Disabled'}
          </button>
          <label className="btn-secondary cursor-pointer">
            <ImageIcon className="h-4 w-4" /> Upload Cover
            <input type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={(e) => handleCoverUpload(e.target.files?.[0] || null)} />
          </label>
        </div>

        {/* Upload Zone */}
        <div className="card-elegant border-dashed border-gold/60 bg-ivory/60 p-6 text-center">
          <Upload className="mx-auto h-7 w-7 text-gold" />
          <p className="mt-2 font-serif text-xl text-dark">Bulk Upload Photos & Videos</p>
          <p className="mt-1 text-xs text-charcoal/65">Supports JPG, JPEG, PNG, WebP (thumbnails auto-generated) and MP4 videos. Stored privately.</p>
          <label className="btn-primary mt-4 cursor-pointer">
            {uploading ? 'Uploading...' : 'Select Files to Upload'}
            <input
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,.webp,.mp4"
              className="hidden"
              disabled={uploading}
              onChange={(e) => handleBulkUpload(e.target.files)}
            />
          </label>
        </div>

        {/* Selection Filter */}
        <div className="flex flex-wrap items-center gap-2">
          {([
            ['all', `All (${activeAlbum.media.length})`],
            ['selected', `Selected (${activeAlbum.selected_count})`],
            ['rejected', `Rejected (${activeAlbum.rejected_count})`],
            ['pending', 'Pending'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilterSel(key)}
              className={`rounded-sm border px-3 py-1.5 text-xs uppercase tracking-[0.12em] ${
                filterSel === key ? 'border-dark bg-dark text-ivory' : 'border-beige bg-white text-charcoal/75'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Media Grid */}
        {mediaList.length === 0 ? (
          <EmptyState
            title="No Media Matching Filter"
            description="Upload photographs or MP4 videos into this private client album."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {mediaList.map((m: any) => (
              <div key={m.id} className="overflow-hidden rounded-sm border border-beige bg-white shadow-card">
                <div className="relative aspect-square bg-beige/40">
                  {m.media_type === 'video' ? (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-dark text-ivory">
                      <Film className="h-8 w-8 text-gold" />
                      <span className="mt-2 text-[11px] uppercase tracking-[0.15em]">MP4 Video</span>
                    </div>
                  ) : (
                    <img
                      src={resolveMediaUrl(m.thumb_url, true)}
                      alt={m.original_filename}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  )}
                  <div className="absolute left-2 top-2">
                    {m.selection_status === 'selected' && (
                      <span className="inline-flex items-center gap-1 rounded-sm bg-emerald-600 px-2 py-0.5 text-[10px] font-medium text-white">
                        <CheckCircle2 className="h-3 w-3" /> Selected
                      </span>
                    )}
                    {m.selection_status === 'rejected' && (
                      <span className="inline-flex items-center gap-1 rounded-sm bg-rose-600 px-2 py-0.5 text-[10px] font-medium text-white">
                        <XCircle className="h-3 w-3" /> Rejected
                      </span>
                    )}
                    {m.selection_status === 'pending' && (
                      <span className="inline-flex items-center gap-1 rounded-sm bg-dark/70 px-2 py-0.5 text-[10px] font-medium text-ivory">
                        <Clock className="h-3 w-3" /> Pending
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between p-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-dark">{m.original_filename}</p>
                    <p className="text-[10px] text-charcoal/55">{formatFileSize(m.file_size_bytes)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteMedia(m.id)}
                    className="btn-ghost !p-1.5 text-rose-700"
                    title="Delete file"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-3xl font-medium text-dark">Client Albums & Media</h2>
          <p className="text-sm text-charcoal/65">Create private event galleries, upload media, and review client photo selections.</p>
        </div>
        <button type="button" onClick={() => setShowCreate(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Create Album
        </button>
      </div>

      {error && <div className="rounded-sm border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}

      {loading ? (
        <LoadingState message="Loading albums" />
      ) : albums.length === 0 ? (
        <EmptyState
          icon={<FolderPlus className="h-5 w-5" />}
          title="No Client Albums Created"
          description="Create a private album linked to a client to upload photos, videos, and enable photo selection."
          action={<button type="button" onClick={() => setShowCreate(true)} className="btn-primary">Create First Album</button>}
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
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-serif text-xl font-medium text-dark">{a.title}</h3>
                  <StatusBadge status={a.is_published ? 'published' : 'draft'} />
                </div>
                <p className="mt-0.5 text-xs text-charcoal/65">{a.client_name}</p>
                <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-charcoal/70">
                  <span>{a.photos_count} photos</span>
                  <span>{a.videos_count} videos</span>
                  <span className="text-emerald-700 font-medium">{a.selected_count} selected</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark/60 p-4">
          <div className="w-full max-w-lg rounded-sm bg-white p-6 shadow-xl">
            <h3 className="font-serif text-2xl text-dark">Create Private Client Album</h3>
            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div>
                <label className="label-field">Client *</label>
                <select required className="input-field" value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}>
                  <option value="">Select client...</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.full_name} ({c.email})</option>)}
                </select>
              </div>
              <div>
                <label className="label-field">Linked Booking (optional)</label>
                <select className="input-field" value={form.booking_id} onChange={(e) => setForm({ ...form, booking_id: e.target.value })}>
                  <option value="">None</option>
                  {bookings.filter((b) => !form.client_id || String(b.client_id) === form.client_id).map((b) => (
                    <option key={b.id} value={b.id}>{b.booking_code} — {b.event_type}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-field">Album Title *</label>
                <input required className="input-field" placeholder="e.g. Reception Ceremony" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Description</label>
                <textarea rows={2} className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="flex flex-wrap gap-4 text-xs">
                <label className="flex items-center gap-2"><input type="checkbox" checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} /> Publish immediately</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={form.allow_downloads} onChange={(e) => setForm({ ...form, allow_downloads: e.target.checked })} /> Allow downloads</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={form.allow_selection} onChange={(e) => setForm({ ...form, allow_selection: e.target.checked })} /> Allow selection</label>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Create Album</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
