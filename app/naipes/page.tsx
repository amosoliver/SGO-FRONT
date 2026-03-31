"use client"

import { Plus, Users } from "lucide-react"
import { useState } from "react"

import { ApiErrorState } from "@/components/api-error-state"
import { Header } from "@/components/header"
import { ResourceActionDropdown } from "@/components/resource-action-dropdown"
import { ResourceFormDialog, type ResourceFormField } from "@/components/resource-form-dialog"
import { Sidebar } from "@/components/sidebar"
import { useSweetAlert } from "@/components/sweet-alert-provider"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useApiResource } from "@/hooks/use-api-resource"
import { apiResourceRequest, getErrorDescription, getErrorPresentation } from "@/lib/api"
import { mapNaipeItem, matchesSearch } from "@/lib/resource-mappers"
import { cn } from "@/lib/utils"

const naipeEndpoints = ["g_naipes"]
const naipeFields: ResourceFormField[] = [
  { name: "descricao", label: "Descrição", required: true, placeholder: "Descrição do naipe", cols: 2 },
]

export default function NaipesPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [search, setSearch] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<ReturnType<typeof mapNaipeItem> | null>(null)
  const { confirm, notify } = useSweetAlert()
  const { data: naipes, isLoading, error, reload } = useApiResource({
    endpoints: naipeEndpoints,
    mapItem: mapNaipeItem,
  })

  const filteredNaipes = naipes.filter((naipe) => matchesSearch(naipe, search))
  const totalMembros = naipes.reduce((acc, item) => acc + item.membros, 0)

  async function handleSubmit(values: Record<string, unknown>) {
    try {
      await apiResourceRequest(editingItem ? `g_naipes/${editingItem.id}` : "g_naipes", {
        method: editingItem ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          g_naipe: {
            descricao: values.descricao,
          },
        }),
      })

      await reload()
      setEditingItem(null)
      await notify({
        title: editingItem ? "Naipe atualizado" : "Naipe criado",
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
      title: "Excluir naipe?",
      description: "Essa ação não pode ser desfeita.",
      confirmText: "Excluir",
      tone: "warning",
    })

    if (!confirmed) {
      return
    }

    try {
      await apiResourceRequest(`g_naipes/${id}`, { method: "DELETE" })
      await reload()
      await notify({
        title: "Naipe removido",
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
      <div className={cn(
        "transition-all duration-300",
        "lg:pl-64",
        sidebarCollapsed && "lg:pl-16"
      )}>
        <Header 
          title="Naipes" 
          description="Gerencie as seções vocais do coral" 
        />
        <main className="p-4 sm:p-6 space-y-6">
          {/* Toolbar */}
          <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
            <div className="space-y-1">
              <p className="text-xs sm:text-sm text-muted-foreground">
                Total de {totalMembros} membros distribuídos em {naipes.length} naipes
              </p>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Filtrar por descrição..."
                className="w-full rounded-xl border border-border bg-secondary px-3 py-2 text-sm outline-none transition focus:border-primary sm:w-72"
              />
            </div>
            <Button
              className="gap-2 w-full sm:w-auto"
              onClick={() => {
                setEditingItem(null)
                setDialogOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              Novo Naipe
            </Button>
          </div>

          {/* Naipes Grid */}
          {isLoading ? (
            <div className="flex h-40 items-center justify-center rounded-xl border border-border bg-card text-sm text-muted-foreground">
              <Spinner className="mr-2 h-4 w-4" />
              Carregando naipes...
            </div>
          ) : error ? (
            <div className="rounded-xl border border-dashed border-border bg-card p-4">
              <ApiErrorState error={error} />
            </div>
          ) : filteredNaipes.length === 0 ? (
            <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 text-center text-sm text-muted-foreground">
              Nenhum naipe encontrado.
            </div>
          ) : (
            <div className="grid gap-4 sm:gap-6 sm:grid-cols-2">
              {filteredNaipes.map((naipe) => (
                <div
                  key={naipe.id}
                  className={cn(
                    "group rounded-xl border-2 bg-card p-4 sm:p-6 transition-all hover:shadow-lg",
                    naipe.borderColor
                  )}
                >
                  <div className="flex items-start justify-between mb-4 sm:mb-6">
                    <div className="flex items-center gap-3 sm:gap-4">
                      <div className={cn("h-12 w-12 sm:h-14 sm:w-14 rounded-xl flex items-center justify-center", naipe.cor)}>
                        <Users className="h-6 w-6 sm:h-7 sm:w-7 text-white" />
                      </div>
                      <div>
                        <h3 className={cn("text-lg sm:text-xl font-bold", naipe.textColor)}>
                          {naipe.descricao}
                        </h3>
                        <p className="text-xs sm:text-sm text-muted-foreground">
                          Cadastro de naipe
                        </p>
                      </div>
                    </div>
                    <ResourceActionDropdown
                      onEdit={() => {
                        setEditingItem(naipe)
                        setDialogOpen(true)
                      }}
                      onDelete={() => handleDelete(naipe.id)}
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-secondary/50 p-4">
                    <div>
                      <p className="text-xs sm:text-sm text-muted-foreground">Membros ativos</p>
                      <p className="text-2xl sm:text-3xl font-bold text-card-foreground">{naipe.membros}</p>
                    </div>
                    <Button variant="secondary" size="sm" className="w-full sm:w-auto">
                      Ver membros
                    </Button>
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
        title={editingItem ? "Editar naipe" : "Novo naipe"}
        description="Preencha os dados para salvar no endpoint g_naipes."
        fields={naipeFields}
        initialValues={editingItem ? { ...editingItem, descricao: editingItem.descricao ?? editingItem.nome } : {}}
        onSubmit={handleSubmit}
        submitLabel={editingItem ? "Atualizar naipe" : "Criar naipe"}
        submittingLabel={editingItem ? "Atualizando..." : "Criando..."}
      />
    </div>
  )
}
