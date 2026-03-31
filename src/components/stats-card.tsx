import { LucideIcon } from 'lucide-react';

import { cn } from '@/src/lib/utils';

interface StatsCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
}

export function StatsCard({ title, value, icon: Icon, trend, className }: StatsCardProps) {
  return (
    <div className={cn('border-border bg-card hover:border-primary/50 rounded-xl border p-4 shadow-sm transition-all hover:shadow-md sm:p-6', className)}>
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-muted-foreground text-sm font-medium">{title}</p>
          <p className="text-card-foreground text-3xl font-bold">{value}</p>
          {trend && (
            <div className="flex items-center gap-1">
              <span className={cn('text-xs font-medium', trend.isPositive ? 'text-primary' : 'text-destructive')}>
                {trend.isPositive ? '+' : ''}
                {trend.value}%
              </span>
              <span className="text-muted-foreground text-xs">vs mês anterior</span>
            </div>
          )}
        </div>
        <div className="bg-primary/15 flex h-12 w-12 items-center justify-center rounded-xl shadow-sm">
          <Icon className="text-primary h-6 w-6" />
        </div>
      </div>
    </div>
  );
}
