import React from 'react';
import { Link } from 'react-router-dom';
import { Award, Globe2, Camera, ArrowRight } from 'lucide-react';
import { ABOUT_ME_PARAGRAPHS, OFFICIAL_BUSINESS } from '../config/business';

export function AboutPage() {
  const firsts = [
    'First Digital Camera in Bharuch',
    'First Jimmy Jib Crane in Bharuch',
    'First Live Video Setup in Bharuch',
    'First Drone Camera in Bharuch',
    'First Mirrorless Camera in Bharuch',
  ];

  return (
    <div>
      <section className="bg-dark-charcoal py-20 text-white">
        <div className="section-container">
          <p className="text-xs font-medium uppercase tracking-[0.26em] text-gold">
            Est. 1989 · Bharuch, Gujarat
          </p>
          <h1 className="mt-3 font-serif text-4xl sm:text-5xl">About {OFFICIAL_BUSINESS.name}</h1>
          <p className="mt-4 max-w-2xl text-base text-white/70">
            Fine Arts heritage blended with modern photography, cinema, aerial, and live
            production technology across India, Canada, and the United Kingdom.
          </p>
        </div>
      </section>

      <section className="py-20">
        <div className="section-container grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="font-serif text-3xl text-charcoal">About Me</h2>
            <div className="mt-6 space-y-5 text-base leading-relaxed text-charcoal/80">
              {ABOUT_ME_PARAGRAPHS.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link to="/services" className="btn-primary">
                Explore Services
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/contact" className="btn-outline">
                Get in Touch
              </Link>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <div className="card-surface p-8">
              <div className="flex items-center gap-3 text-gold">
                <Award className="h-5 w-5" />
                <h3 className="font-serif text-xl text-charcoal">Firsts Introduced in Bharuch</h3>
              </div>
              <ul className="mt-5 space-y-3">
                {firsts.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-3 border-b border-charcoal/10 pb-3 text-sm text-charcoal/80 last:border-0 last:pb-0"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-gold" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card-surface p-8">
              <div className="flex items-center gap-3 text-gold">
                <Globe2 className="h-5 w-5" />
                <h3 className="font-serif text-xl text-charcoal">Operating Locations</h3>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {OFFICIAL_BUSINESS.locations.map((loc) => (
                  <span
                    key={loc}
                    className="rounded-sm border border-gold/30 bg-beige/60 px-3 py-1.5 text-xs font-medium uppercase tracking-wider text-charcoal"
                  >
                    {loc}
                  </span>
                ))}
              </div>
            </div>

            <div className="card-surface p-8">
              <div className="flex items-center gap-3 text-gold">
                <Camera className="h-5 w-5" />
                <h3 className="font-serif text-xl text-charcoal">Studio Address</h3>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-charcoal/75">
                {OFFICIAL_BUSINESS.address}
              </p>
              <a
                href={OFFICIAL_BUSINESS.googleMaps}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-widest text-gold hover:text-gold-dark"
              >
                Open in Google Maps
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
