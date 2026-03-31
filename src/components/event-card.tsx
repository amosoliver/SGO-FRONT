import { Calendar, MapPin, Music } from 'lucide-react';

import { cn } from '@/src/lib/utils';

interface EventCardProps {
  title: string;
  date: string;
  location?: string;
  obras: number;
  status: 'upcoming' | 'today' | 'past';
  actions?: React.ReactNode;
  footer?: React.ReactNode;
}

export function EventCard({ title, date, location, obras, status, actions, footer }: EventCardProps) {
  return (
    <div
      className={cn(
        'group border-border bg-card hover:border-primary/50 rounded-xl border p-4 shadow-sm transition-all hover:shadow-md sm:p-5',
        status === 'today' && 'border-primary/50 bg-primary/5'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            {status === 'today' && <span className="bg-primary/20 text-primary rounded-full px-2 py-0.5 text-xs font-medium">Hoje</span>}
            {status === 'upcoming' && <span className="bg-secondary text-muted-foreground rounded-full px-2 py-0.5 text-xs font-medium">Em breve</span>}
          </div>
          <h3 className="text-card-foreground group-hover:text-primary text-lg font-semibold transition-colors">{title}</h3>
          <div className="space-y-1.5">
            <div className="text-muted-foreground flex items-center gap-2 text-sm">
              <Calendar className="h-4 w-4" />
              <span>{date}</span>
            </div>
            {location && (
              <div className="text-muted-foreground flex items-center gap-2 text-sm">
                <MapPin className="h-4 w-4" />
                <span>{location}</span>
              </div>
            )}
            <div className="text-muted-foreground flex items-center gap-2 text-sm">
              <Music className="h-4 w-4" />
              <span>{obras} obras no repertório</span>
            </div>
          </div>
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>
      {footer ? <div className="border-border mt-4 border-t pt-4">{footer}</div> : null}
    </div>
  );
}
