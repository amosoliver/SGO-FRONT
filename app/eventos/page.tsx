"use client"

import { CalendarDays, Filter, List, Music4, Plus, Search } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { EventCard } from "@/components/event-card"
import { Header } from "@/components/header"
import { ResourceActionDropdown } from "@/components/resource-action-dropdown"
import { ResourceFormDialog, type ResourceFormField } from "@/components/resource-form-dialog"
import { Sidebar } from "@/components/sidebar"
import { useSweetAlert } from "@/components/sweet-alert-provider"
import { ApiErrorState } from "@/components/api-error-state"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useApiResource } from "@/hooks/use-api-resource"
import { apiResourceRequest, getErrorDescription, getErrorPresentation } from "@/lib/api"
import { cn } from "@/lib/utils"
import { mapEventoItem, matchesSearch } from "@/lib/resource-mappers"

const eventoEndpoints = ["m_eventos"]
const eventoFields: ResourceFormField[] = [
  { name: "descricao", label: "Descrição", required: true, placeholder: "Descrição do evento", cols: 2 },
  { name: "data_evento", label: "Data do evento", type: "datetime-local", required: true, cols: 2 },
  {
    name: "g_igreja_id",
    label: "Igreja",
    type: "select",
    required: true,
    referenceEndpoint: "g_igrejas",
    referenceLabelKeys: ["descricao", "nome"],
    valueType: "number",
  },
  {
    name: "c_coral_id",
    label: "Coral",
    type: "select",
    required: true,
    referenceEndpoint: "c_corais",
    referenceLabelKeys: ["descricao", "nome"],
    valueType: "number",
  },
  {
    name: "o_orquestra_id",
    label: "Orquestra",
    type: "select",
    required: true,
    referenceEndpoint: "o_orquestras",
    referenceLabelKeys: ["descricao", "nome"],
    valueType: "number",
  },
]

export default function EventosPage() {
  const router = useRouter()
  const [view, setView] = useState<"grid" | "list">("grid")
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [search, setSearch] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<ReturnType<typeof mapEventoItem> | null>(null)
  const { confirm, notify } = useSweetAlert()
  const { data: eventos, isLoading, error, reload } = useApiResource({
    endpoints: eventoEndpoints,
    mapItem: mapEventoItem,
  })

  const filteredEventos = eventos.filter((item) => matchesSearch(item, search))
  const todayEvents = eventos.filter((item) => item.status === "today").length
  const upcomingEvents = eventos.filter((item) => item.status === "upcoming").length

  function navigateToEventSongs(eventId: string) {
    router.push(`/eventos/${eventId}/musicas`)
  }

  async function handleSubmit(values: Record<string, unknown>) {
    try {
      const response = await apiResourceRequest<{
        data?: {
          evento?: {
            id?: number | string
          }
          gerenciamento_musicas?: {
            m_evento_id?: number | string
          }
        }
      }>(editingItem ? `m_eventos/${editingItem.id}` : "m_eventos", {
        method: editingItem ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          m_evento: {
            descricao: values.descricao,
            data_evento: values.data_evento,
            g_igreja_id: values.g_igreja_id,
            c_coral_id: values.c_coral_id,
            o_orquestra_id: values.o_orquestra_id,
          },
        }),
      })

      await reload()
      const createdEventId = String(
        response?.data?.gerenciamento_musicas?.m_evento_id ??
        response?.data?.evento?.id ??
        ""
      ).trim()
      const shouldGoToSongs = !editingItem && createdEventId
      setEditingItem(null)
      await notify({
        title: editingItem ? "Evento atualizado" : "Evento criado",
        description: shouldGoToSongs
          ? "A operação foi concluída com sucesso. Abrindo o gerenciamento de músicas do evento."
          : "A operação foi concluída com sucesso.",
        tone: "success",
      })

      if (shouldGoToSongs) {
        navigateToEventSongs(createdEventId)
      }
    } catch (apiError) {
      const presentation = getErrorPresentation(apiError)
      await notify({ title: presentation.title, description: getErrorDescription(apiError), tone: "error" })
    }
  }

  async function handleDelete(id: string) {
    const confirmed = await confirm({
      title: "Excluir evento?",
      description: "Essa ação não pode ser desfeita.",
      confirmText: "Excluir",
      tone: "warning",
    })

    if (!confirmed) {
      return
    }

    try {
      await apiResourceRequest(`m_eventos/${id}`, { method: "DELETE" })
      await reload()
      await notify({
        title: "Evento removido",
        description: "O registro foi excluído com sucesso.",
        tone: "success",
      })
    } catch (apiError) {
      const presentation = getErrorPresentation(apiError)
      await notify({ title: presentation.title, description: getErrorDescription(apiError), tone: "error" })
    }
  }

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
        <Header title="Eventos" description="Gerencie apresentações e ensaios" />
        <main className="p-4 sm:p-6 space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Buscar evento..."
                  className="w-full sm:w-64 pl-9 bg-secondary border-border"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
              <div className="flex gap-3">
                <Button variant="secondary" className="gap-2 flex-1 sm:flex-initial">
                  <Filter className="h-4 w-4" />
                  <span className="hidden sm:inline">Filtros</span>
                </Button>
                <div className="flex rounded-xl border border-border bg-secondary p-1">
                  <button
                    onClick={() => setView("grid")}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                      view === "grid"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <CalendarDays className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setView("list")}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                      view === "list"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
            <Button
              className="gap-2 w-full sm:w-auto"
              onClick={() => {
                setEditingItem(null)
                setDialogOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              Novo Evento
            </Button>
          </div>

          <div className="grid gap-3 sm:gap-4 grid-cols-2 md:grid-cols-4">
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs sm:text-sm text-muted-foreground">Este Mês</p>
              <p className="text-xl sm:text-2xl font-bold text-card-foreground">{eventos.length}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs sm:text-sm text-muted-foreground">Hoje</p>
              <p className="text-xl sm:text-2xl font-bold text-primary">{todayEvents}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs sm:text-sm text-muted-foreground">Em breve</p>
              <p className="text-xl sm:text-2xl font-bold text-card-foreground">{upcomingEvents}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs sm:text-sm text-muted-foreground">Filtrados</p>
              <p className="text-xl sm:text-2xl font-bold text-card-foreground">{filteredEventos.length}</p>
            </div>
          </div>

          {isLoading ? (
            <div className="flex h-40 items-center justify-center rounded-xl border border-border bg-card text-sm text-muted-foreground">
              <Spinner className="mr-2 h-4 w-4" />
              Carregando eventos...
            </div>
          ) : error ? (
            <div className="rounded-xl border border-dashed border-border bg-card p-4">
              <ApiErrorState error={error} />
            </div>
          ) : (
            <div className={cn("grid gap-4", view === "grid" ? "sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-1")}>
              {filteredEventos.map((evento) => (
                <EventCard
                  key={evento.id}
                  {...evento}
                  actions={
                    <ResourceActionDropdown
                      actions={[
                        {
                          label: "Gerenciar músicas",
                          icon: Music4,
                          onSelect: () => navigateToEventSongs(evento.id),
                        },
                      ]}
                      onEdit={() => {
                        setEditingItem(evento)
                        setDialogOpen(true)
                      }}
                      onDelete={() => handleDelete(evento.id)}
                    />
                  }
                  footer={
                    <Button
                      variant="outline"
                      className="w-full gap-2"
                      onClick={() => navigateToEventSongs(evento.id)}
                    >
                      <Music4 className="h-4 w-4" />
                      Gerenciar músicas do evento
                    </Button>
                  }
                />
              ))}
            </div>
          )}
        </main>
      </div>

      <ResourceFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editingItem ? "Editar evento" : "Novo evento"}
        description="Preencha os dados do evento."
        fields={eventoFields}
        initialValues={editingItem ? {
          ...editingItem,
          descricao: editingItem.descricao ?? editingItem.title,
          data_evento: editingItem.data_evento ? editingItem.data_evento.slice(0, 16) : "",
        } : {}}
        onSubmit={handleSubmit}
        submitLabel={editingItem ? "Atualizar evento" : "Criar evento"}
        submittingLabel={editingItem ? "Atualizando..." : "Criando..."}
      />
    </div>
  )
}
