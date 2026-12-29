import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Camera, ArrowRight } from 'lucide-react';
import { api } from '../services/api';
import { SERVICE_NAMES } from '../config/business';
import { ServiceItem } from '../types';
import { LoadingState } from '../components/ui/Common';

export function ServicesPage() {
  const [selectedCategory, setSelectedCategory] = useState('All');

  const { data: services = [], isLoading } = useQuery({
    queryKey: ['services-public'],
    queryFn: async () => {
      const res = await api.get<{ success: boolean; data: ServiceItem[] }>('/services');
      return res.data.data;
    },
    retry: 1,
  });

  const displayList: Array<{
    id: string;
    title: string;
    shortDescription: string;
    category: string;
  }> =
    services.length > 0
      ? services.map((s) => ({
          id: s.id,
          title: s.title,
          shortDescription: s.shortDescription,
          category: s.category || 'Photography',
        }))
      : SERVICE_NAMES.map((name, i) => ({
          id: `official-${i}`,
          title: name,
          shortDescription: `Professional ${name.toLowerCase()} delivered with modern equipment and over three decades of experience.`,
          category: name.includes('Industry') || name.includes('Industrial') || name.includes('Automotive')
            ? 'Industrial'
            : name.includes('Wedding')
            ? 'Wedding'
            : name.includes('Corporate') || name.includes('Government')
            ? 'Corporate'
            : name.includes('Drone') || name.includes('Aerial')
            ? 'Aerial'
            : name.includes('Maternity') || name.includes('Baby') || name.includes('Birthday')
            ? 'Family'
            : 'Specialty',
        }));

  const categories = ['All', ...Array.from(new Set(displayList.map((s) => s.category)))];
  const filtered =
    selectedCategory === 'All'
      ? displayList
      : displayList.filter((s) => s.category === selectedCategory);

  return (
    <div>
      <section className="bg-dark-charcoal py-20 text-white">
        <div className="section-container">
          <p className="text-xs font-medium uppercase tracking-[0.26em] text-gold">
            Complete Visual Solutions
          </p>
          <h1 className="mt-3 font-serif text-4xl sm:text-5xl">Our Services</h1>
          <p className="mt-4 max-w-2xl text-base text-white/70">
            Wedding, pre-wedding, live videography, drone, underwater, family, corporate,
            and industrial photography — all under one roof.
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
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-sm border px-4 py-2 text-xs font-medium uppercase tracking-wider transition-colors ${
                  selectedCategory === cat
                    ? 'border-dark-charcoal bg-dark-charcoal text-white'
                    : 'border-charcoal/15 bg-white text-charcoal/75 hover:border-gold hover:text-gold'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {isLoading ? (
            <LoadingState label="Loading services..." />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((service) => (
                <div
                  key={service.id}
                  className="card-surface flex flex-col justify-between p-7 transition-shadow duration-200 hover:shadow-elevated"
                >
                  <div>
                    <div className="mb-4 flex items-center justify-between">
                      <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-gold">
                        {service.category}
                      </span>
                      <Camera className="h-4 w-4 text-gold/70" />
                    </div>
                    <h3 className="font-serif text-xl text-charcoal">{service.title}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-charcoal/70">
                      {service.shortDescription}
                    </p>
                  </div>
                  <Link
                    to={`/contact?service=${encodeURIComponent(service.title)}`}
                    className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.18em] text-charcoal transition-colors hover:text-gold"
                  >
                    Inquire Now
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
