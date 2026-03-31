"use client"

import { Download, FileText, Filter, Music, Plus, Search } from "lucide-react"
import { useState } from "react"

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
import { mapObraItem, matchesSearch } from "@/lib/resource-mappers"

const obraEndpoints = ["m_musicas"]
const obraFields: ResourceFormField[] = [
  { name: "descricao", label: "Descrição", required: true, placeholder: "Descrição da obra", cols: 2 },
  { name: "tonalidade", label: "Tonalidade", placeholder: "Ex.: C, Dm, F#" },
  { name: "bpm", label: "BPM", type: "number", placeholder: "90" },
  { name: "duracao", label: "Duração em segundos", type: "number", placeholder: "240", cols: 2 },
]

export default function ObrasPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [search, setSearch] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<ReturnType<typeof mapObraItem> | null>(null)
  const { confirm, notify } = useSweetAlert()
  const { data: obras, isLoading, error, reload } = useApiResource({
    endpoints: obraEndpoints,
    mapItem: mapObraItem,
  })

  const filteredObras = obras.filter((item) => matchesSearch(item, search))

  async function handleSubmit(values: Record<string, unknown>) {
    try {
      await apiResourceRequest(editingItem ? `m_musicas/${editingItem.id}` : "m_musicas", {
        method: editingItem ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          m_musica: {
            descricao: values.descricao,
            tonalidade: values.tonalidade,
            bpm: values.bpm || undefined,
            duracao: values.duracao || undefined,
          },
        }),
      })

      await reload()
      setEditingItem(null)
      await notify({
        title: editingItem ? "Obra atualizada" : "Obra criada",
        description: "A operação foi concluída com sucesso.",
        tone: "success",
      })
    } catch (apiError) {
      const presentation = getErrorPresentation(apiError)
      await notify({ title: presentation.title, description: getErrorDescription(apiError), tone: "error" })
    }
  }

  async function handleDelete(id: string) {
    const confirmed = await confirm({
      title: "Excluir obra?",
      description: "Essa ação não pode ser desfeita.",
      confirmText: "Excluir",
      tone: "warning",
    })

    if (!confirmed) {
      return
    }

    try {
      await apiResourceRequest(`m_musicas/${id}`, { method: "DELETE" })
      await reload()
      await notify({
        title: "Obra removida",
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
        <Header title="Obras" description="Gerencie o repertório do coral" />
        <main className="p-4 sm:p-6 space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Buscar obra..."
                  className="w-full sm:w-64 pl-9 bg-secondary border-border"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
              <Button variant="secondary" className="gap-2 w-full sm:w-auto">
                <Filter className="h-4 w-4" />
                Filtros
              </Button>
            </div>
            <Button
              className="gap-2 w-full sm:w-auto"
              onClick={() => {
                setEditingItem(null)
                setDialogOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              Nova Obra
            </Button>
          </div>

          {isLoading ? (
            <div className="flex h-40 items-center justify-center rounded-xl border border-border bg-card text-sm text-muted-foreground">
              <Spinner className="mr-2 h-4 w-4" />
              Carregando obras...
            </div>
          ) : error ? (
            <div className="rounded-xl border border-dashed border-border bg-card p-4">
              <ApiErrorState error={error} />
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredObras.map((obra) => (
                <div
                  key={obra.id}
                  className="group rounded-xl border border-border bg-card p-4 sm:p-6 transition-all hover:border-primary/50"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-primary/10">
                      <Music className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                    </div>
                    <div className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      <ResourceActionDropdown
                        onEdit={() => {
                          setEditingItem(obra)
                          setDialogOpen(true)
                        }}
                        onDelete={() => handleDelete(obra.id)}
                      />
                    </div>
                  </div>
                  <h3 className="text-base sm:text-lg font-semibold text-card-foreground mb-1">
                    {obra.descricao ?? obra.titulo}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground mb-4">
                    {obra.compositor}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs sm:text-sm">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>{obra.materiais} materiais</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>{obra.eventos} eventos</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      <ResourceFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editingItem ? "Editar obra" : "Nova obra"}
        description="Preencha os dados para salvar no endpoint m_musicas."
        fields={obraFields}
        initialValues={editingItem ? {
          descricao: editingItem.descricao ?? editingItem.titulo,
          tonalidade: editingItem.tonalidade,
          bpm: editingItem.bpm,
          duracao: editingItem.duracaoSegundos,
        } : {}}
        onSubmit={handleSubmit}
        submitLabel={editingItem ? "Atualizar obra" : "Criar obra"}
        submittingLabel={editingItem ? "Atualizando..." : "Criando..."}
      />
    </div>
  )
}
