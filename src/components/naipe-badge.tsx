import { cn } from '@/src/lib/utils';

interface NaipeBadgeProps {
  naipe: string;
  size?: 'sm' | 'md' | 'lg';
}

const naipeColors: Record<string, string> = {
  soprano: 'bg-pink-500/20 text-pink-400 border-pink-500/30',
  contralto: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  tenor: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  baixo: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  default: 'bg-primary/20 text-primary border-primary/30',
};

export function NaipeBadge({ naipe, size = 'md' }: NaipeBadgeProps) {
  const colorClass = naipeColors[naipe.toLowerCase()] || naipeColors.default;

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border font-medium capitalize',
        colorClass,
        size === 'sm' && 'px-2 py-0.5 text-xs',
        size === 'md' && 'px-2.5 py-1 text-xs',
        size === 'lg' && 'px-3 py-1.5 text-sm'
      )}
    >
      {naipe}
    </span>
  );
}
