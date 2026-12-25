import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera } from 'lucide-react';
import { apiRequest } from '../services/api';
import { LoadingState } from '../components/LoadingState';

interface ServiceItem {
  id: number;
  name: string;
  category: string;
  short_description: string;
  description: string;
}

export function ServicesPage() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');

  useEffect(() => {
    apiRequest<ServiceItem[]>('/public/services')
      .then(setServices)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const categories = ['All', ...Array.from(new Set(services.map((s) => s.category)))];
  const filtered =
    activeCategory === 'All' ? services : services.filter((s) => s.category === activeCategory);

  return (
    <div>
      <section className="border-b border-beige bg-white/70 py-16 text-center sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <p className="section-eyebrow">All Under One Roof</p>
          <h1 className="section-heading mt-2">Our Photography Services</h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-charcoal/70 sm:text-base">
            Comprehensive wedding, portrait, aerial, underwater, live streaming, corporate, government, and industrial photography across India, Canada, and the United Kingdom.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {/* Category Filters */}
        <div className="mb-10 flex flex-wrap justify-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`rounded-sm border px-4 py-2 text-xs uppercase tracking-[0.16em] transition ${
                activeCategory === cat
                  ? 'border-dark bg-dark text-ivory'
                  : 'border-beige bg-white text-charcoal/80 hover:border-gold'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingState message="Loading services" />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((svc) => (
              <div key={svc.id} className="card-elegant flex flex-col p-6 transition hover:border-gold/70 hover:shadow-soft">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-sm bg-beige/60 text-gold">
                  <Camera className="h-4 w-4" />
                </div>
                <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-gold">
                  {svc.category}
                </p>
                <h2 className="mt-1 font-serif text-2xl font-medium text-dark">{svc.name}</h2>
                <p className="mt-2.5 flex-1 text-sm leading-relaxed text-charcoal/70">
                  {svc.description || svc.short_description}
                </p>
                <div className="mt-5 border-t border-beige/70 pt-3">
                  <Link
                    to={`/contact?service=${encodeURIComponent(svc.name)}`}
                    className="text-xs font-medium uppercase tracking-[0.18em] text-gold-dark transition hover:text-dark"
                  >
                    Inquire Now →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
