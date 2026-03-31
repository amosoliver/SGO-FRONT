"use client"

import Link from "next/link"
import { Building2, Calendar, Music, Users } from "lucide-react"
import { Button } from "@/components/ui/button"

const actions = [
  {
    label: "Nova Pessoa",
    icon: Users,
    variant: "default" as const,
    href: "/pessoas",
  },
  {
    label: "Nova Música",
    icon: Music,
    variant: "secondary" as const,
    href: "/musicas",
  },
  {
    label: "Novo Evento",
    icon: Calendar,
    variant: "secondary" as const,
    href: "/eventos",
  },
  {
    label: "Novo Coral",
    icon: Building2,
    variant: "secondary" as const,
    href: "/corais",
  },
]

export function QuickActions() {
  return (
    <div className="flex flex-wrap gap-3">
      {actions.map((action) => (
        <Button key={action.label} variant={action.variant} className="gap-2" asChild>
          <Link href={action.href}>
            <action.icon className="h-4 w-4" />
            {action.label}
          </Link>
        </Button>
      ))}
    </div>
  )
}
