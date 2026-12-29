import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X, Phone, Mail, Instagram, Youtube, MapPin } from 'lucide-react';
import { OFFICIAL_BUSINESS } from '../config/business';

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/services', label: 'Services' },
  { to: '/portfolio', label: 'Portfolio' },
  { to: '/videos', label: 'Films' },
  { to: '/contact', label: 'Contact' },
];

export function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-charcoal">
      <header className="sticky top-0 z-40 border-b border-charcoal/10 bg-ivory/95 backdrop-blur-md">
        <div className="section-container flex h-20 items-center justify-between">
          <Link to="/" className="group flex flex-col">
            <span className="font-serif text-xl font-semibold tracking-wide text-charcoal transition-colors group-hover:text-gold sm:text-2xl">
              Vivah Photos
            </span>
            <span className="text-[10px] font-medium uppercase tracking-[0.28em] text-gold">
              Bharuch · Est. 1989
            </span>
          </Link>

          <nav className="hidden items-center gap-7 lg:flex">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `text-xs font-medium uppercase tracking-[0.18em] transition-colors ${
                    isActive ? 'text-gold' : 'text-charcoal/80 hover:text-gold'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            <Link
              to="/client/login"
              className="rounded-sm border border-charcoal/20 px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-charcoal transition-colors hover:border-gold hover:text-gold"
            >
              Client Portal
            </Link>
            <Link
              to="/admin/login"
              className="rounded-sm bg-dark-charcoal px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-gold"
            >
              Admin
            </Link>
          </div>

          <button
            type="button"
            className="rounded-sm p-2 text-charcoal lg:hidden"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-charcoal/10 bg-ivory px-6 py-5 lg:hidden">
            <div className="flex flex-col gap-4">
              {navLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `text-sm font-medium uppercase tracking-[0.16em] ${
                      isActive ? 'text-gold' : 'text-charcoal/80'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              <div className="mt-2 flex flex-col gap-2 border-t border-charcoal/10 pt-4">
                <Link
                  to="/client/login"
                  onClick={() => setMenuOpen(false)}
                  className="btn-outline w-full text-center text-xs uppercase tracking-widest"
                >
                  Client Portal
                </Link>
                <Link
                  to="/admin/login"
                  onClick={() => setMenuOpen(false)}
                  className="btn-primary w-full text-center text-xs uppercase tracking-widest"
                >
                  Admin Login
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-dark-charcoal text-white/85">
        <div className="section-container py-16">
          <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-2">
              <h3 className="font-serif text-2xl font-medium text-white">
                {OFFICIAL_BUSINESS.name}
              </h3>
              <p className="mt-1 text-xs uppercase tracking-[0.26em] text-gold">
                {OFFICIAL_BUSINESS.tagline}
              </p>
              <p className="mt-5 max-w-md text-sm leading-relaxed text-white/65">
                Professional photography and live videography studio serving weddings,
                families, and industries since 1989 across India, Canada, and the United
                Kingdom.
              </p>
              <div className="mt-6 flex items-center gap-3">
                <a
                  href={OFFICIAL_BUSINESS.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-white/15 text-white/80 transition-colors hover:border-gold hover:text-gold"
                  aria-label="Instagram"
                >
                  <Instagram className="h-4 w-4" />
                </a>
                <a
                  href={OFFICIAL_BUSINESS.youtube}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-white/15 text-white/80 transition-colors hover:border-gold hover:text-gold"
                  aria-label="YouTube"
                >
                  <Youtube className="h-4 w-4" />
                </a>
                <a
                  href={OFFICIAL_BUSINESS.googleMaps}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-white/15 text-white/80 transition-colors hover:border-gold hover:text-gold"
                  aria-label="Google Maps"
                >
                  <MapPin className="h-4 w-4" />
                </a>
              </div>
            </div>

            <div>
              <h4 className="mb-4 text-xs font-medium uppercase tracking-[0.2em] text-gold">
                Studio Links
              </h4>
              <ul className="space-y-2.5 text-sm text-white/70">
                {navLinks.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="transition-colors hover:text-white">
                      {l.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link to="/client/login" className="transition-colors hover:text-white">
                    Client Portal
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="mb-4 text-xs font-medium uppercase tracking-[0.2em] text-gold">
                Contact Studio
              </h4>
              <div className="space-y-3 text-sm text-white/70">
                <a
                  href={`tel:${OFFICIAL_BUSINESS.phone}`}
                  className="flex items-center gap-2.5 hover:text-white"
                >
                  <Phone className="h-4 w-4 shrink-0 text-gold" />
                  <span>{OFFICIAL_BUSINESS.phone}</span>
                </a>
                <a
                  href={`mailto:${OFFICIAL_BUSINESS.email}`}
                  className="flex items-center gap-2.5 hover:text-white"
                >
                  <Mail className="h-4 w-4 shrink-0 text-gold" />
                  <span className="break-all">{OFFICIAL_BUSINESS.email}</span>
                </a>
                <a
                  href={OFFICIAL_BUSINESS.googleMaps}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-start gap-2.5 hover:text-white"
                >
                  <MapPin className="mt-1 h-4 w-4 shrink-0 text-gold" />
                  <span>{OFFICIAL_BUSINESS.address}</span>
                </a>
              </div>
            </div>
          </div>

          <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-white/50 sm:flex-row">
            <p>
              © {new Date().getFullYear()} {OFFICIAL_BUSINESS.name}. All rights reserved.
            </p>
            <p>Serving India · Canada · United Kingdom</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
