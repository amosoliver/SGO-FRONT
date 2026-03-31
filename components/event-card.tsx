import { Calendar, MapPin, Music } from "lucide-react"
import { cn } from "@/lib/utils"

interface EventCardProps {
  title: string
  date: string
  location?: string
  obras: number
  status: "upcoming" | "today" | "past"
  actions?: React.ReactNode
  footer?: React.ReactNode
}

export function EventCard({ title, date, location, obras, status, actions, footer }: EventCardProps) {
  return (
    <div
      className={cn(
        "group rounded-xl border border-border bg-card p-4 sm:p-5 shadow-sm transition-all hover:border-primary/50 hover:shadow-md",
        status === "today" && "border-primary/50 bg-primary/5"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            {status === "today" && (
              <span className="rounded-full bg-primary/20 px-2 py-0.5 text-xs font-medium text-primary">
                Hoje
              </span>
            )}
            {status === "upcoming" && (
              <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground">
                Em breve
              </span>
            )}
          </div>
          <h3 className="text-lg font-semibold text-card-foreground group-hover:text-primary transition-colors">
            {title}
          </h3>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>{date}</span>
            </div>
            {location && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4" />
                <span>{location}</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Music className="h-4 w-4" />
              <span>{obras} obras no repertório</span>
            </div>
          </div>
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>
      {footer ? <div className="mt-4 border-t border-border pt-4">{footer}</div> : null}
    </div>
  )
}
