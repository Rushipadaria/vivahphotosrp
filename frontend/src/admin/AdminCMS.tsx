import { useEffect, useState } from 'react';
import { Trash2, Upload, Plus } from 'lucide-react';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { EmptyState } from '../components/EmptyState';
import { StatusBadge } from '../components/StatusBadge';

type Tab = 'portfolio' | 'videos' | 'services' | 'testimonials' | 'settings' | 'inquiries' | 'audit';

export function AdminCMS() {
  const [tab, setTab] = useState<Tab>('portfolio');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Portfolio state
  const [categories, setCategories] = useState<any[]>([]);
  const [portfolio, setPortfolio] = useState<any[]>([]);
  const [pfForm, setPfForm] = useState({ title: '', category: 'Wedding', location: '', description: '', is_featured: false });
  const [pfFile, setPfFile] = useState<File | null>(null);

  // Videos state
  const [videos, setVideos] = useState<any[]>([]);
  const [vidForm, setVidForm] = useState({ title: '', youtube_url: '', category: 'Wedding', description: '', is_featured: false });

  // Services state
  const [services, setServices] = useState<any[]>([]);
  const [svcForm, setSvcForm] = useState({ name: '', category: 'Weddings & Celebrations', short_description: '', display_order: 0 });

  // Testimonials state
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [testForm, setTestForm] = useState({ client_name: '', event_type: '', location: '', quote: '', rating: 5 });

  // Settings state
  const [settings, setSettings] = useState<Record<string, string>>({});

  // Inquiries & Audit state
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  const loadTab = async (t: Tab) => {
    setError('');
    try {
      if (t === 'portfolio') {
        const [cats, items] = await Promise.all([
          apiRequest<any[]>('/admin/cms/portfolio/categories'),
          apiRequest<any[]>('/admin/cms/portfolio'),
        ]);
        setCategories(cats);
        setPortfolio(items);
      } else if (t === 'videos') {
        setVideos(await apiRequest<any[]>('/admin/cms/videos'));
      } else if (t === 'services') {
        setServices(await apiRequest<any[]>('/admin/cms/services'));
      } else if (t === 'testimonials') {
        setTestimonials(await apiRequest<any[]>('/admin/cms/testimonials'));
      } else if (t === 'settings') {
        setSettings(await apiRequest<Record<string, string>>('/admin/cms/settings'));
      } else if (t === 'inquiries') {
        setInquiries(await apiRequest<any[]>('/admin/contact-messages'));
      } else if (t === 'audit') {
        setAuditLogs(await apiRequest<any[]>('/admin/audit-logs'));
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadTab(tab);
  }, [tab]);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  const handleUploadPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pfFile) return setError('Please select an image file.');
    const fd = new FormData();
    fd.append('title', pfForm.title);
    fd.append('category', pfForm.category);
    fd.append('location', pfForm.location);
    fd.append('description', pfForm.description);
    fd.append('is_featured', String(pfForm.is_featured));
    fd.append('is_approved', 'true');
    fd.append('file', pfFile);
    await apiRequest('/admin/cms/portfolio', { method: 'POST', body: fd });
    setPfForm({ title: '', category: pfForm.category, location: '', description: '', is_featured: false });
    setPfFile(null);
    flash('Portfolio photograph uploaded and published.');
    loadTab('portfolio');
  };

  const handleAddVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/cms/videos', { method: 'POST', body: JSON.stringify({ ...vidForm, is_published: true }) });
      setVidForm({ title: '', youtube_url: '', category: 'Wedding', description: '', is_featured: false });
      flash('YouTube video added and ID extracted.');
      loadTab('videos');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/cms/services', { method: 'POST', body: JSON.stringify({ ...svcForm, is_active: true }) });
      setSvcForm({ name: '', category: 'Weddings & Celebrations', short_description: '', display_order: services.length + 1 });
      flash('Service added.');
      loadTab('services');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleAddTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/admin/cms/testimonials', { method: 'POST', body: JSON.stringify({ ...testForm, is_published: true }) });
    setTestForm({ client_name: '', event_type: '', location: '', quote: '', rating: 5 });
    flash('Testimonial published.');
    loadTab('testimonials');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/admin/cms/settings', { method: 'PUT', body: JSON.stringify(settings) });
    flash('Website settings saved.');
  };

  const handleUploadAsset = async (area: 'banners' | 'about' | 'logo', file: File | null) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    await apiRequest(`/admin/cms/upload-asset/${area}`, { method: 'POST', body: fd });
    flash(`Uploaded ${area} image.`);
    loadTab('settings');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-medium text-dark">Website Content Management (CMS)</h2>
        <p className="text-sm text-charcoal/65">Update portfolio photos, YouTube videos, services, testimonials, banners, and inspect inquiries.</p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-beige pb-3">
        {([
          ['portfolio', 'Portfolio'],
          ['videos', 'YouTube Videos'],
          ['services', 'Services'],
          ['testimonials', 'Testimonials'],
          ['settings', 'Site Settings & Banners'],
          ['inquiries', 'Contact Inquiries'],
          ['audit', 'Audit Logs'],
        ] as [Tab, string][]).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`rounded-sm border px-3.5 py-2 text-xs uppercase tracking-[0.14em] transition ${
              tab === k ? 'border-dark bg-dark text-ivory' : 'border-beige bg-white text-charcoal/75 hover:border-gold'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <div className="rounded-sm border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</div>}
      {notice && <div className="rounded-sm border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{notice}</div>}

      {/* PORTFOLIO TAB */}
      {tab === 'portfolio' && (
        <div className="space-y-6">
          <form onSubmit={handleUploadPortfolio} className="card-elegant grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="label-field">Title *</label>
              <input required className="input-field" value={pfForm.title} onChange={(e) => setPfForm({ ...pfForm, title: e.target.value })} />
            </div>
            <div>
              <label className="label-field">Category *</label>
              <select className="input-field" value={pfForm.category} onChange={(e) => setPfForm({ ...pfForm, category: e.target.value })}>
                {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label-field">Location</label>
              <input className="input-field" placeholder="e.g. Bharuch, India" value={pfForm.location} onChange={(e) => setPfForm({ ...pfForm, location: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="label-field">Description</label>
              <input className="input-field" value={pfForm.description} onChange={(e) => setPfForm({ ...pfForm, description: e.target.value })} />
            </div>
            <div>
              <label className="label-field">Image File (JPG/PNG/WebP) *</label>
              <input type="file" required accept=".jpg,.jpeg,.png,.webp" className="input-field !py-1.5 text-xs" onChange={(e) => setPfFile(e.target.files?.[0] || null)} />
            </div>
            <div className="flex items-center justify-between sm:col-span-2 lg:col-span-3">
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={pfForm.is_featured} onChange={(e) => setPfForm({ ...pfForm, is_featured: e.target.checked })} />
                Feature on Homepage
              </label>
              <button type="submit" className="btn-primary"><Upload className="h-4 w-4" /> Upload Portfolio Item</button>
            </div>
          </form>

          {portfolio.length === 0 ? (
            <EmptyState title="Portfolio Is Empty" description="Upload your genuine photographs above to populate the public portfolio." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {portfolio.map((item) => (
                <div key={item.id} className="card-elegant overflow-hidden">
                  <div className="aspect-[4/3] bg-beige/40">
                    <img src={resolveMediaUrl(item.thumbnail_url || item.image_url)} alt={item.title} className="h-full w-full object-cover" />
                  </div>
                  <div className="p-3 flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.16em] text-gold">{item.category}</p>
                      <p className="font-medium text-sm text-dark">{item.title}</p>
                      {item.is_featured && <span className="text-[10px] text-emerald-700">★ Featured</span>}
                    </div>
                    <button
                      type="button"
                      onClick={async () => { await apiRequest(`/admin/cms/portfolio/${item.id}`, { method: 'DELETE' }); loadTab('portfolio'); }}
                      className="btn-ghost !p-1 text-rose-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* YOUTUBE VIDEOS TAB */}
      {tab === 'videos' && (
        <div className="space-y-6">
          <form onSubmit={handleAddVideo} className="card-elegant grid gap-4 p-5 sm:grid-cols-2">
            <div>
              <label className="label-field">Video Title *</label>
              <input required className="input-field" value={vidForm.title} onChange={(e) => setVidForm({ ...vidForm, title: e.target.value })} />
            </div>
            <div>
              <label className="label-field">YouTube URL *</label>
              <input required className="input-field" placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..." value={vidForm.youtube_url} onChange={(e) => setVidForm({ ...vidForm, youtube_url: e.target.value })} />
            </div>
            <div>
              <label className="label-field">Category</label>
              <input className="input-field" value={vidForm.category} onChange={(e) => setVidForm({ ...vidForm, category: e.target.value })} />
            </div>
            <div>
              <label className="label-field">Description</label>
              <input className="input-field" value={vidForm.description} onChange={(e) => setVidForm({ ...vidForm, description: e.target.value })} />
            </div>
            <div className="flex items-center justify-between sm:col-span-2">
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={vidForm.is_featured} onChange={(e) => setVidForm({ ...vidForm, is_featured: e.target.checked })} />
                Feature on Homepage
              </label>
              <button type="submit" className="btn-primary"><Plus className="h-4 w-4" /> Add YouTube Video</button>
            </div>
          </form>

          {videos.length === 0 ? (
            <EmptyState title="No YouTube Videos Added" description="Paste any YouTube link above to automatically extract the video ID and thumbnail." />
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {videos.map((v) => (
                <div key={v.id} className="card-elegant overflow-hidden">
                  <img src={v.thumbnail_url} alt={v.title} className="aspect-video w-full object-cover" />
                  <div className="p-3 flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-sm text-dark">{v.title}</p>
                      <p className="text-[11px] font-mono text-charcoal/55">ID: {v.youtube_video_id}</p>
                    </div>
                    <button type="button" onClick={async () => { await apiRequest(`/admin/cms/videos/${v.id}`, { method: 'DELETE' }); loadTab('videos'); }} className="btn-ghost !p-1 text-rose-700">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SERVICES TAB */}
      {tab === 'services' && (
        <div className="space-y-6">
          <form onSubmit={handleAddService} className="card-elegant grid gap-4 p-5 sm:grid-cols-2">
            <div>
              <label className="label-field">Service Name *</label>
              <input required className="input-field" value={svcForm.name} onChange={(e) => setSvcForm({ ...svcForm, name: e.target.value })} />
            </div>
            <div>
              <label className="label-field">Category</label>
              <input className="input-field" value={svcForm.category} onChange={(e) => setSvcForm({ ...svcForm, category: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="label-field">Description</label>
              <input className="input-field" value={svcForm.short_description} onChange={(e) => setSvcForm({ ...svcForm, short_description: e.target.value })} />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <button type="submit" className="btn-primary"><Plus className="h-4 w-4" /> Add Service</button>
            </div>
          </form>

          <div className="card-elegant divide-y divide-beige/70">
            {services.map((s) => (
              <div key={s.id} className="flex items-center justify-between p-4">
                <div>
                  <p className="font-medium text-dark">{s.name}</p>
                  <p className="text-xs text-charcoal/60">{s.category} • Order: {s.display_order}</p>
                </div>
                <button type="button" onClick={async () => { await apiRequest(`/admin/cms/services/${s.id}`, { method: 'DELETE' }); loadTab('services'); }} className="btn-ghost !p-2 text-rose-700">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TESTIMONIALS TAB */}
      {tab === 'testimonials' && (
        <div className="space-y-6">
          <form onSubmit={handleAddTestimonial} className="card-elegant grid gap-4 p-5 sm:grid-cols-3">
            <div>
              <label className="label-field">Client Name *</label>
              <input required className="input-field" value={testForm.client_name} onChange={(e) => setTestForm({ ...testForm, client_name: e.target.value })} />
            </div>
            <div>
              <label className="label-field">Event Type</label>
              <input className="input-field" value={testForm.event_type} onChange={(e) => setTestForm({ ...testForm, event_type: e.target.value })} />
            </div>
            <div>
              <label className="label-field">Location</label>
              <input className="input-field" value={testForm.location} onChange={(e) => setTestForm({ ...testForm, location: e.target.value })} />
            </div>
            <div className="sm:col-span-3">
              <label className="label-field">Real Client Quote *</label>
              <textarea required rows={3} className="input-field" value={testForm.quote} onChange={(e) => setTestForm({ ...testForm, quote: e.target.value })} />
            </div>
            <div className="sm:col-span-3 flex justify-end">
              <button type="submit" className="btn-primary"><Plus className="h-4 w-4" /> Publish Testimonial</button>
            </div>
          </form>

          {testimonials.length === 0 ? (
            <EmptyState title="No Testimonials Yet" description="Add only real feedback from your clients. Empty testimonials are hidden on the homepage." />
          ) : (
            <div className="space-y-3">
              {testimonials.map((t) => (
                <div key={t.id} className="card-elegant flex items-start justify-between p-4">
                  <div>
                    <p className="text-sm italic text-charcoal/85">“{t.quote}”</p>
                    <p className="mt-1 text-xs font-medium text-dark">— {t.client_name} {t.event_type ? `(${t.event_type})` : ''}</p>
                  </div>
                  <button type="button" onClick={async () => { await apiRequest(`/admin/cms/testimonials/${t.id}`, { method: 'DELETE' }); loadTab('testimonials'); }} className="btn-ghost !p-2 text-rose-700">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SITE SETTINGS & BANNERS TAB */}
      {tab === 'settings' && (
        <div className="space-y-6">
          <div className="card-elegant grid gap-4 p-5 sm:grid-cols-3">
            {(['banners', 'about', 'logo'] as const).map((area) => (
              <div key={area} className="rounded-sm border border-beige bg-ivory/60 p-4 text-center">
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-dark">{area === 'banners' ? 'Hero Banner' : area === 'about' ? 'About Photo' : 'Studio Logo'}</p>
                <label className="btn-secondary mt-3 cursor-pointer w-full">
                  <Upload className="h-3.5 w-3.5" /> Upload Image
                  <input type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={(e) => handleUploadAsset(area, e.target.files?.[0] || null)} />
                </label>
              </div>
            ))}
          </div>

          <form onSubmit={handleSaveSettings} className="card-elegant space-y-4 p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label-field">Business Name</label>
                <input className="input-field" value={settings.business_name || ''} onChange={(e) => setSettings({ ...settings, business_name: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Tagline</label>
                <input className="input-field" value={settings.tagline || ''} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Phone</label>
                <input className="input-field" value={settings.phone || ''} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} />
              </div>
              <div>
                <label className="label-field">Email</label>
                <input className="input-field" value={settings.email || ''} onChange={(e) => setSettings({ ...settings, email: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="label-field">Hero Introduction</label>
                <textarea rows={2} className="input-field" value={settings.hero_intro || ''} onChange={(e) => setSettings({ ...settings, hero_intro: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="label-field">About Me Content</label>
                <textarea rows={8} className="input-field" value={settings.about_content || ''} onChange={(e) => setSettings({ ...settings, about_content: e.target.value })} />
              </div>
            </div>
            <div className="flex justify-end">
              <button type="submit" className="btn-primary">Save Settings</button>
            </div>
          </form>
        </div>
      )}

      {/* INQUIRIES TAB */}
      {tab === 'inquiries' && (
        <div className="space-y-3">
          {inquiries.length === 0 ? (
            <EmptyState title="No Contact Inquiries Yet" description="Messages submitted from the Contact Us page are logged here." />
          ) : (
            inquiries.map((m) => (
              <div key={m.id} className="card-elegant p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-serif text-xl font-medium text-dark">{m.full_name} — {m.event_type}</p>
                    <p className="text-xs text-charcoal/65">{m.phone} • {m.email} • {m.event_location} {m.event_date ? `• ${m.event_date}` : ''}</p>
                  </div>
                  <StatusBadge status={m.status} />
                </div>
                <p className="mt-3 text-sm text-charcoal/80">{m.message}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* AUDIT LOGS TAB */}
      {tab === 'audit' && (
        <div className="card-elegant overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="border-b border-beige bg-ivory/70 uppercase tracking-[0.12em] text-charcoal/65">
              <tr>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Details</th>
                <th className="px-4 py-3">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige/70">
              {auditLogs.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-2.5 whitespace-nowrap">{a.created_at?.slice(0, 19).replace('T', ' ')}</td>
                  <td className="px-4 py-2.5">{a.user_email || 'anonymous'}</td>
                  <td className="px-4 py-2.5 font-mono text-gold-dark">{a.action}</td>
                  <td className="px-4 py-2.5">{a.details}</td>
                  <td className="px-4 py-2.5 font-mono text-charcoal/55">{a.ip_address}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
