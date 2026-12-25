const STYLES: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  confirmed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  in_progress: 'bg-sky-50 text-sky-800 border-sky-200',
  completed: 'bg-dark text-ivory border-dark',
  cancelled: 'bg-rose-50 text-rose-800 border-rose-200',
  unpaid: 'bg-rose-50 text-rose-700 border-rose-200',
  partial: 'bg-amber-50 text-amber-800 border-amber-200',
  paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  refunded: 'bg-stone-100 text-stone-700 border-stone-200',
  selected: 'bg-emerald-600 text-white border-emerald-600',
  rejected: 'bg-rose-600 text-white border-rose-600',
  new: 'bg-gold/15 text-gold-dark border-gold/40',
  contacted: 'bg-sky-50 text-sky-800 border-sky-200',
  converted: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  archived: 'bg-stone-100 text-stone-600 border-stone-200',
  active: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  inactive: 'bg-stone-100 text-stone-600 border-stone-200',
  published: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  draft: 'bg-stone-100 text-stone-700 border-stone-200',
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const key = (status || '').toLowerCase();
  const cls = STYLES[key] || 'bg-beige/60 text-charcoal border-beige';
  const text = label || key.replace(/_/g, ' ');
  return (
    <span className={`inline-flex items-center rounded-sm border px-2.5 py-0.5 text-[11px] font-medium capitalize tracking-wide ${cls}`}>
      {text}
    </span>
  );
}
