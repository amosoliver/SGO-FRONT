"use client"

import { useState } from "react"
import { Guitar } from "lucide-react"

import { ResourceFormDialog, type ResourceFormField } from "@/components/resource-form-dialog"
import { ResourceActionDropdown } from "@/components/resource-action-dropdown"
import { ResourceTablePage } from "@/components/resource-table-page"
import { useSweetAlert } from "@/components/sweet-alert-provider"
import { useApiResource } from "@/hooks/use-api-resource"
import { apiResourceRequest, getErrorDescription, getErrorPresentation } from "@/lib/api"
import { mapOrquestraItem, matchesSearch } from "@/lib/resource-mappers"

const agendaClassName: Record<string, string> = {
  Ativa: "text-primary",
  Inativa: "text-muted-foreground",
}

const orquestraEndpoints = ["o_orquestras"]
const orquestraFields: ResourceFormField[] = [
  { name: "descricao", label: "Descrição", required: true, placeholder: "Descrição da orquestra", cols: 2 },
  {
    name: "g_igreja_id",
    label: "Igreja",
    type: "select",
    required: true,
    referenceEndpoint: "g_igrejas",
    referenceLabelKeys: ["descricao", "nome"],
    valueType: "number",
  },
  { name: "ativo", label: "Ativo", type: "checkbox", description: "Manter orquestra ativa", cols: 2 },
]

export default function OrquestrasPage() {
  const [search, setSearch] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<ReturnType<typeof mapOrquestraItem> | null>(null)
  const { confirm, notify } = useSweetAlert()
  const { data: orquestras, isLoading, error, reload } = useApiResource({
    endpoints: orquestraEndpoints,
    mapItem: mapOrquestraItem,
  })

  const filteredOrquestras = orquestras.filter((item) => matchesSearch(item, search))
  const totalInstrumentos = orquestras.reduce((acc, item) => acc + item.instrumentos, 0)

  async function handleSubmit(values: Record<string, unknown>) {
    try {
      await apiResourceRequest(editingItem ? `o_orquestras/${editingItem.id}` : "o_orquestras", {
        method: editingItem ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          o_orquestra: {
            descricao: values.descricao,
            g_igreja_id: values.g_igreja_id,
            ativo: Boolean(values.ativo),
          },
        }),
      })

      await reload()
      setEditingItem(null)
      await notify({
        title: editingItem ? "Orquestra atualizada" : "Orquestra criada",
        description: "A operação foi concluída com sucesso.",
        tone: "success",
      })
    } catch (apiError) {
      const presentation = getErrorPresentation(apiError)
      await notify({
        title: presentation.title,
        description: getErrorDescription(apiError),
        tone: "error",
      })
    }
  }

  async function handleDelete(id: string) {
    const confirmed = await confirm({
      title: "Excluir orquestra?",
      description: "Essa ação não pode ser desfeita.",
      confirmText: "Excluir",
      tone: "warning",
    })

    if (!confirmed) return

    try {
      await apiResourceRequest(`o_orquestras/${id}`, { method: "DELETE" })
      await reload()
      await notify({
        title: "Orquestra removida",
        description: "O registro foi excluído com sucesso.",
        tone: "success",
      })
    } catch (apiError) {
      const presentation = getErrorPresentation(apiError)
      await notify({
        title: presentation.title,
        description: getErrorDescription(apiError),
        tone: "error",
      })
    }
  }

  return (
    <>
      <ResourceTablePage
        title="Orquestras"
        description="Tela do endpoint o_orquestras com times instrumentais, maestro e base local"
        searchPlaceholder="Buscar orquestra..."
        createLabel="Nova Orquestra"
        searchValue={search}
        onSearchChange={setSearch}
        isLoading={isLoading}
        errorMessage={error}
        emptyMessage="Nenhuma orquestra encontrada."
        onCreate={() => {
          setEditingItem(null)
          setDialogOpen(true)
        }}
        renderRowActions={(item) => (
          <ResourceActionDropdown
            onEdit={() => {
              setEditingItem(item)
              setDialogOpen(true)
            }}
            onDelete={() => handleDelete(item.id)}
          />
        )}
        stats={[
          { label: "Orquestras", value: orquestras.length },
          { label: "Instrumentistas", value: totalInstrumentos, valueClassName: "text-primary" },
          { label: "Ativas", value: orquestras.filter((item) => item.agenda === "Ativa").length },
          { label: "Vinculadas a igrejas", value: orquestras.filter((item) => item.igreja !== "Igreja não informada").length, valueClassName: "text-blue-400" },
        ]}
        columns={[
          {
            key: "descricao",
            header: "Descrição",
            render: (item) => (
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10">
                  <Guitar className="h-4 w-4 text-blue-400" />
                </div>
                <div>
                  <p className="font-medium text-card-foreground">{item.descricao ?? item.nome}</p>
                  <p className="text-xs text-muted-foreground">{item.igreja}</p>
                </div>
              </div>
            ),
          },
          { key: "g_igreja_id", header: "Igreja", render: (item) => item.igreja, className: "hidden md:table-cell" },
          {
            key: "ativo",
            header: "Ativo",
            render: (item) => (
              <span className={`font-medium ${agendaClassName[item.agenda] ?? "text-muted-foreground"}`}>{item.agenda}</span>
            ),
          },
        ]}
        data={filteredOrquestras}
      />

      <ResourceFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editingItem ? "Editar orquestra" : "Nova orquestra"}
        description="Preencha os dados para salvar no endpoint o_orquestras."
        fields={orquestraFields}
        initialValues={editingItem ? { ...editingItem, descricao: editingItem.descricao ?? editingItem.nome } : { ativo: true }}
        onSubmit={handleSubmit}
        submitLabel={editingItem ? "Atualizar orquestra" : "Criar orquestra"}
        submittingLabel={editingItem ? "Atualizando..." : "Criando..."}
      />
    </>
  )
}
