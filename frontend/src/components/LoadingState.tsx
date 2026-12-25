export function LoadingState({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-charcoal/60">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-beige border-t-gold" />
      <p className="text-xs uppercase tracking-[0.2em]">{message}</p>
    </div>
  );
}
