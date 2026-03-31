"use client"

import { Filter, Plus, Search, Shield } from "lucide-react"
import { useState } from "react"

import { ResourceFormDialog, type ResourceFormField } from "@/components/resource-form-dialog"
import { ResourceActionDropdown } from "@/components/resource-action-dropdown"
import { DataTable } from "@/components/data-table"
import { Header } from "@/components/header"
import { Sidebar } from "@/components/sidebar"
import { ApiErrorState } from "@/components/api-error-state"
import { useSweetAlert } from "@/components/sweet-alert-provider"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useApiResource } from "@/hooks/use-api-resource"
import { apiResourceRequest, getErrorDescription, getErrorPresentation } from "@/lib/api"
import { cn } from "@/lib/utils"
import { mapUsuarioItem, matchesSearch } from "@/lib/resource-mappers"

const perfilColors: Record<string, string> = {
  Administrador: "bg-red-500/20 text-red-400 border-red-500/30",
  Regente: "bg-primary/20 text-primary border-primary/30",
  Coralista: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  Secretaria: "bg-amber-500/20 text-amber-400 border-amber-500/30",
}

const usuarioEndpoints = ["g_usuarios"]

export default function UsuariosPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [search, setSearch] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<ReturnType<typeof mapUsuarioItem> | null>(null)
  const { confirm, notify } = useSweetAlert()
  const { data: usuarios, isLoading, error, reload } = useApiResource({
    endpoints: usuarioEndpoints,
    mapItem: mapUsuarioItem,
  })

  const filteredUsuarios = usuarios.filter((item) => matchesSearch(item, search))
  const ativos = usuarios.filter((item) => item.ativo).length
  const usuarioFields: ResourceFormField[] = editingItem
    ? [
        { name: "email", label: "E-mail", type: "email", required: true, placeholder: "usuario@dominio.com", cols: 2 },
        {
          name: "g_pessoa_id",
          label: "Pessoa",
          type: "select",
          required: true,
          referenceEndpoint: "g_pessoas",
          referenceLabelKeys: ["descricao", "email", "cpf"],
          valueType: "number",
        },
        {
          name: "g_perfil_id",
          label: "Perfil",
          type: "select",
          required: true,
          referenceEndpoint: "g_perfis",
          referenceLabelKeys: ["descricao", "nome"],
          valueType: "number",
        },
        { name: "password", label: "Senha", placeholder: "Preencha só se quiser alterar" },
        { name: "ativo", label: "Ativo", type: "checkbox", description: "Permitir acesso do usuário ao sistema", cols: 2 },
      ]
    : [
        { name: "email", label: "E-mail", type: "email", required: true, placeholder: "usuario@dominio.com", cols: 2 },
        {
          name: "g_pessoa_id",
          label: "Pessoa",
          type: "select",
          required: true,
          referenceEndpoint: "g_pessoas",
          referenceLabelKeys: ["descricao", "email", "cpf"],
          valueType: "number",
        },
        {
          name: "g_perfil_id",
          label: "Perfil",
          type: "select",
          required: true,
          referenceEndpoint: "g_perfis",
          referenceLabelKeys: ["descricao", "nome"],
          valueType: "number",
        },
        { name: "password", label: "Senha", required: true, placeholder: "Defina a senha de acesso" },
        { name: "ativo", label: "Ativo", type: "checkbox", description: "Permitir acesso do usuário ao sistema", cols: 2 },
      ]

  async function handleSubmit(values: Record<string, unknown>) {
    const payload: Record<string, unknown> = {
      email: values.email,
      g_pessoa_id: values.g_pessoa_id,
      g_perfil_id: values.g_perfil_id,
      ativo: Boolean(values.ativo),
    }

    if (typeof values.password === "string" && values.password.trim()) {
      payload.password = values.password
    }

    try {
      await apiResourceRequest(editingItem ? `g_usuarios/${editingItem.id}` : "g_usuarios", {
        method: editingItem ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          g_usuario: payload,
        }),
      })

      await reload()
      setEditingItem(null)
      await notify({ title: editingItem ? "Usuário atualizado" : "Usuário criado", description: "A operação foi concluída com sucesso.", tone: "success" })
    } catch (apiError) {
      const presentation = getErrorPresentation(apiError)
      await notify({ title: presentation.title, description: getErrorDescription(apiError), tone: "error" })
    }
  }

  async function handleDelete(id: string) {
    const confirmed = await confirm({
      title: "Excluir usuário?",
      description: "Essa ação não pode ser desfeita.",
      confirmText: "Excluir",
      tone: "warning",
    })

    if (!confirmed) return

    try {
      await apiResourceRequest(`g_usuarios/${id}`, { method: "DELETE" })
      await reload()
      await notify({ title: "Usuário removido", description: "O registro foi excluído com sucesso.", tone: "success" })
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
        <Header title="Usuários" description="Gerencie os acessos ao sistema" />
        <main className="p-4 sm:p-6 space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Buscar usuário..."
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
              Novo Usuário
            </Button>
          </div>

          <div className="grid gap-3 sm:gap-4 grid-cols-2 md:grid-cols-4">
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs sm:text-sm text-muted-foreground">Total</p>
              <p className="text-xl sm:text-2xl font-bold text-card-foreground">{usuarios.length}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs sm:text-sm text-muted-foreground">Ativos</p>
              <p className="text-xl sm:text-2xl font-bold text-primary">{ativos}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs sm:text-sm text-muted-foreground">Inativos</p>
              <p className="text-xl sm:text-2xl font-bold text-muted-foreground">{usuarios.length - ativos}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs sm:text-sm text-muted-foreground">Filtrados</p>
              <p className="text-xl sm:text-2xl font-bold text-emerald-400">{filteredUsuarios.length}</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            {isLoading ? (
              <div className="flex h-40 items-center justify-center rounded-xl border border-border bg-card text-sm text-muted-foreground">
                <Spinner className="mr-2 h-4 w-4" />
                Carregando usuários...
              </div>
            ) : error ? (
              <div className="rounded-xl border border-dashed border-border bg-card p-4">
                <ApiErrorState error={error} />
              </div>
            ) : (
              <DataTable
                columns={[
                  {
                    key: "descricao",
                    header: "Pessoa",
                    render: (item) => (
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-primary/20 text-primary text-xs sm:text-sm font-medium">
                          {item.nome.split(" ").map((name) => name[0]).join("").slice(0, 2)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-card-foreground truncate">{item.nome}</p>
                          <p className="text-xs text-muted-foreground truncate hidden sm:block">{item.email}</p>
                        </div>
                      </div>
                    ),
                  },
                  {
                    key: "g_perfil_id",
                    header: "Perfil",
                    render: (item) => (
                      <div className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 sm:px-2.5 sm:py-1 text-xs font-medium", perfilColors[item.perfil] ?? "bg-secondary text-muted-foreground border-border")}>
                        <Shield className="h-3 w-3" />
                        <span className="hidden sm:inline">{item.perfil}</span>
                      </div>
                    ),
                  },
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
                  { key: "ultimoAcesso", header: "Último Acesso", className: "hidden md:table-cell" },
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
                data={filteredUsuarios}
              />
            )}
          </div>
        </main>
      </div>

      <ResourceFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editingItem ? "Editar usuário" : "Novo usuário"}
        description="Preencha os dados para salvar no endpoint g_usuarios."
        fields={usuarioFields}
        initialValues={editingItem ?? { ativo: true }}
        onSubmit={handleSubmit}
        submitLabel={editingItem ? "Atualizar usuário" : "Criar usuário"}
        submittingLabel={editingItem ? "Atualizando..." : "Criando..."}
      />
    </div>
  )
}
