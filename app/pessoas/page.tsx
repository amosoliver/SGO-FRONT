"use client"

import { Filter, Plus, Search } from "lucide-react"
import { useState } from "react"

import { ApiErrorState } from "@/components/api-error-state"
import { DataTable } from "@/components/data-table"
import { Header } from "@/components/header"
import { NaipeBadge } from "@/components/naipe-badge"
import { ResourceActionDropdown } from "@/components/resource-action-dropdown"
import { ResourceFormDialog, type ResourceFormField } from "@/components/resource-form-dialog"
import { Sidebar } from "@/components/sidebar"
import { useSweetAlert } from "@/components/sweet-alert-provider"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useApiResource } from "@/hooks/use-api-resource"
import { apiResourceRequest, getErrorDescription, getErrorPresentation } from "@/lib/api"
import { mapPessoaItem, matchesSearch } from "@/lib/resource-mappers"
import { cn } from "@/lib/utils"

const pessoaEndpoints = ["g_pessoa_naipes"]
const pessoaFields: ResourceFormField[] = [
  { name: "descricao", label: "Descrição", required: true, placeholder: "Nome completo", cols: 2 },
  { name: "email", label: "E-mail", type: "email", required: true, placeholder: "pessoa@dominio.com", cols: 2 },
  { name: "cpf", label: "CPF", placeholder: "00000000000" },
  {
    name: "g_igreja_id",
    label: "Igreja",
    type: "select",
    referenceEndpoint: "g_igrejas",
    referenceLabelKeys: ["descricao", "nome"],
    valueType: "number",
  },
  {
    name: "g_tipo_pessoa_id",
    label: "Tipo de pessoa",
    type: "select",
    required: true,
    referenceEndpoint: "g_tipos_pessoa",
    referenceLabelKeys: ["descricao", "nome"],
    valueType: "number",
  },
  {
    name: "g_naipe_id",
    label: "Naipe",
    type: "select",
    required: true,
    referenceEndpoint: "g_naipes",
    referenceLabelKeys: ["descricao", "nome"],
    valueType: "number",
  },
  {
    name: "g_instrumento_id",
    label: "Instrumento",
    type: "select",
    required: true,
    referenceEndpoint: "g_instrumentos",
    referenceLabelKeys: ["descricao", "nome"],
    valueType: "number",
  },
  { name: "posicao", label: "Posição", placeholder: "Ex.: 1ª voz" },
  { name: "principal", label: "Principal", type: "checkbox", description: "Marcar como principal no naipe", cols: 2 },
  { name: "ativo", label: "Ativo", type: "checkbox", description: "Manter pessoa ativa nos vínculos do sistema", cols: 2 },
]

export default function PessoasPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [search, setSearch] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<ReturnType<typeof mapPessoaItem> | null>(null)
  const { confirm, notify } = useSweetAlert()
  const { data: pessoas, isLoading, error, reload } = useApiResource({
    endpoints: pessoaEndpoints,
    mapItem: mapPessoaItem,
  })

  const filteredPessoas = pessoas.filter((item) => matchesSearch(item, search))
  const ativos = pessoas.filter((item) => item.ativo).length

  async function handleSubmit(values: Record<string, unknown>) {
    try {
      const pessoaResponse = await apiResourceRequest<Record<string, unknown>>(
        editingItem ? `g_pessoas/${editingItem.id}` : "g_pessoas",
        {
          method: editingItem ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            g_pessoa: {
              descricao: values.descricao,
              email: values.email,
              cpf: values.cpf,
              g_igreja_id: values.g_igreja_id || undefined,
              g_tipo_pessoa_id: values.g_tipo_pessoa_id,
              ativo: Boolean(values.ativo),
            },
          }),
        }
      )

      const personId = editingItem
        ? Number(editingItem.id)
        : Number(((pessoaResponse.data as Record<string, unknown> | undefined) ?? pessoaResponse).id)

      await apiResourceRequest(
        editingItem && editingItem.g_pessoa_naipe_id
          ? `g_pessoa_naipes/${editingItem.g_pessoa_naipe_id}`
          : "g_pessoa_naipes",
        {
          method: editingItem && editingItem.g_pessoa_naipe_id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            g_pessoa_naipe: {
              g_pessoa_id: personId,
              g_naipe_id: values.g_naipe_id,
              g_instrumento_id: values.g_instrumento_id,
              posicao: values.posicao,
              principal: Boolean(values.principal),
            },
          }),
        }
      )

      await reload()
      setEditingItem(null)
      await notify({
        title: editingItem ? "Pessoa atualizada" : "Pessoa criada",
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

  async function handleDelete(itemId: string) {
    const confirmed = await confirm({
      title: "Excluir pessoa?",
      description: "Essa ação não pode ser desfeita.",
      confirmText: "Excluir",
      tone: "warning",
    })

    if (!confirmed) {
      return
    }

    try {
      const currentItem = pessoas.find((item) => item.id === itemId)

      if (currentItem?.g_pessoa_naipe_id) {
        await apiResourceRequest(`g_pessoa_naipes/${currentItem.g_pessoa_naipe_id}`, { method: "DELETE" })
      }

      await apiResourceRequest(`g_pessoas/${itemId}`, { method: "DELETE" })
      await reload()
      await notify({
        title: "Pessoa removida",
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
    <div className="min-h-screen bg-background">
      <Sidebar onCollapsedChange={setSidebarCollapsed} />
      <div
        className={cn(
          "transition-all duration-300",
          "lg:pl-64",
          sidebarCollapsed && "lg:pl-16"
        )}
      >
        <Header title="Pessoas" description="Gerencie os membros do coral" />
        <main className="p-4 sm:p-6 space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Buscar pessoa..."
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
              Nova Pessoa
            </Button>
          </div>

          <div className="grid gap-3 sm:gap-4 grid-cols-2 md:grid-cols-4">
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs sm:text-sm text-muted-foreground">Total</p>
              <p className="text-xl sm:text-2xl font-bold text-card-foreground">{pessoas.length}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs sm:text-sm text-muted-foreground">Ativos</p>
              <p className="text-xl sm:text-2xl font-bold text-primary">{ativos}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs sm:text-sm text-muted-foreground">Inativos</p>
              <p className="text-xl sm:text-2xl font-bold text-muted-foreground">{pessoas.length - ativos}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs sm:text-sm text-muted-foreground">Filtrados</p>
              <p className="text-xl sm:text-2xl font-bold text-card-foreground">{filteredPessoas.length}</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            {isLoading ? (
              <div className="flex h-40 items-center justify-center rounded-xl border border-border bg-card text-sm text-muted-foreground">
                <Spinner className="mr-2 h-4 w-4" />
                Carregando pessoas...
              </div>
            ) : error ? (
              <div className="rounded-xl border border-dashed border-border bg-card p-4">
                <ApiErrorState error={error} />
              </div>
            ) : (
              <DataTable
                columns={[
                  { key: "descricao", header: "Descrição", render: (item) => item.nome },
                  { key: "email", header: "E-mail", className: "hidden md:table-cell" },
                  { key: "g_tipo_pessoa_id", header: "Tipo de pessoa", render: (item) => item.tipo, className: "hidden lg:table-cell" },
                  {
                    key: "g_naipe_id",
                    header: "Naipe",
                    render: (item) => <NaipeBadge naipe={item.naipe} />,
                  },
                  { key: "cpf", header: "CPF", className: "hidden xl:table-cell" },
                  {
                    key: "ativo",
                    header: "Ativo",
                    render: (item) => (
                      <span
                        className={
                          item.ativo
                            ? "inline-flex items-center rounded-full bg-primary/20 px-2 py-0.5 text-xs font-medium text-primary"
                            : "inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground"
                        }
                      >
                        {item.ativo ? "Ativo" : "Inativo"}
                      </span>
                    ),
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
                data={filteredPessoas}
              />
            )}
          </div>
        </main>
      </div>

      <ResourceFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editingItem ? "Editar pessoa" : "Nova pessoa"}
        description="Preencha os dados para salvar no endpoint g_pessoas."
        fields={pessoaFields}
        initialValues={editingItem ? { ...editingItem, descricao: editingItem.nome } : { ativo: true }}
        onSubmit={handleSubmit}
        submitLabel={editingItem ? "Atualizar pessoa" : "Criar pessoa"}
        submittingLabel={editingItem ? "Atualizando..." : "Criando..."}
      />
    </div>
  )
}
