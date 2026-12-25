import { useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';

interface Category {
  id: number;
  name: string;
}

interface PortfolioItem {
  id: number;
  title: string;
  category: string;
  location: string;
  description: string;
  image_url: string;
  thumbnail_url: string;
}

export function PortfolioPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    apiRequest<Category[]>('/public/portfolio/categories').then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const query =
      activeCategory === 'All' ? '' : `?category=${encodeURIComponent(activeCategory)}`;
    apiRequest<PortfolioItem[]>(`/public/portfolio${query}`)
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [activeCategory]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') setLightboxIdx((i) => (i === null ? null : (i + 1) % items.length));
      if (e.key === 'ArrowLeft')
        setLightboxIdx((i) => (i === null ? null : (i - 1 + items.length) % items.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, items.length]);

  const currentItem = lightboxIdx !== null ? items[lightboxIdx] : null;

  return (
    <div>
      <section className="border-b border-beige bg-white/70 py-16 text-center sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <p className="section-eyebrow">Our Work</p>
          <h1 className="section-heading mt-2">Photography Portfolio</h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-charcoal/70 sm:text-base">
            Curated photography approved by Vivah Photos Bharuch across weddings, portraits, corporate, and industrial assignments.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {/* Category Filters */}
        <div className="mb-10 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory('All')}
            className={`rounded-sm border px-4 py-2 text-xs uppercase tracking-[0.14em] transition ${
              activeCategory === 'All'
                ? 'border-dark bg-dark text-ivory'
                : 'border-beige bg-white text-charcoal/80 hover:border-gold'
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.name)}
              className={`rounded-sm border px-4 py-2 text-xs uppercase tracking-[0.14em] transition ${
                activeCategory === cat.name
                  ? 'border-dark bg-dark text-ivory'
                  : 'border-beige bg-white text-charcoal/80 hover:border-gold'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingState message="Loading portfolio" />
        ) : items.length === 0 ? (
          <EmptyState
            title="No Approved Works in This Category Yet"
            description="Only genuine work uploaded and approved by the studio administrator is displayed in the public portfolio."
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLightboxIdx(idx)}
                className="group overflow-hidden rounded-sm border border-beige bg-white text-left shadow-card transition hover:shadow-soft"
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
                  <h2 className="mt-1 font-serif text-xl font-medium text-dark">{item.title}</h2>
                  {item.location && <p className="mt-0.5 text-xs text-charcoal/60">{item.location}</p>}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Lightbox */}
      {currentItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark/95 p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            className="absolute right-5 top-5 text-ivory/80 hover:text-gold"
            onClick={() => setLightboxIdx(null)}
            aria-label="Close"
          >
            <X className="h-7 w-7" />
          </button>
          {items.length > 1 && (
            <>
              <button
                type="button"
                className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-ivory/10 p-2 text-ivory hover:bg-ivory/25"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((i) => (i === null ? null : (i - 1 + items.length) % items.length));
                }}
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-ivory/10 p-2 text-ivory hover:bg-ivory/25"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((i) => (i === null ? null : (i + 1) % items.length));
                }}
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}
          <div className="max-h-[90vh] max-w-5xl text-center" onClick={(e) => e.stopPropagation()}>
            <img
              src={resolveMediaUrl(currentItem.image_url)}
              alt={currentItem.title}
              className="mx-auto max-h-[78vh] w-auto rounded-sm object-contain"
            />
            <div className="mt-4 text-ivory">
              <p className="text-[11px] uppercase tracking-[0.2em] text-gold">{currentItem.category}</p>
              <p className="font-serif text-2xl">{currentItem.title}</p>
              {currentItem.description && (
                <p className="mt-1 text-sm text-ivory/70">{currentItem.description}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
