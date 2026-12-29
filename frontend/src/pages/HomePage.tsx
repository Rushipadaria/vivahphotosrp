import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Camera,
  Globe2,
  Award,
  Sparkles,
  Phone,
  MapPin,
} from 'lucide-react';
import { api, resolveApiUrl } from '../services/api';
import { OFFICIAL_BUSINESS, ABOUT_ME_PARAGRAPHS } from '../config/business';
import { PortfolioItem, ServiceItem, TestimonialItem, YouTubeVideoItem } from '../types';

export function HomePage() {
  const { data: cmsData } = useQuery({
    queryKey: ['cms-public'],
    queryFn: async () => {
      const res = await api.get<{
        success: boolean;
        data: {
          sections: Record<string, { title: string; content: Record<string, string> }>;
          testimonials: TestimonialItem[];
        };
      }>('/cms/public');
      return res.data.data;
    },
    retry: 1,
  });

  const { data: services = [] } = useQuery({
    queryKey: ['services-public'],
    queryFn: async () => {
      const res = await api.get<{ success: boolean; data: ServiceItem[] }>('/services');
      return res.data.data;
    },
    retry: 1,
  });

  const { data: portfolio = [] } = useQuery({
    queryKey: ['portfolio-featured'],
    queryFn: async () => {
      const res = await api.get<{ success: boolean; data: PortfolioItem[] }>(
        '/portfolio?featured=true'
      );
      return res.data.data;
    },
    retry: 1,
  });

  const { data: videos = [] } = useQuery({
    queryKey: ['youtube-featured'],
    queryFn: async () => {
      const res = await api.get<{ success: boolean; data: YouTubeVideoItem[] }>(
        '/youtube?featured=true'
      );
      return res.data.data;
    },
    retry: 1,
  });

  const heroTitle =
    cmsData?.sections?.hero?.content?.heading || OFFICIAL_BUSINESS.name;
  const heroSubtitle =
    cmsData?.sections?.hero?.content?.tagline || OFFICIAL_BUSINESS.tagline;
  const heroIntro =
    cmsData?.sections?.hero?.content?.description ||
    'Fine Arts graduate & professional photographer since 1989. Crafting timeless wedding stories, live productions, and industrial visuals across India, Canada, and the United Kingdom.';

  const testimonials = cmsData?.testimonials ?? [];

  return (
    <div>
      {/* Hero Section */}
      <section className="relative flex min-h-[84vh] items-center overflow-hidden bg-dark-charcoal text-white">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 25% 25%, #A88B62 0%, transparent 55%), radial-gradient(circle at 80% 75%, #E8DFD2 0%, transparent 50%)',
          }}
        />
        <div className="section-container relative z-10 py-24">
          <div className="max-w-3xl">
            <div className="mb-6 inline-flex items-center gap-2 border border-gold/40 bg-dark-charcoal/50 px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.26em] text-gold">
              <Award className="h-3.5 w-3.5" />
              <span>Photography Excellence Since 1989</span>
            </div>
            <h1 className="font-serif text-4xl font-medium leading-[1.12] tracking-wide text-white sm:text-6xl lg:text-7xl">
              {heroTitle}
            </h1>
            <p className="mt-4 font-serif text-xl italic text-gold sm:text-2xl">
              {heroSubtitle}
            </p>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg">
              {heroIntro}
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link to="/contact" className="btn-gold">
                Book Your Event
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/portfolio"
                className="inline-flex items-center justify-center gap-2 rounded-sm border border-white/30 px-6 py-3 text-sm font-medium tracking-wide text-white transition-colors hover:border-gold hover:text-gold"
              >
                Explore Portfolio
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Introduction & Legacy Bar */}
      <section className="border-b border-charcoal/10 bg-white py-14">
        <div className="section-container grid gap-8 md:grid-cols-3">
          <div className="flex items-start gap-4">
            <Camera className="mt-1 h-6 w-6 shrink-0 text-gold" />
            <div>
              <h3 className="font-serif text-xl text-charcoal">Since 1989</h3>
              <p className="mt-1 text-sm leading-relaxed text-charcoal/65">
                Over three decades of expertise from classic film rolls to mirrorless,
                drones, Jimmy Jib cranes, and live multi-camera setups.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <Globe2 className="mt-1 h-6 w-6 shrink-0 text-gold" />
            <div>
              <h3 className="font-serif text-xl text-charcoal">Global Presence</h3>
              <p className="mt-1 text-sm leading-relaxed text-charcoal/65">
                Available for weddings, corporate assignments, and industrial shoots
                across India, Canada, and the United Kingdom.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <Sparkles className="mt-1 h-6 w-6 shrink-0 text-gold" />
            <div>
              <h3 className="font-serif text-xl text-charcoal">Private Client Portal</h3>
              <p className="mt-1 text-sm leading-relaxed text-charcoal/65">
                Dedicated private galleries for every client to review photographs,
                submit selections, and download full-resolution albums.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Portfolio (Only approved DB items) */}
      <section className="py-24">
        <div className="section-container">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.26em] text-gold">
                Curated Collection
              </p>
              <h2 className="mt-2 font-serif text-3xl text-charcoal sm:text-4xl">
                Featured Portfolio
              </h2>
            </div>
            <Link
              to="/portfolio"
              className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.18em] text-charcoal transition-colors hover:text-gold"
            >
              View Full Gallery
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {portfolio.length > 0 ? (
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {portfolio.slice(0, 6).map((item) => (
                <Link
                  key={item.id}
                  to="/portfolio"
                  className="group overflow-hidden rounded-sm border border-charcoal/10 bg-white shadow-card"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-beige">
                    <img
                      src={resolveApiUrl(item.thumbnailUrl)}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-5">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-gold">
                      {item.category}
                    </p>
                    <h3 className="mt-1 font-serif text-xl text-charcoal">{item.title}</h3>
                    {item.location && (
                      <p className="mt-1 text-xs text-charcoal/55">{item.location}</p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="mt-10 rounded-sm border border-dashed border-charcoal/20 bg-white/70 p-12 text-center">
              <Camera className="mx-auto h-8 w-8 text-gold/70" />
              <p className="mt-3 font-serif text-xl text-charcoal">
                Featured galleries are curated in our Studio CMS
              </p>
              <p className="mt-2 text-sm text-charcoal/60">
                Approved portfolio photography uploaded by the administrator appears here automatically.
              </p>
              <Link to="/portfolio" className="btn-outline mt-6 text-xs uppercase tracking-widest">
                Visit Portfolio Page
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Services Preview */}
      <section className="bg-beige/60 py-24">
        <div className="section-container">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.26em] text-gold">
                Under One Roof
              </p>
              <h2 className="mt-2 font-serif text-3xl text-charcoal sm:text-4xl">
                Photography & Film Services
              </h2>
            </div>
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.18em] text-charcoal transition-colors hover:text-gold"
            >
              All Services
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {(services.length > 0
              ? services.slice(0, 6)
              : [
                  { id: '1', title: 'Wedding Photography', category: 'Wedding', shortDescription: 'Timeless editorial and candid wedding coverage capturing every ritual and emotion.' },
                  { id: '2', title: 'Pre-Wedding Photography', category: 'Wedding', shortDescription: 'Creative couple storytelling across scenic destinations in India, Canada, and the UK.' },
                  { id: '3', title: 'Cinematic Wedding Films', category: 'Wedding', shortDescription: 'Emotion-driven wedding films crafted with cinema cameras and thoughtful sound design.' },
                  { id: '4', title: 'Live Videography & Live Streaming', category: 'Live', shortDescription: 'In-house multi-camera live video production setup with professional cables and streaming.' },
                  { id: '5', title: 'Industrial Photography', category: 'Industrial', shortDescription: 'Precision visuals for chemical, manufacturing, trading, and automotive industries.' },
                  { id: '6', title: 'Drone & Aerial Photography', category: 'Aerial', shortDescription: 'Licensed aerial stills and sweeping drone perspectives for events and sites.' },
                ]
            ).map((service) => (
              <div
                key={service.id}
                className="card-surface p-7 transition-shadow duration-300 hover:shadow-elevated"
              >
                <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-gold">
                  {service.category || 'Photography'}
                </p>
                <h3 className="mt-2 font-serif text-xl text-charcoal">{service.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-charcoal/65">
                  {service.shortDescription}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="py-24">
        <div className="section-container grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="rounded-sm border border-gold/30 bg-dark-charcoal p-10 text-white">
              <p className="text-[11px] uppercase tracking-[0.28em] text-gold">
                Fine Arts Graduate · 1989
              </p>
              <h2 className="mt-3 font-serif text-3xl leading-snug text-white">
                Pioneering Photography Innovation in Bharuch
              </h2>
              <ul className="mt-8 space-y-3 text-sm text-white/80">
                <li className="border-b border-white/10 pb-2.5">First Digital Camera in Bharuch</li>
                <li className="border-b border-white/10 pb-2.5">First Jimmy Jib Crane</li>
                <li className="border-b border-white/10 pb-2.5">First Live Video Setup</li>
                <li className="border-b border-white/10 pb-2.5">First Drone Camera</li>
                <li>First Mirrorless Camera</li>
              </ul>
            </div>
          </div>
          <div className="lg:col-span-7">
            <p className="text-xs font-medium uppercase tracking-[0.26em] text-gold">
              About Me
            </p>
            <h2 className="mt-2 font-serif text-3xl text-charcoal sm:text-4xl">
              Craftsmanship Built Over Three Decades
            </h2>
            <p className="mt-6 text-base leading-relaxed text-charcoal/75">
              {ABOUT_ME_PARAGRAPHS[0]}
            </p>
            <p className="mt-4 text-base leading-relaxed text-charcoal/75">
              {ABOUT_ME_PARAGRAPHS[3]}
            </p>
            <Link to="/about" className="btn-outline mt-8">
              Read Our Story
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Operating Locations */}
      <section className="bg-dark-charcoal py-20 text-white">
        <div className="section-container text-center">
          <p className="text-xs font-medium uppercase tracking-[0.26em] text-gold">
            Our Work Worldwide
          </p>
          <h2 className="mt-2 font-serif text-3xl text-white sm:text-4xl">
            Serving Families & Industries Across Three Countries
          </h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {OFFICIAL_BUSINESS.locations.map((country) => (
              <div
                key={country}
                className="rounded-sm border border-white/10 bg-white/5 p-8 backdrop-blur-sm"
              >
                <MapPin className="mx-auto h-6 w-6 text-gold" />
                <h3 className="mt-4 font-serif text-2xl text-white">{country}</h3>
                <p className="mt-2 text-sm text-white/60">
                  Weddings · Pre-Weddings · Corporate · Industrial Assignments
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured YouTube Videos */}
      {videos.length > 0 && (
        <section className="py-24">
          <div className="section-container">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.26em] text-gold">
                  Motion & Stories
                </p>
                <h2 className="mt-2 font-serif text-3xl text-charcoal sm:text-4xl">
                  Featured Films
                </h2>
              </div>
              <Link
                to="/videos"
                className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.18em] text-charcoal hover:text-gold"
              >
                All Videos
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="mt-12 grid gap-8 md:grid-cols-2">
              {videos.slice(0, 2).map((video) => (
                <div key={video.id} className="card-surface overflow-hidden">
                  <div className="aspect-video bg-dark-charcoal">
                    <iframe
                      className="h-full w-full"
                      src={`https://www.youtube.com/embed/${video.videoId}`}
                      title={video.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                  <div className="p-5">
                    <h3 className="font-serif text-xl text-charcoal">{video.title}</h3>
                    {video.description && (
                      <p className="mt-1 text-sm text-charcoal/65">{video.description}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Testimonials (real DB records only) */}
      {testimonials.length > 0 && (
        <section className="bg-beige/50 py-24">
          <div className="section-container">
            <div className="text-center">
              <p className="text-xs font-medium uppercase tracking-[0.26em] text-gold">
                Kind Words
              </p>
              <h2 className="mt-2 font-serif text-3xl text-charcoal sm:text-4xl">
                Client Testimonials
              </h2>
            </div>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {testimonials.map((t) => (
                <div key={t.id} className="card-surface flex flex-col justify-between p-8">
                  <p className="font-serif text-lg italic leading-relaxed text-charcoal/85">
                    “{t.quote}”
                  </p>
                  <div className="mt-6 border-t border-charcoal/10 pt-4">
                    <p className="font-medium text-charcoal">{t.clientName}</p>
                    <p className="text-xs text-charcoal/55">
                      {[t.eventType, t.location].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA Section */}
      <section className="border-t border-charcoal/10 bg-white py-20">
        <div className="section-container flex flex-col items-center justify-between gap-8 text-center lg:flex-row lg:text-left">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.26em] text-gold">
              Reserve Your Date
            </p>
            <h2 className="mt-2 font-serif text-3xl text-charcoal sm:text-4xl">
              Let Us Capture Your Next Celebration
            </h2>
            <p className="mt-2 text-sm text-charcoal/65">
              Reach us directly on WhatsApp or visit our studio in Old Town, Bharuch.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/contact" className="btn-primary">
              Send an Inquiry
            </Link>
            <a href={`tel:${OFFICIAL_BUSINESS.phone}`} className="btn-outline">
              <Phone className="h-4 w-4" />
              {OFFICIAL_BUSINESS.phone}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
