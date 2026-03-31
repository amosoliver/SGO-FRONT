"use client"

import { AlertCircle, CheckCircle2, Filter, Plus, Search, Shield, UserSearch } from "lucide-react"
import { useEffect, useMemo, useState } from "react"

import { ApiErrorState } from "@/components/api-error-state"
import { DataTable } from "@/components/data-table"
import { Header } from "@/components/header"
import { ResourceActionDropdown } from "@/components/resource-action-dropdown"
import { Sidebar } from "@/components/sidebar"
import { useSweetAlert } from "@/components/sweet-alert-provider"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"
import { useApiResource } from "@/hooks/use-api-resource"
import {
  apiResourceRequest,
  extractCollection,
  getErrorDescription,
  getErrorPresentation,
  getString,
  type ApiRecord,
} from "@/lib/api"
import { mapUsuarioItem, matchesSearch } from "@/lib/resource-mappers"
import { cn } from "@/lib/utils"

const perfilColors: Record<string, string> = {
  Administrador: "bg-red-500/20 text-red-400 border-red-500/30",
  Regente: "bg-primary/20 text-primary border-primary/30",
  Coralista: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  Secretaria: "bg-amber-500/20 text-amber-400 border-amber-500/30",
}

type UsuarioDialogMode = "create" | "edit" | "profile"
const usuarioEndpoints = ["g_usuarios"]
const perfilEndpoints = ["g_perfis"]
const tipoPessoaEndpoints = ["g_tipos_pessoa"]
const igrejaEndpoints = ["g_igrejas"]

type SelectOption = {
  value: string
  label: string
}

type UserFormState = {
  email: string
  password: string
  cpf: string
  descricao: string
  g_tipo_pessoa_id: string
  g_igreja_id: string
  g_perfil_id: string
  ativo: boolean
}

function mapApiRecord(item: ApiRecord) {
  return item
}

const initialFormState: UserFormState = {
  email: "",
  password: "",
  cpf: "",
  descricao: "",
  g_tipo_pessoa_id: "",
  g_igreja_id: "",
  g_perfil_id: "",
  ativo: true,
}

function normalizeCpf(value: string) {
  return value.replace(/\D/g, "")
}

function formatCpf(value: string) {
  const cpf = normalizeCpf(value).slice(0, 11)

  if (cpf.length <= 3) return cpf
  if (cpf.length <= 6) return `${cpf.slice(0, 3)}.${cpf.slice(3)}`
  if (cpf.length <= 9) return `${cpf.slice(0, 3)}.${cpf.slice(3, 6)}.${cpf.slice(6)}`
  return `${cpf.slice(0, 3)}.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-${cpf.slice(9)}`
}

function mapOptions(records: ApiRecord[], keys: string[]) {
  return records.map((record) => ({
    value: String(record.id ?? ""),
    label: getString(record, keys, String(record.id ?? "Sem descrição")),
  }))
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

export default function UsuariosPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [search, setSearch] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<ReturnType<typeof mapUsuarioItem> | null>(null)
  const [dialogMode, setDialogMode] = useState<UsuarioDialogMode>("create")
  const [form, setForm] = useState<UserFormState>(initialFormState)
  const [personLookupLoading, setPersonLookupLoading] = useState(false)
  const [personLookupMessage, setPersonLookupMessage] = useState("")
  const [personLookupError, setPersonLookupError] = useState("")
  const [personResolved, setPersonResolved] = useState(false)
  const [foundPersonId, setFoundPersonId] = useState<number | null>(null)
  const { confirm, notify } = useSweetAlert()
  const { data: usuarios, isLoading, error, reload } = useApiResource({
    endpoints: usuarioEndpoints,
    mapItem: mapUsuarioItem,
  })
  const { data: perfisRaw, isLoading: perfisLoading } = useApiResource({
    endpoints: perfilEndpoints,
    mapItem: mapApiRecord,
  })
  const { data: tiposPessoaRaw, isLoading: tiposPessoaLoading } = useApiResource({
    endpoints: tipoPessoaEndpoints,
    mapItem: mapApiRecord,
  })
  const { data: igrejasRaw, isLoading: igrejasLoading } = useApiResource({
    endpoints: igrejaEndpoints,
    mapItem: mapApiRecord,
  })

  const filteredUsuarios = usuarios.filter((item) => matchesSearch(item, search))
  const ativos = usuarios.filter((item) => item.ativo).length
  const referencesLoading = perfisLoading || tiposPessoaLoading || igrejasLoading
  const perfilOptions = useMemo(() => mapOptions(perfisRaw, ["descricao", "nome"]), [perfisRaw])
  const tipoPessoaOptions = useMemo(() => mapOptions(tiposPessoaRaw, ["descricao", "nome"]), [tiposPessoaRaw])
  const igrejaOptions = useMemo(() => mapOptions(igrejasRaw, ["descricao", "nome"]), [igrejasRaw])
  const normalizedCpf = normalizeCpf(form.cpf)
  const cpfError = dialogMode !== "profile" && form.cpf && normalizedCpf.length !== 11
    ? "Informe um CPF com 11 dígitos."
    : ""
  const emailError = dialogMode !== "profile" && form.email && !isValidEmail(form.email)
    ? "Informe um e-mail válido."
    : ""
  const nomeError = dialogMode !== "profile" && personResolved && !foundPersonId && !form.descricao.trim()
    ? "Informe o nome da pessoa."
    : ""
  const tipoPessoaError = dialogMode !== "profile" && personResolved && !foundPersonId && !form.g_tipo_pessoa_id
    ? "Selecione o tipo de pessoa."
    : ""
  const senhaError = dialogMode !== "profile" && !editingItem && !form.password.trim()
    ? "Defina a senha inicial do usuário."
    : ""

  const currentDialogTitle = useMemo(() => {
    if (dialogMode === "profile") {
      return "Vincular Usuário a Perfil"
    }

    return editingItem ? "Editar Usuário" : "Novo Usuário"
  }, [dialogMode, editingItem])

  useEffect(() => {
    if (!dialogOpen) {
      return
    }

    if (!editingItem) {
      setForm(initialFormState)
      setFoundPersonId(null)
      setPersonResolved(false)
      setPersonLookupError("")
      setPersonLookupMessage("Informe o CPF e clique em buscar.")
      return
    }

    const currentEditingItem = editingItem
    let ignore = false

    async function loadPerson() {
      setPersonLookupLoading(true)
      setPersonLookupError("")

      try {
        const response = await apiResourceRequest<{ data?: ApiRecord }>(`g_pessoas/${currentEditingItem.g_pessoa_id}`)
        const person = response.data

        if (!ignore) {
          setForm({
            email: currentEditingItem.email,
            password: "",
            cpf: formatCpf(String(person?.cpf ?? currentEditingItem.cpf ?? "")),
            descricao: String(person?.descricao ?? currentEditingItem.nome ?? ""),
            g_tipo_pessoa_id: String(person?.g_tipo_pessoa_id ?? ""),
            g_igreja_id: String(person?.g_igreja_id ?? ""),
            g_perfil_id: String(currentEditingItem.g_perfil_id ?? ""),
            ativo: currentEditingItem.ativo,
          })
          setFoundPersonId(Number(person?.id ?? currentEditingItem.g_pessoa_id ?? 0) || null)
          setPersonResolved(true)
          setPersonLookupMessage("Pessoa encontrada. Ajuste os dados se precisar.")
        }
      } catch (apiError) {
        if (!ignore) {
          setForm({
            email: currentEditingItem.email,
            password: "",
            cpf: formatCpf(String(currentEditingItem.cpf ?? "")),
            descricao: currentEditingItem.nome,
            g_tipo_pessoa_id: "",
            g_igreja_id: "",
            g_perfil_id: String(currentEditingItem.g_perfil_id ?? ""),
            ativo: currentEditingItem.ativo,
          })
          setFoundPersonId(currentEditingItem.g_pessoa_id ?? null)
          setPersonResolved(true)
          setPersonLookupError(getErrorDescription(apiError))
          setPersonLookupMessage("Não foi possível carregar todos os dados da pessoa, mas você pode ajustar manualmente.")
        }
      } finally {
        if (!ignore) {
          setPersonLookupLoading(false)
        }
      }
    }

    if (dialogMode === "profile") {
      setForm({
        ...initialFormState,
        email: currentEditingItem.email,
        cpf: formatCpf(String(currentEditingItem.cpf ?? "")),
        descricao: currentEditingItem.nome,
        g_perfil_id: String(currentEditingItem.g_perfil_id ?? ""),
        ativo: currentEditingItem.ativo,
      })
      setFoundPersonId(currentEditingItem.g_pessoa_id ?? null)
      setPersonResolved(true)
      setPersonLookupError("")
      setPersonLookupMessage("Atualize o perfil do usuário selecionado.")
      return
    }

    loadPerson()

    return () => {
      ignore = true
    }
  }, [dialogOpen, dialogMode, editingItem])

  function updateForm<K extends keyof UserFormState>(key: K, value: UserFormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function lookupPersonByCpf() {
    const normalizedCpf = normalizeCpf(form.cpf)

    if (normalizedCpf.length !== 11) {
      setPersonResolved(false)
      setFoundPersonId(null)
      setPersonLookupMessage("")
      setPersonLookupError("Informe um CPF com 11 dígitos.")
      return
    }

    try {
      setPersonLookupLoading(true)
      setPersonLookupError("")
      setPersonLookupMessage("")

      const response = await apiResourceRequest<Record<string, unknown>>("g_pessoas?per_page=1000")
      const items = extractCollection(response)
      const person = items.find((item) => normalizeCpf(String(item.cpf ?? "")) === normalizedCpf)

      if (person) {
        setFoundPersonId(Number(person.id ?? 0) || null)
        setPersonResolved(true)
        setForm((current) => ({
          ...current,
          cpf: formatCpf(normalizedCpf),
          descricao: String(person.descricao ?? current.descricao ?? ""),
          email: current.email || String(person.email ?? ""),
          g_tipo_pessoa_id: String(person.g_tipo_pessoa_id ?? ""),
          g_igreja_id: String(person.g_igreja_id ?? ""),
          ativo: typeof person.ativo === "boolean" ? person.ativo : current.ativo,
        }))
        setPersonLookupMessage("Pessoa encontrada. Os dados foram carregados para conferência e ajuste.")
        return
      }

      setFoundPersonId(null)
      setPersonResolved(true)
      setForm((current) => ({
        ...current,
        cpf: formatCpf(normalizedCpf),
        descricao: "",
        g_tipo_pessoa_id: "",
        g_igreja_id: "",
      }))
      setPersonLookupMessage("Pessoa não encontrada. Preencha os dados abaixo para criar junto com o usuário.")
    } catch (apiError) {
      setPersonResolved(false)
      setFoundPersonId(null)
      setPersonLookupError(getErrorDescription(apiError))
    } finally {
      setPersonLookupLoading(false)
    }
  }

  async function handleSubmit() {
    const isProfileMode = dialogMode === "profile"

    if (!form.g_perfil_id) {
      await notify({ title: "Perfil obrigatório", description: "Selecione um perfil para continuar.", tone: "error" })
      return
    }

    if (!isProfileMode && !form.email.trim()) {
      await notify({ title: "E-mail obrigatório", description: "Informe o e-mail do usuário.", tone: "error" })
      return
    }

    if (!isProfileMode && !isValidEmail(form.email)) {
      await notify({ title: "E-mail inválido", description: "Informe um e-mail válido para continuar.", tone: "error" })
      return
    }

    if (!isProfileMode && !editingItem && !form.password.trim()) {
      await notify({ title: "Senha obrigatória", description: "Defina a senha do novo usuário.", tone: "error" })
      return
    }

    if (!isProfileMode && normalizeCpf(form.cpf).length !== 11) {
      await notify({ title: "CPF inválido", description: "Informe um CPF válido e faça a busca.", tone: "error" })
      return
    }

    if (!isProfileMode && !personResolved) {
      await notify({ title: "Buscar CPF", description: "Busque o CPF antes de salvar o usuário.", tone: "error" })
      return
    }

    if (!isProfileMode && !foundPersonId) {
      if (!form.descricao.trim()) {
        await notify({ title: "Nome obrigatório", description: "Informe o nome da pessoa.", tone: "error" })
        return
      }

      if (!form.g_tipo_pessoa_id) {
        await notify({ title: "Tipo obrigatório", description: "Selecione o tipo de pessoa.", tone: "error" })
        return
      }
    }

    const payload: Record<string, unknown> = {
      g_perfil_id: Number(form.g_perfil_id),
      ativo: form.ativo,
    }

    if (isProfileMode && editingItem) {
      payload.email = editingItem.email
      payload.g_pessoa_id = editingItem.g_pessoa_id
    } else {
      payload.email = form.email.trim()
    }

    if (form.password.trim()) {
      payload.password = form.password
    }

    if (!isProfileMode) {
      if (foundPersonId) {
        payload.g_pessoa_id = foundPersonId
        payload.cpf = normalizeCpf(form.cpf)
        payload.descricao = form.descricao.trim() || undefined
      } else {
        payload.g_pessoa = {
          descricao: form.descricao.trim(),
          cpf: normalizeCpf(form.cpf),
          email: form.email.trim(),
          ativo: form.ativo,
          g_tipo_pessoa_id: form.g_tipo_pessoa_id ? Number(form.g_tipo_pessoa_id) : undefined,
          g_igreja_id: form.g_igreja_id ? Number(form.g_igreja_id) : undefined,
        }
      }
    }

    try {
      await apiResourceRequest(editingItem ? `g_usuarios/${editingItem.id}` : "g_usuarios", {
        method: editingItem ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ g_usuario: payload }),
      })

      await reload()
      setDialogOpen(false)
      setEditingItem(null)
      setDialogMode("create")
      await notify({
        title: isProfileMode ? "Perfil vinculado" : editingItem ? "Usuário atualizado" : "Usuário criado",
        description: isProfileMode
          ? "O usuário foi vinculado ao perfil selecionado."
          : "A operação foi concluída com sucesso.",
        tone: "success",
      })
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
                setDialogMode("create")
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
                        actions={[
                          {
                            label: "Vincular perfil",
                            icon: Shield,
                            onSelect: () => {
                              setDialogMode("profile")
                              setEditingItem(item)
                              setDialogOpen(true)
                            },
                          },
                        ]}
                        onEdit={() => {
                          setDialogMode("edit")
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

      <Sheet open={dialogOpen} onOpenChange={setDialogOpen}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-2xl">
          <SheetHeader className="border-b border-border pb-4">
            <SheetTitle className="text-xl">{currentDialogTitle}</SheetTitle>
            <SheetDescription>
              {dialogMode === "profile"
                ? "Atualize apenas o perfil do usuário selecionado."
                : "Informe o CPF primeiro para localizar a pessoa antes de concluir o cadastro."}
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-5 px-4 py-5">
            {dialogMode !== "profile" ? (
              <>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto]">
                  <div className="grid gap-2">
                    <Label htmlFor="cpf">CPF</Label>
                    <Input
                      id="cpf"
                      value={form.cpf}
                      onChange={(event) => updateForm("cpf", formatCpf(event.target.value))}
                      placeholder="000.000.000-00"
                    />
                  </div>
                  <div className="flex items-end">
                    <Button
                      type="button"
                      variant="outline"
                      className="gap-2"
                      onClick={lookupPersonByCpf}
                      disabled={personLookupLoading}
                    >
                      <UserSearch className="h-4 w-4" />
                      {personLookupLoading ? "Buscando..." : "Buscar CPF"}
                    </Button>
                  </div>
                </div>

                {personLookupMessage ? (
                  <Alert
                    className={cn(
                      "border px-4 py-3",
                      foundPersonId
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                    )}
                  >
                    {foundPersonId ? <CheckCircle2 /> : <AlertCircle />}
                    <AlertTitle>{foundPersonId ? "Pessoa encontrada" : "Pessoa não encontrada"}</AlertTitle>
                    <AlertDescription className={cn(foundPersonId ? "text-emerald-700/90 dark:text-emerald-300/90" : "text-amber-700/90 dark:text-amber-300/90")}>
                      {personLookupMessage}
                    </AlertDescription>
                  </Alert>
                ) : null}

                {personLookupError ? (
                  <Alert variant="destructive" className="border-destructive/30 bg-destructive/10">
                    <AlertCircle />
                    <AlertTitle>Falha ao buscar CPF</AlertTitle>
                    <AlertDescription className="text-destructive/90">
                      {personLookupError}
                    </AlertDescription>
                  </Alert>
                ) : null}
              </>
            ) : null}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="grid gap-2 md:col-span-2">
                <Label htmlFor="email">E-mail do usuário</Label>
                <Input
                  id="email"
                  value={form.email}
                  onChange={(event) => updateForm("email", event.target.value)}
                  placeholder="usuario@dominio.com"
                  disabled={dialogMode === "profile"}
                  className={cn(emailError && "border-destructive focus-visible:ring-destructive/20")}
                />
                {emailError ? <p className="text-sm text-destructive">{emailError}</p> : null}
              </div>

              {dialogMode !== "profile" ? (
                <>
                  <div className="grid gap-2 md:col-span-2">
                    <Label htmlFor="descricao">Nome da pessoa</Label>
                    <Input
                      id="descricao"
                      value={form.descricao}
                      onChange={(event) => updateForm("descricao", event.target.value)}
                      placeholder="Nome completo"
                      className={cn(nomeError && "border-destructive focus-visible:ring-destructive/20")}
                    />
                    {nomeError ? <p className="text-sm text-destructive">{nomeError}</p> : null}
                  </div>

                  <div className="grid gap-2">
                    <Label>Tipo de pessoa</Label>
                    <Select
                      value={form.g_tipo_pessoa_id}
                      onValueChange={(value) => updateForm("g_tipo_pessoa_id", value)}
                      disabled={referencesLoading}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Selecione o tipo" />
                      </SelectTrigger>
                      <SelectContent>
                        {tipoPessoaOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {tipoPessoaError ? <p className="text-sm text-destructive">{tipoPessoaError}</p> : null}
                  </div>

                  <div className="grid gap-2">
                    <Label>Igreja</Label>
                    <Select
                      value={form.g_igreja_id}
                      onValueChange={(value) => updateForm("g_igreja_id", value)}
                      disabled={referencesLoading}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Selecione a igreja" />
                      </SelectTrigger>
                      <SelectContent>
                        {igrejaOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </>
              ) : null}

              <div className="grid gap-2">
                <Label>Perfil</Label>
                <Select
                  value={form.g_perfil_id}
                  onValueChange={(value) => updateForm("g_perfil_id", value)}
                  disabled={referencesLoading}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Selecione o perfil" />
                  </SelectTrigger>
                  <SelectContent>
                    {perfilOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {dialogMode !== "profile" ? (
                <div className="grid gap-2">
                  <Label htmlFor="password">Senha</Label>
                  <Input
                    id="password"
                    type="password"
                    value={form.password}
                    onChange={(event) => updateForm("password", event.target.value)}
                    placeholder={editingItem ? "Preencha só se quiser alterar" : "Defina a senha de acesso"}
                    className={cn(senhaError && "border-destructive focus-visible:ring-destructive/20")}
                  />
                  {senhaError ? <p className="text-sm text-destructive">{senhaError}</p> : null}
                </div>
              ) : null}

              <div className="md:col-span-2">
                <label className="flex items-center gap-3 rounded-xl border border-border bg-secondary/40 px-4 py-3 text-sm">
                  <Checkbox
                    checked={form.ativo}
                    onCheckedChange={(checked) => updateForm("ativo", Boolean(checked))}
                  />
                  <span>Permitir acesso do usuário ao sistema</span>
                </label>
              </div>
            </div>
          </div>

          <SheetFooter className="border-t border-border bg-background/95">
            <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancelar
              </Button>
              <Button type="button" onClick={handleSubmit} disabled={referencesLoading || personLookupLoading}>
                {dialogMode === "profile"
                  ? "Vincular perfil"
                  : editingItem
                    ? "Atualizar usuário"
                    : "Criar usuário"}
              </Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}
