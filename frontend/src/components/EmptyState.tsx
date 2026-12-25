import React from 'react';
import { Camera } from 'lucide-react';

export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-sm border border-dashed border-beige bg-white/70 px-6 py-14 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-beige/60 text-gold">
        {icon || <Camera className="h-5 w-5" />}
      </div>
      <h3 className="font-serif text-2xl font-medium text-dark">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-charcoal/65">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
