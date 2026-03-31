import { Building2, Calendar, Music, User } from "lucide-react"
import { cn } from "@/lib/utils"

interface Activity {
  id: string
  type: "pessoa" | "musica" | "coral" | "evento"
  action: string
  description: string
  time: string
}

const activities: Activity[] = [
  {
    id: "1",
    type: "pessoa",
    action: "adicionou",
    description: "Maria Silva foi adicionada ao naipe Soprano",
    time: "há 2 horas",
  },
  {
    id: "2",
    type: "musica",
    action: "atualizou",
    description: "Música 'Ave Maria' entrou no repertório principal",
    time: "há 3 horas",
  },
  {
    id: "3",
    type: "evento",
    action: "criou",
    description: "Concerto de Natal foi agendado",
    time: "há 5 horas",
  },
  {
    id: "4",
    type: "coral",
    action: "criou",
    description: "Coro Jovem foi vinculado à igreja Matriz Central",
    time: "há 1 dia",
  },
  {
    id: "5",
    type: "pessoa",
    action: "removeu",
    description: "João Santos foi desativado",
    time: "há 2 dias",
  },
]

const iconMap = {
  pessoa: User,
  musica: Music,
  coral: Building2,
  evento: Calendar,
}

const colorMap = {
  pessoa: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
  musica: "bg-primary/15 text-primary",
  coral: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  evento: "bg-pink-500/15 text-pink-600 dark:text-pink-400",
}

export function RecentActivity() {
  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-card-foreground mb-6">
        Atividade Recente
      </h3>
      <div className="space-y-4">
        {activities.map((activity) => {
          const Icon = iconMap[activity.type]
          return (
            <div key={activity.id} className="flex items-start gap-4">
              <div
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                  colorMap[activity.type]
                )}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-card-foreground">{activity.description}</p>
                <p className="text-xs text-muted-foreground mt-1">{activity.time}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
