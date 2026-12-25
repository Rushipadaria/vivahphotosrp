import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Phone, Mail, MapPin, Instagram, Youtube, Globe, Send, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../services/api';
import { OFFICIAL_INFO, OFFICIAL_SERVICES_LIST } from '../services/constants';

export function ContactPage() {
  const [params] = useSearchParams();
  const initialService = params.get('service') || 'Wedding Photography';

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    event_type: initialService,
    event_date: '',
    event_location: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successUrl, setSuccessUrl] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessUrl('');

    if (
      !form.full_name.trim() ||
      !form.phone.trim() ||
      !form.email.trim() ||
      !form.event_type.trim() ||
      !form.event_location.trim() ||
      !form.message.trim()
    ) {
      setError('Please fill in all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ whatsapp_url: string }>('/public/contact', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setSuccessUrl(res.whatsapp_url);
      window.open(res.whatsapp_url, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      // Fallback: still prepare official WhatsApp message directly even if backend is offline
      const msg = [
        'Hello Vivah Photos Bharuch,',
        '',
        'New Photography Inquiry:',
        `Full Name: ${form.full_name}`,
        `Phone Number: ${form.phone}`,
        `Email: ${form.email}`,
        `Event Type: ${form.event_type}`,
        `Event Date: ${form.event_date || 'Not specified'}`,
        `Event Location: ${form.event_location}`,
        `Message: ${form.message}`,
      ].join('\n');
      const waUrl = `https://wa.me/${OFFICIAL_INFO.whatsappNumber}?text=${encodeURIComponent(msg)}`;
      setSuccessUrl(waUrl);
      setError(err.message || 'Opening WhatsApp directly so you can send your inquiry.');
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <section className="border-b border-beige bg-white/70 py-16 text-center sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <p className="section-eyebrow">Get In Touch</p>
          <h1 className="section-heading mt-2">Contact Us</h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-charcoal/70 sm:text-base">
            Reach out for bookings, availability, and custom photography or live videography coverage across India, Canada, and the United Kingdom.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Official Business Contact Details */}
          <div className="lg:col-span-5 space-y-6">
            <div className="card-elegant p-8 bg-dark text-ivory">
              <p className="text-xs uppercase tracking-[0.25em] text-gold">Official Contact Details</p>
              <h2 className="mt-2 font-serif text-3xl font-medium">{OFFICIAL_INFO.businessName}</h2>

              <ul className="mt-6 space-y-5 text-sm">
                <li className="flex items-start gap-3.5">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.18em] text-ivory/50">Phone</p>
                    <a href={`tel:${OFFICIAL_INFO.phoneTel}`} className="text-base text-ivory hover:text-gold">
                      {OFFICIAL_INFO.phone}
                    </a>
                  </div>
                </li>
                <li className="flex items-start gap-3.5">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.18em] text-ivory/50">Email</p>
                    <a href={`mailto:${OFFICIAL_INFO.email}`} className="break-all text-base text-ivory hover:text-gold">
                      {OFFICIAL_INFO.email}
                    </a>
                  </div>
                </li>
                <li className="flex items-start gap-3.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.18em] text-ivory/50">Studio Address</p>
                    <p className="leading-relaxed text-ivory/90">{OFFICIAL_INFO.address}</p>
                    <a
                      href={OFFICIAL_INFO.googleMaps}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-block text-xs uppercase tracking-[0.18em] text-gold hover:underline"
                    >
                      Open in Google Maps →
                    </a>
                  </div>
                </li>
                <li className="flex items-start gap-3.5">
                  <Globe className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.18em] text-ivory/50">Operating Locations</p>
                    <p className="text-ivory/90">India | Canada | United Kingdom</p>
                  </div>
                </li>
              </ul>

              <div className="mt-8 flex flex-wrap gap-3 border-t border-ivory/15 pt-6">
                <a
                  href={OFFICIAL_INFO.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-sm border border-ivory/25 px-4 py-2 text-xs uppercase tracking-[0.14em] text-ivory transition hover:border-gold hover:text-gold"
                >
                  <Instagram className="h-4 w-4" /> Instagram
                </a>
                <a
                  href={OFFICIAL_INFO.youtube}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-sm border border-ivory/25 px-4 py-2 text-xs uppercase tracking-[0.14em] text-ivory transition hover:border-gold hover:text-gold"
                >
                  <Youtube className="h-4 w-4" /> YouTube
                </a>
              </div>
            </div>
          </div>

          {/* WhatsApp Inquiry Form */}
          <div className="lg:col-span-7">
            <div className="card-elegant p-8 sm:p-10">
              <p className="section-eyebrow">WhatsApp Inquiry</p>
              <h2 className="mt-1 font-serif text-3xl font-medium text-dark">
                Send Event Details
              </h2>
              <p className="mt-2 text-sm text-charcoal/70">
                Submitting this form prepares a complete WhatsApp message sent directly to our official number ({OFFICIAL_INFO.phone}).
              </p>

              {error && (
                <div className="mt-5 rounded-sm border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  {error}
                </div>
              )}

              {successUrl && (
                <div className="mt-5 rounded-sm border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                    <div>
                      <p className="font-medium">Your inquiry message is ready for WhatsApp.</p>
                      <a
                        href={successUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-block font-medium text-emerald-800 underline"
                      >
                        Click here if WhatsApp did not open automatically
                      </a>
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="label-field">Full Name *</label>
                  <input
                    type="text"
                    required
                    className="input-field"
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    placeholder="Your full name"
                  />
                </div>
                <div>
                  <label className="label-field">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    className="input-field"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="Your contact number"
                  />
                </div>
                <div>
                  <label className="label-field">Email *</label>
                  <input
                    type="email"
                    required
                    className="input-field"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                  />
                </div>
                <div>
                  <label className="label-field">Event Type *</label>
                  <select
                    required
                    className="input-field"
                    value={form.event_type}
                    onChange={(e) => setForm({ ...form, event_type: e.target.value })}
                  >
                    {OFFICIAL_SERVICES_LIST.map((svc) => (
                      <option key={svc} value={svc}>
                        {svc}
                      </option>
                    ))}
                    <option value="Other">Other Event / Assignment</option>
                  </select>
                </div>
                <div>
                  <label className="label-field">Event Date</label>
                  <input
                    type="date"
                    className="input-field"
                    value={form.event_date}
                    onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label-field">Event Location *</label>
                  <input
                    type="text"
                    required
                    className="input-field"
                    value={form.event_location}
                    onChange={(e) => setForm({ ...form, event_location: e.target.value })}
                    placeholder="City, Country"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label-field">Message *</label>
                  <textarea
                    rows={4}
                    required
                    className="input-field"
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Tell us about your event, schedule, and photography/videography requirements..."
                  />
                </div>
                <div className="sm:col-span-2">
                  <button type="submit" disabled={submitting} className="btn-primary w-full sm:w-auto">
                    <Send className="h-3.5 w-3.5" />
                    {submitting ? 'Preparing WhatsApp Message...' : 'Send Inquiry via WhatsApp'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
