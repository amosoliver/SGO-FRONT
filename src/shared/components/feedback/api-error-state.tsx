'use client';

import { AlertCircle, ShieldAlert, WifiOff } from 'lucide-react';

import { getErrorPresentation } from '@/services/api';

interface ApiErrorStateProps {
  error: unknown;
  className?: string;
  compact?: boolean;
}

export function ApiErrorState({ error, className, compact = false }: ApiErrorStateProps) {
  const presentation = getErrorPresentation(error);

  const Icon = presentation.kind === 'network' ? WifiOff : presentation.kind === 'unauthorized' || presentation.kind === 'forbidden' ? ShieldAlert : AlertCircle;

  return (
    <div className={['border-destructive/20 bg-destructive/5 text-destructive rounded-xl border text-left', compact ? 'px-4 py-3' : 'px-5 py-4', className].filter(Boolean).join(' ')}>
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" />
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-semibold">{presentation.title}</p>
          <p className="text-destructive/90 text-sm leading-6">{presentation.message}</p>
          {presentation.details.length > 0 ? (
            <ul className="text-destructive/80 list-disc space-y-1 pl-4 text-xs leading-5">
              {presentation.details.map(detail => (
                <li key={detail}>{detail}</li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </div>
  );
}
