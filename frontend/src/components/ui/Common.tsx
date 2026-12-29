import React from 'react';
import { Loader2, X } from 'lucide-react';
import { fetchProtectedBlobUrl } from '../../services/api';

export function LoadingState({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-charcoal/60">
      <Loader2 className="h-6 w-6 animate-spin text-gold" />
      <p className="mt-3 text-sm">{label}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="card-surface flex flex-col items-center justify-center px-6 py-14 text-center">
      {icon && <div className="mb-4 text-gold/70">{icon}</div>}
      <h3 className="font-serif text-xl text-charcoal">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm text-charcoal/60">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const styles: Record<string, string> = {
    confirmed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    completed: 'bg-dark-charcoal/10 text-dark-charcoal border-dark-charcoal/20',
    paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    selected: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    published: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    submitted: 'bg-gold/15 text-gold-dark border-gold/30',
    partial: 'bg-amber-50 text-amber-800 border-amber-200',
    pending: 'bg-beige text-charcoal/80 border-charcoal/15',
    open: 'bg-beige text-charcoal/80 border-charcoal/15',
    reopened: 'bg-amber-50 text-amber-800 border-amber-200',
    upcoming: 'bg-gold/15 text-gold-dark border-gold/30',
    in_progress: 'bg-amber-50 text-amber-800 border-amber-200',
    cancelled: 'bg-red-50 text-red-700 border-red-200',
    rejected: 'bg-red-50 text-red-700 border-red-200',
    new: 'bg-gold/20 text-gold-dark border-gold/30',
    contacted: 'bg-amber-50 text-amber-800 border-amber-200',
    converted: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    archived: 'bg-charcoal/10 text-charcoal/60 border-charcoal/15',
  };

  return (
    <span
      className={`inline-flex items-center rounded-sm border px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider ${
        styles[normalized] || 'bg-beige text-charcoal border-charcoal/15'
      }`}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-2xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark-charcoal/60 p-4 backdrop-blur-[2px]">
      <div
        className={`relative max-h-[90vh] w-full ${maxWidth} overflow-y-auto rounded-sm border border-charcoal/10 bg-ivory p-6 shadow-elevated`}
      >
        <div className="mb-5 flex items-center justify-between border-b border-charcoal/10 pb-4">
          <h2 className="font-serif text-2xl text-charcoal">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-sm p-1.5 text-charcoal/60 transition-colors hover:bg-beige hover:text-charcoal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ProtectedImage({
  src,
  alt,
  className = '',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [url, setUrl] = React.useState<string | null>(null);
  const [error, setError] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    fetchProtectedBlobUrl(src)
      .then((u) => {
        objectUrl = u;
        if (active) setUrl(u);
        else URL.revokeObjectURL(u);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);

  if (error) {
    return (
      <div className={`flex items-center justify-center bg-beige text-xs text-charcoal/50 ${className}`}>
        Unavailable
      </div>
    );
  }
  if (!url) {
    return <div className={`animate-pulse bg-beige/70 ${className}`} />;
  }
  return <img src={url} alt={alt} className={className} loading="lazy" />;
}
