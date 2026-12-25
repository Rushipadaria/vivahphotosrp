import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Camera, Globe, Play, Quote, Star } from 'lucide-react';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { OFFICIAL_INFO } from '../services/constants';
import { EmptyState } from '../components/EmptyState';

interface ServiceItem {
  id: number;
  name: string;
  category: string;
  short_description: string;
}

interface PortfolioItem {
  id: number;
  title: string;
  category: string;
  location: string;
  thumbnail_url: string;
  image_url: string;
}

interface VideoItem {
  id: number;
  title: string;
  description: string;
  youtube_video_id: string;
  thumbnail_url: string;
}

interface TestimonialItem {
  id: number;
  client_name: string;
  event_type: string;
  location: string;
  quote: string;
  rating?: number;
}

export function HomePage() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);

  useEffect(() => {
    apiRequest<Record<string, string>>('/public/settings').then(setSettings).catch(() => {});
    apiRequest<ServiceItem[]>('/public/services').then(setServices).catch(() => {});
    apiRequest<PortfolioItem[]>('/public/portfolio?featured_only=true')
      .then((items) => {
        if (items.length > 0) setPortfolio(items.slice(0, 6));
        else {
          apiRequest<PortfolioItem[]>('/public/portfolio')
            .then((all) => setPortfolio(all.slice(0, 6)))
            .catch(() => {});
        }
      })
      .catch(() => {});
    apiRequest<VideoItem[]>('/public/videos?featured_only=true')
      .then((items) => {
        if (items.length > 0) setVideos(items.slice(0, 3));
        else {
          apiRequest<VideoItem[]>('/public/videos')
            .then((all) => setVideos(all.slice(0, 3)))
            .catch(() => {});
        }
      })
      .catch(() => {});
    apiRequest<TestimonialItem[]>('/public/testimonials').then(setTestimonials).catch(() => {});
  }, []);

  const heroBanner = settings.hero_banner_url ? resolveMediaUrl(settings.hero_banner_url) : '';
  const heroIntro =
    settings.hero_intro ||
    'Professional photography and live videography studio established in 1989 in Bharuch, serving India, Canada, and the United Kingdom.';

  return (
    <div>
      {/* Hero Section */}
      <section className="relative flex min-h-[78vh] items-center overflow-hidden bg-dark text-ivory">
        {heroBanner ? (
          <img
            src={heroBanner}
            alt={OFFICIAL_INFO.businessName}
            className="absolute inset-0 h-full w-full object-cover opacity-50"
          />
        ) : (
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 30%, #A88B62 0%, transparent 45%), radial-gradient(circle at 80% 70%, #E8DFD2 0%, transparent 40%)',
            }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-dark/65 via-dark/55 to-dark/80" />

        <div className="relative mx-auto max-w-5xl px-4 py-24 text-center sm:px-6 lg:px-8 fade-in">
          <p className="text-xs font-medium uppercase tracking-[0.35em] text-gold">
            Established 1989 • Bharuch, Gujarat
          </p>
          <h1 className="mt-5 font-serif text-5xl font-medium tracking-wide text-ivory sm:text-6xl lg:text-7xl">
            {settings.business_name || OFFICIAL_INFO.businessName}
          </h1>
          <p className="mt-4 font-serif text-xl italic text-beige sm:text-2xl">
            {settings.tagline || OFFICIAL_INFO.tagline}
          </p>
          <p className="mx-auto mt-6 max-w-2xl text-sm leading-relaxed text-ivory/80 sm:text-base">
            {heroIntro}
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              to="/portfolio"
              className="inline-flex items-center gap-2 rounded-sm bg-gold px-7 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-white transition hover:bg-gold-dark"
            >
              Explore Portfolio <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-sm border border-ivory/40 px-7 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-ivory transition hover:border-gold hover:text-gold"
            >
              Book a Consultation
            </Link>
          </div>
          <div className="mt-12 flex items-center justify-center gap-2 text-[11px] uppercase tracking-[0.28em] text-ivory/65">
            <Globe className="h-3.5 w-3.5 text-gold" />
            <span>India &nbsp;|&nbsp; Canada &nbsp;|&nbsp; United Kingdom</span>
          </div>
        </div>
      </section>

      {/* Featured Portfolio */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 border-b border-beige pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="section-eyebrow">Selected Works</p>
            <h2 className="section-heading mt-2">Featured Portfolio</h2>
          </div>
          <Link to="/portfolio" className="btn-secondary">
            View Full Portfolio <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-10">
          {portfolio.length === 0 ? (
            <EmptyState
              title="Portfolio Gallery Coming Soon"
              description="Approved portfolio photographs uploaded by the studio administrator will appear here automatically."
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {portfolio.map((item) => (
                <Link
                  key={item.id}
                  to="/portfolio"
                  className="group overflow-hidden rounded-sm border border-beige bg-white shadow-card transition hover:shadow-soft"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-beige/40">
                    <img
                      src={resolveMediaUrl(item.thumbnail_url || item.image_url)}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4">
                    <p className="text-[11px] uppercase tracking-[0.18em] text-gold">{item.category}</p>
                    <h3 className="mt-1 font-serif text-xl font-medium text-dark">{item.title}</h3>
                    {item.location && <p className="mt-0.5 text-xs text-charcoal/60">{item.location}</p>}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Services Preview */}
      <section className="border-y border-beige/80 bg-white/70">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="section-eyebrow">What We Offer</p>
            <h2 className="section-heading mt-2">Our Photography Services</h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-charcoal/70">
              From weddings and portraits to industrial, chemical, manufacturing, automotive, aerial, and live videography production — all under one roof.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.slice(0, 6).map((svc) => (
              <div key={svc.id} className="card-elegant p-6 transition hover:border-gold/60">
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-sm bg-beige/60 text-gold">
                  <Camera className="h-4 w-4" />
                </div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-gold">{svc.category}</p>
                <h3 className="mt-1 font-serif text-2xl font-medium text-dark">{svc.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-charcoal/70">{svc.short_description}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link to="/services" className="btn-secondary">
              Explore All {services.length || 22} Services <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* About Us Intro */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="section-eyebrow">Our Legacy</p>
            <h2 className="section-heading mt-2">Professional Photography Since 1989</h2>
            <p className="mt-5 text-sm leading-relaxed text-charcoal/75 sm:text-base">
              I have been a professional photographer since 1989. I graduated with a degree in Fine Arts in the same year and subsequently started my own business in Bharuch, a small town in Gujarat.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-charcoal/75 sm:text-base">
              I introduced various firsts in Bharuch, such as the first digital camera, the first Jimmy Jib crane, the first live video setup, the first drone camera, and the first mirrorless camera.
            </p>
            <Link to="/about" className="btn-primary mt-8">
              Read Our Story <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="card-elegant p-8 sm:p-10 bg-dark text-ivory">
            <p className="text-xs uppercase tracking-[0.28em] text-gold">Our Reach</p>
            <h3 className="mt-2 font-serif text-3xl font-medium">
              Our Work — Global Presence
            </h3>
            <p className="mt-3 text-sm text-ivory/75">
              Working as a freelance photographer across three countries for weddings, portraits, corporate, government, and industrial assignments.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {OFFICIAL_INFO.locations.map((loc) => (
                <div key={loc} className="rounded-sm border border-ivory/15 bg-ivory/5 p-4 text-center">
                  <Globe className="mx-auto h-5 w-5 text-gold" />
                  <p className="mt-2 font-serif text-xl text-ivory">{loc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Featured YouTube Videos */}
      <section className="border-t border-beige/80 bg-white/70">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 border-b border-beige pb-6 sm:flex-row sm:items-end">
            <div>
              <p className="section-eyebrow">Motion & Films</p>
              <h2 className="section-heading mt-2">Featured YouTube Videos</h2>
            </div>
            <Link to="/videos" className="btn-secondary">
              View Video Gallery <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-10">
            {videos.length === 0 ? (
              <EmptyState
                icon={<Play className="h-5 w-5" />}
                title="Video Gallery Ready"
                description="YouTube videos added through the Admin Dashboard will be embedded and featured here automatically."
              />
            ) : (
              <div className="grid gap-6 md:grid-cols-3">
                {videos.map((v) => (
                  <Link
                    key={v.id}
                    to="/videos"
                    className="group overflow-hidden rounded-sm border border-beige bg-white shadow-card transition hover:shadow-soft"
                  >
                    <div className="relative aspect-video overflow-hidden bg-dark">
                      <img
                        src={v.thumbnail_url}
                        alt={v.title}
                        className="h-full w-full object-cover opacity-90 transition duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-dark/25">
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ivory/90 text-dark shadow">
                          <Play className="h-5 w-5 ml-0.5" />
                        </span>
                      </div>
                    </div>
                    <div className="p-4">
                      <h3 className="font-serif text-xl font-medium text-dark">{v.title}</h3>
                      {v.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-charcoal/65">{v.description}</p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Testimonials (only real testimonials added by admin) */}
      {testimonials.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="section-eyebrow">Client Words</p>
            <h2 className="section-heading mt-2">Client Testimonials</h2>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {testimonials.map((t) => (
              <div key={t.id} className="card-elegant p-6">
                <Quote className="h-6 w-6 text-gold/70" />
                <p className="mt-4 text-sm italic leading-relaxed text-charcoal/80">“{t.quote}”</p>
                {t.rating && (
                  <div className="mt-4 flex gap-0.5 text-gold">
                    {Array.from({ length: t.rating }).map((_, idx) => (
                      <Star key={idx} className="h-3.5 w-3.5 fill-gold" />
                    ))}
                  </div>
                )}
                <div className="mt-4 border-t border-beige pt-3">
                  <p className="font-serif text-lg font-medium text-dark">{t.client_name}</p>
                  <p className="text-xs text-charcoal/60">
                    {[t.event_type, t.location].filter(Boolean).join(' • ')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* CTA Section */}
      <section className="bg-beige/55 border-t border-beige">
        <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 lg:px-8">
          <p className="section-eyebrow">Inquiries & Bookings</p>
          <h2 className="section-heading mt-2">Let Us Capture Your Next Story</h2>
          <p className="mx-auto mt-4 max-w-xl text-sm text-charcoal/75">
            Available for weddings, pre-weddings, live videography, corporate events, and industrial photography across India, Canada, and the United Kingdom.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link to="/contact" className="btn-primary">
              Send an Inquiry
            </Link>
            <a href={`tel:${OFFICIAL_INFO.phoneTel}`} className="btn-secondary">
              Call {OFFICIAL_INFO.phone}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
