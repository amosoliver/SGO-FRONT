"use client"

import { Building2, Calendar, Music, Users } from "lucide-react"
import { useState } from "react"

import { DataTable } from "@/components/data-table"
import { EventCard } from "@/components/event-card"
import { Header } from "@/components/header"
import { NaipeBadge } from "@/components/naipe-badge"
import { NaipesOverview } from "@/components/naipes-overview"
import { QuickActions } from "@/components/quick-actions"
import { RecentActivity } from "@/components/recent-activity"
import { Sidebar } from "@/components/sidebar"
import { StatsCard } from "@/components/stats-card"
import { Spinner } from "@/components/ui/spinner"
import { useApiResource } from "@/hooks/use-api-resource"
import { cn } from "@/lib/utils"
import {
  mapCoralItem,
  mapEventoItem,
  mapMusicaItem,
  mapNaipeItem,
  mapPessoaItem,
} from "@/lib/resource-mappers"

const pessoaEndpoints = ["g_pessoa_naipes"]
const eventoEndpoints = ["m_eventos"]
const musicaEndpoints = ["m_musicas"]
const coralEndpoints = ["c_corais"]
const naipeEndpoints = ["g_naipes"]

export default function DashboardPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const { data: pessoas, isLoading: loadingPessoas } = useApiResource({
    endpoints: pessoaEndpoints,
    mapItem: mapPessoaItem,
  })
  const { data: eventos, isLoading: loadingEventos } = useApiResource({
    endpoints: eventoEndpoints,
    mapItem: mapEventoItem,
  })
  const { data: musicas } = useApiResource({
    endpoints: musicaEndpoints,
    mapItem: mapMusicaItem,
  })
  const { data: corais } = useApiResource({
    endpoints: coralEndpoints,
    mapItem: mapCoralItem,
  })
  const {
    data: naipes,
    isLoading: loadingNaipes,
    error: naipesError,
  } = useApiResource({
    endpoints: naipeEndpoints,
    mapItem: mapNaipeItem,
  })

  const membrosAtivos = pessoas.filter((item) => item.ativo).length
  const musicasEmRepertorio = musicas.filter((item) => item.status === "Em repertório").length
  const eventosEmBreve = eventos.filter((item) => item.status !== "past").length
  const recentPeople = pessoas.slice(0, 5)

  return (
    <div className="min-h-screen bg-background">
      <Sidebar onCollapsedChange={setSidebarCollapsed} />
      <div
        className={cn(
          "transition-all duration-300",
          "lg:pl-64",
          sidebarCollapsed && "lg:pl-16"
        )}
      >
        <Header title="Dashboard" description="Visão geral do seu coral" />
        <main className="p-4 sm:p-6 space-y-6 sm:space-y-8">
          <section>
            <QuickActions />
          </section>

          <section className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
            <StatsCard title="Total de Membros" value={pessoas.length} icon={Users} description={`${membrosAtivos} ativos`} />
            <StatsCard title="Músicas no Repertório" value={musicas.length} icon={Music} description={`${musicasEmRepertorio} em repertório`} />
            <StatsCard title="Eventos" value={eventos.length} icon={Calendar} description={`${eventosEmBreve} em breve`} />
            <StatsCard title="Corais Vinculados" value={corais.length} icon={Building2} />
          </section>

          <section className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-lg font-semibold text-foreground">Próximos Eventos</h2>
              {loadingEventos ? (
                <div className="flex h-40 items-center justify-center rounded-xl border border-border bg-card text-sm text-muted-foreground">
                  <Spinner className="mr-2 h-4 w-4" />
                  Carregando eventos...
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {eventos.slice(0, 4).map((evento) => (
                    <EventCard key={evento.id} {...evento} />
                  ))}
                </div>
              )}
            </div>
            <div>
              <NaipesOverview naipes={naipes} isLoading={loadingNaipes} error={naipesError} />
            </div>
          </section>

          <section className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-lg font-semibold text-foreground">Membros Recentes</h2>
              {loadingPessoas ? (
                <div className="flex h-40 items-center justify-center rounded-xl border border-border bg-card text-sm text-muted-foreground">
                  <Spinner className="mr-2 h-4 w-4" />
                  Carregando pessoas...
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <DataTable
                    columns={[
                      { key: "nome", header: "Nome" },
                      { key: "email", header: "E-mail", className: "hidden sm:table-cell" },
                      {
                        key: "naipe",
                        header: "Naipe",
                        render: (item) => <NaipeBadge naipe={item.naipe} />,
                      },
                      {
                        key: "ativo",
                        header: "Status",
                        render: (item) => (
                          <span
                            className={
                              item.ativo
                                ? "text-primary text-sm font-medium"
                                : "text-muted-foreground text-sm"
                            }
                          >
                            {item.ativo ? "Ativo" : "Inativo"}
                          </span>
                        ),
                      },
                    ]}
                    data={recentPeople}
                  />
                </div>
              )}
            </div>
            <div>
              <RecentActivity />
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}
