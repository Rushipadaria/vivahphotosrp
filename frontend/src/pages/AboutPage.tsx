import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Camera, Globe, Radio } from 'lucide-react';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { OFFICIAL_ABOUT_PARAGRAPHS, OFFICIAL_INFO } from '../services/constants';

export function AboutPage() {
  const [settings, setSettings] = useState<Record<string, string>>({});

  useEffect(() => {
    apiRequest<Record<string, string>>('/public/settings').then(setSettings).catch(() => {});
  }, []);

  const aboutImage = settings.about_image_url ? resolveMediaUrl(settings.about_image_url) : '';
  const paragraphs = settings.about_content
    ? settings.about_content.split(/\n\s*\n/).filter(Boolean)
    : OFFICIAL_ABOUT_PARAGRAPHS;

  return (
    <div>
      {/* Header Banner */}
      <section className="border-b border-beige bg-white/70 py-16 text-center sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <p className="section-eyebrow">Since 1989</p>
          <h1 className="section-heading mt-2">{settings.about_heading || 'ABOUT ME'}</h1>
          <p className="mt-3 font-serif text-xl italic text-gold">
            {OFFICIAL_INFO.businessName} — {OFFICIAL_INFO.tagline}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className={`grid gap-12 ${aboutImage ? 'lg:grid-cols-12 items-start' : 'max-w-3xl mx-auto'}`}>
          {aboutImage && (
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-sm border border-beige bg-white p-2 shadow-soft">
                <img
                  src={aboutImage}
                  alt={OFFICIAL_INFO.businessName}
                  className="h-auto w-full object-cover"
                />
              </div>
            </div>
          )}

          <div className={aboutImage ? 'lg:col-span-7 space-y-5' : 'space-y-5'}>
            {paragraphs.map((p, idx) => (
              <p key={idx} className="text-base leading-relaxed text-charcoal/85">
                {p}
              </p>
            ))}
          </div>
        </div>

        {/* Firsts in Bharuch */}
        <div className="mt-20 border-t border-beige pt-16">
          <div className="text-center">
            <p className="section-eyebrow">Innovation & Milestones</p>
            <h2 className="mt-2 font-serif text-3xl font-medium text-dark sm:text-4xl">
              Firsts Introduced in Bharuch
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { icon: Camera, label: 'First Digital Camera' },
              { icon: Award, label: 'First Jimmy Jib Crane' },
              { icon: Radio, label: 'First Live Video Setup' },
              { icon: Globe, label: 'First Drone Camera' },
              { icon: Camera, label: 'First Mirrorless Camera' },
            ].map((item) => (
              <div key={item.label} className="card-elegant p-6 text-center">
                <item.icon className="mx-auto h-6 w-6 text-gold" />
                <p className="mt-3 font-serif text-lg font-medium text-dark">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="mt-16 rounded-sm bg-dark p-10 text-center text-ivory">
          <p className="text-xs uppercase tracking-[0.28em] text-gold">India | Canada | United Kingdom</p>
          <h3 className="mt-2 font-serif text-3xl font-medium">
            Decades of Craft, Under One Roof
          </h3>
          <div className="mt-6 flex flex-col justify-center gap-4 sm:flex-row">
            <Link to="/services" className="inline-flex items-center justify-center rounded-sm bg-gold px-6 py-3 text-xs font-medium uppercase tracking-[0.18em] text-white transition hover:bg-gold-dark">
              View Services
            </Link>
            <Link to="/contact" className="inline-flex items-center justify-center rounded-sm border border-ivory/40 px-6 py-3 text-xs font-medium uppercase tracking-[0.18em] text-ivory transition hover:border-gold hover:text-gold">
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
