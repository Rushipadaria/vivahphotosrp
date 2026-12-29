import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X, ChevronLeft, ChevronRight, Camera } from 'lucide-react';
import { api, resolveApiUrl } from '../services/api';
import { PORTFOLIO_CATEGORIES } from '../config/business';
import { PortfolioItem } from '../types';
import { EmptyState, LoadingState } from '../components/ui/Common';

export function PortfolioPage() {
  const [category, setCategory] = useState('All');
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['portfolio-public', category],
    queryFn: async () => {
      const qs = category === 'All' ? '' : `?category=${encodeURIComponent(category)}`;
      const res = await api.get<{ success: boolean; data: PortfolioItem[] }>(`/portfolio${qs}`);
      return res.data.data;
    },
    retry: 1,
  });

  const categories = ['All', ...PORTFOLIO_CATEGORIES];
  const activeItem = viewerIndex !== null ? items[viewerIndex] : null;

  return (
    <div>
      <section className="bg-dark-charcoal py-20 text-white">
        <div className="section-container">
          <p className="text-xs font-medium uppercase tracking-[0.26em] text-gold">
            Approved Studio Works
          </p>
          <h1 className="mt-3 font-serif text-4xl sm:text-5xl">Portfolio Gallery</h1>
          <p className="mt-4 max-w-2xl text-base text-white/70">
            Browse curated photography across weddings, pre-weddings, industrial,
            corporate, maternity, baby, birthday, and commercial assignments.
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="section-container">
          <div className="mb-10 flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setViewerIndex(null);
                }}
                className={`rounded-sm border px-4 py-2 text-xs font-medium uppercase tracking-wider transition-colors ${
                  category === cat
                    ? 'border-dark-charcoal bg-dark-charcoal text-white'
                    : 'border-charcoal/15 bg-white text-charcoal/75 hover:border-gold hover:text-gold'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {isLoading ? (
            <LoadingState label="Loading portfolio gallery..." />
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Camera className="h-10 w-10" />}
              title="No published photographs in this category yet"
              description="Only administrator-approved portfolio images are displayed publicly. Upload and approve images from the Admin Dashboard."
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setViewerIndex(idx)}
                  className="group overflow-hidden rounded-sm border border-charcoal/10 bg-white text-left shadow-card transition-shadow hover:shadow-elevated"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-beige">
                    <img
                      src={resolveApiUrl(item.thumbnailUrl)}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4">
                    <p className="text-[11px] uppercase tracking-[0.18em] text-gold">
                      {item.category}
                    </p>
                    <h3 className="mt-1 font-serif text-lg text-charcoal">{item.title}</h3>
                    {item.location && (
                      <p className="mt-0.5 text-xs text-charcoal/55">{item.location}</p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {activeItem && viewerIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
          <button
            type="button"
            onClick={() => setViewerIndex(null)}
            className="absolute right-5 top-5 rounded-sm bg-white/10 p-2 text-white hover:bg-white/20"
            aria-label="Close viewer"
          >
            <X className="h-6 w-6" />
          </button>

          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setViewerIndex((viewerIndex - 1 + items.length) % items.length)
                }
                className="absolute left-4 rounded-sm bg-white/10 p-3 text-white hover:bg-white/20"
                aria-label="Previous image"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={() => setViewerIndex((viewerIndex + 1) % items.length)}
                className="absolute right-4 rounded-sm bg-white/10 p-3 text-white hover:bg-white/20"
                aria-label="Next image"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <div className="max-h-[90vh] max-w-5xl text-center">
            <img
              src={resolveApiUrl(activeItem.imageUrl)}
              alt={activeItem.title}
              className="mx-auto max-h-[78vh] rounded-sm object-contain"
            />
            <div className="mt-4 text-white">
              <p className="text-xs uppercase tracking-[0.2em] text-gold">
                {activeItem.category}
              </p>
              <h3 className="mt-1 font-serif text-2xl">{activeItem.title}</h3>
              {activeItem.description && (
                <p className="mt-1 text-sm text-white/70">{activeItem.description}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
