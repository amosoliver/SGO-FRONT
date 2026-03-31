"use client"

import {
  FileText,
  Filter,
  Music2,
  Plus,
  Search,
} from "lucide-react"
import { useState } from "react"

import { DataTable } from "@/components/data-table"
import { Header } from "@/components/header"
import { NaipeBadge } from "@/components/naipe-badge"
import { ResourceActionDropdown } from "@/components/resource-action-dropdown"
import { ResourceFormDialog, type ResourceFormField } from "@/components/resource-form-dialog"
import { Sidebar } from "@/components/sidebar"
import { useSweetAlert } from "@/components/sweet-alert-provider"
import { ApiErrorState } from "@/components/api-error-state"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useApiResource } from "@/hooks/use-api-resource"
import { apiResourceRequest, getErrorDescription, getErrorPresentation, getRecord, getString } from "@/lib/api"
import { cn } from "@/lib/utils"
import { mapMaterialItem, matchesSearch } from "@/lib/resource-mappers"

const tipoIcons: Record<string, typeof FileText> = {
  Partitura: FileText,
  Áudio: Music2,
  Letra: FileText,
}

const tipoColors: Record<string, string> = {
  Partitura: "bg-blue-500/20 text-blue-400",
  Áudio: "bg-amber-500/20 text-amber-400",
  Letra: "bg-emerald-500/20 text-emerald-400",
}

const materialEndpoints = ["m_materiais"]
const materialFields: ResourceFormField[] = [
  { name: "descricao", label: "Descrição", required: true, placeholder: "Descrição do material", cols: 2 },
  {
    name: "tipo",
    label: "Tipo",
    type: "select",
    required: true,
    options: [
      { label: "Partitura", value: "Partitura" },
      { label: "Áudio", value: "Áudio" },
      { label: "Letra", value: "Letra" },
    ],
  },
  { name: "arquivo_url", label: "URL do arquivo", placeholder: "https://..." },
  {
    name: "m_musica_id",
    label: "Música",
    type: "select",
    required: true,
    referenceEndpoint: "m_musicas",
    referenceLabelKeys: ["descricao", "nome"],
    valueType: "number",
    cols: 2,
  },
  {
    name: "g_instrumento_naipe_id",
    label: "Instrumento x Naipe",
    type: "select",
    required: true,
    referenceEndpoint: "g_instrumentos_naipes",
    referenceOptionLabel: (record) => {
      const instrumento = getRecord(record, ["g_instrumento", "instrumento"])
      const naipe = getRecord(record, ["g_naipe", "naipe"])
      const instrumentoLabel = instrumento
        ? getString(instrumento, ["descricao", "nome"], "Instrumento")
        : getString(record, ["instrumento"], "Instrumento")
      const naipeLabel = naipe
        ? getString(naipe, ["descricao", "nome"], "Naipe")
        : getString(record, ["naipe"], "Naipe")
      return `${instrumentoLabel} - ${naipeLabel}`
    },
    valueType: "number",
    cols: 2,
  },
]

export default function MateriaisPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [search, setSearch] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<ReturnType<typeof mapMaterialItem> | null>(null)
  const { confirm, notify } = useSweetAlert()
  const { data: materiais, isLoading, error, reload } = useApiResource({
    endpoints: materialEndpoints,
    mapItem: mapMaterialItem,
  })

  const filteredMateriais = materiais.filter((item) => matchesSearch(item, search))
  const totalDownloads = materiais.reduce((acc, item) => acc + item.downloads, 0)

  async function handleSubmit(values: Record<string, unknown>) {
    try {
      await apiResourceRequest(editingItem ? `m_materiais/${editingItem.id}` : "m_materiais", {
        method: editingItem ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          m_material: {
            descricao: values.descricao,
            tipo: values.tipo,
            arquivo_url: values.arquivo_url,
            m_musica_id: values.m_musica_id,
            g_instrumento_naipe_id: values.g_instrumento_naipe_id,
          },
        }),
      })

      await reload()
      setEditingItem(null)
      await notify({
        title: editingItem ? "Material atualizado" : "Material criado",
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
      title: "Excluir material?",
      description: "Essa ação não pode ser desfeita.",
      confirmText: "Excluir",
      tone: "warning",
    })

    if (!confirmed) {
      return
    }

    try {
      await apiResourceRequest(`m_materiais/${id}`, { method: "DELETE" })
      await reload()
      await notify({
        title: "Material removido",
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
        <Header title="Materiais" description="Partituras, áudios e recursos para estudo" />
        <main className="p-4 sm:p-6 space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Buscar material..."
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
              Upload Material
            </Button>
          </div>

          <div className="grid gap-3 sm:gap-4 grid-cols-2 md:grid-cols-4">
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs sm:text-sm text-muted-foreground">Total</p>
              <p className="text-xl sm:text-2xl font-bold text-card-foreground">{materiais.length}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs sm:text-sm text-muted-foreground">Partituras</p>
              <p className="text-xl sm:text-2xl font-bold text-blue-400">{materiais.filter((item) => item.tipo === "Partitura").length}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs sm:text-sm text-muted-foreground">Áudios</p>
              <p className="text-xl sm:text-2xl font-bold text-amber-400">{materiais.filter((item) => item.tipo === "Áudio").length}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs sm:text-sm text-muted-foreground">Downloads</p>
              <p className="text-xl sm:text-2xl font-bold text-emerald-400">{totalDownloads}</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            {isLoading ? (
              <div className="flex h-40 items-center justify-center rounded-xl border border-border bg-card text-sm text-muted-foreground">
                <Spinner className="mr-2 h-4 w-4" />
                Carregando materiais...
              </div>
            ) : error ? (
              <div className="rounded-xl border border-dashed border-border bg-card p-4">
                <ApiErrorState error={error} />
              </div>
            ) : (
              <DataTable
                columns={[
                  { key: "descricao", header: "Descrição" },
                  {
                    key: "tipo",
                    header: "Tipo",
                    render: (item) => {
                      const Icon = tipoIcons[item.tipo] || FileText
                      return (
                        <div className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium", tipoColors[item.tipo] ?? "bg-secondary text-muted-foreground")}>
                          <Icon className="h-3 w-3" />
                          <span className="hidden sm:inline">{item.tipo}</span>
                        </div>
                      )
                    },
                  },
                  { key: "m_musica_id", header: "Música", render: (item) => item.obra, className: "hidden md:table-cell" },
                  {
                    key: "g_instrumento_naipe_id",
                    header: "Instrumento x Naipe",
                    render: (item) => (
                      <div className="flex flex-col gap-1">
                        <span className="text-sm font-medium text-card-foreground">{item.instrumento}</span>
                        <NaipeBadge naipe={item.naipe} size="sm" />
                      </div>
                    ),
                    className: "hidden lg:table-cell",
                  },
                  {
                    key: "downloads",
                    header: "Downloads",
                    render: (item) => <span className="text-muted-foreground">{item.downloads}</span>,
                    className: "hidden sm:table-cell",
                  },
                  {
                    key: "actions",
                    header: "",
                    render: (item) => (
                      <ResourceActionDropdown
                        onEdit={() => {
                          setEditingItem(item)
                          setDialogOpen(true)
                        }}
                        onDelete={() => handleDelete(item.id)}
                      />
                    ),
                    className: "w-16",
                  },
                ]}
                data={filteredMateriais}
              />
            )}
          </div>
        </main>
      </div>

      <ResourceFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editingItem ? "Editar material" : "Novo material"}
        description="Preencha os dados do material."
        fields={materialFields}
        initialValues={editingItem ?? {}}
        onSubmit={handleSubmit}
        submitLabel={editingItem ? "Atualizar material" : "Criar material"}
        submittingLabel={editingItem ? "Atualizando..." : "Criando..."}
      />
    </div>
  )
}
