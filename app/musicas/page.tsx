"use client"

import { FolderOpen, Music, Radio, TimerReset, Upload, Waves } from "lucide-react"
import { useState } from "react"

import { AppShell } from "@/components/app-shell"
import { ApiErrorState } from "@/components/api-error-state"
import { MusicMaterialsUploadDialog } from "@/components/music-materials-upload-dialog"
import { MusicMaterialsViewDialog } from "@/components/music-materials-view-dialog"
import { ResourceActionDropdown } from "@/components/resource-action-dropdown"
import { ResourceFormDialog, type ResourceFormField } from "@/components/resource-form-dialog"
import { useSweetAlert } from "@/components/sweet-alert-provider"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useApiResource } from "@/hooks/use-api-resource"
import { apiResourceRequest, getErrorDescription, getErrorPresentation } from "@/lib/api"
import { mapMusicaItem, matchesSearch } from "@/lib/resource-mappers"

const musicaEndpoints = ["m_musicas"]
const musicaFields: ResourceFormField[] = [
  { name: "descricao", label: "Descrição", required: true, placeholder: "Descrição da música", cols: 2 },
  { name: "tonalidade", label: "Tonalidade", placeholder: "Ex.: C, Dm, F#" },
  { name: "bpm", label: "BPM", type: "number", placeholder: "90" },
  { name: "duracao", label: "Duração", type: "time", placeholder: "00:03", cols: 2 },
]

function normalizeDurationForApi(value: unknown) {
  const duration = String(value ?? "").trim()

  if (!duration) {
    return undefined
  }

  return /^\d{2}:\d{2}$/.test(duration) ? `${duration}:00` : duration
}

export default function MusicasPage() {
  const [search, setSearch] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false)
  const [materialsDialogOpen, setMaterialsDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<ReturnType<typeof mapMusicaItem> | null>(null)
  const [uploadingItem, setUploadingItem] = useState<ReturnType<typeof mapMusicaItem> | null>(null)
  const [viewingMaterialsItem, setViewingMaterialsItem] = useState<ReturnType<typeof mapMusicaItem> | null>(null)
  const { confirm, notify } = useSweetAlert()
  const { data: musicas, isLoading, error, reload } = useApiResource({
    endpoints: musicaEndpoints,
    mapItem: mapMusicaItem,
  })

  const filteredMusicas = musicas.filter((item) => matchesSearch(item, search))
  const musicasComBpm = musicas.filter((item) => (item.bpm ?? 0) > 0).length
  const musicasComTonalidade = musicas.filter((item) => item.tonalidade?.trim()).length
  const duracaoMedia =
    musicas.length > 0
      ? Math.round(musicas.reduce((total, item) => total + (item.duracaoSegundos ?? 0), 0) / musicas.length)
      : 0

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
              duracao: normalizeDurationForApi(values.duracao),
            },
          }),
        })

      await reload()
      setEditingItem(null)
      await notify({
        title: editingItem ? "Música atualizada" : "Música criada",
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
      title: "Excluir música?",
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
        title: "Música removida",
        description: "O registro foi excluído com sucesso.",
        tone: "success",
      })
    } catch (apiError) {
      const presentation = getErrorPresentation(apiError)
      await notify({ title: presentation.title, description: getErrorDescription(apiError), tone: "error" })
    }
  }

  async function handleUploadMaterials(
    materials: Array<{
      descricao: string
      tipo: string
      g_instrumento_naipe_id: string
      arquivo: File | null
    }>
  ) {
    if (!uploadingItem) {
      return
    }

    const invalidItem = materials.find(
      (item) =>
        !item.descricao.trim() ||
        !item.tipo.trim() ||
        !item.g_instrumento_naipe_id.trim() ||
        !item.arquivo
    )

    if (invalidItem) {
      await notify({
        title: "Dados inválidos",
        description: "Preencha descrição, tipo, vínculo instrumento x naipe e arquivo em todos os materiais.",
        tone: "error",
      })
      throw new Error("Upload inválido")
    }

    const formData = new FormData()

    materials.forEach((item) => {
      formData.append("materiais[][descricao]", item.descricao.trim())
      formData.append("materiais[][tipo]", item.tipo)
      formData.append("materiais[][g_instrumento_naipe_id]", item.g_instrumento_naipe_id)
      if (item.arquivo) {
        formData.append("materiais[][arquivo]", item.arquivo)
      }
    })

    try {
      await apiResourceRequest(`m_musicas/${uploadingItem.id}/upload_materiais`, {
        method: "POST",
        body: formData,
      })

      await notify({
        title: "Materiais enviados",
        description: "Os arquivos foram enviados com sucesso para a música selecionada.",
        tone: "success",
      })
    } catch (apiError) {
      const presentation = getErrorPresentation(apiError)
      await notify({ title: presentation.title, description: getErrorDescription(apiError), tone: "error" })
      throw apiError
    }
  }

  return (
    <AppShell
      title="Músicas"
      description="Gerencie as músicas cadastradas no sistema."
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
        <div className="relative">
          <Radio className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por descrição, tonalidade ou bpm..."
            className="w-full sm:w-72 pl-9 bg-secondary border-border"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <Button
          className="gap-2 w-full sm:w-auto"
          onClick={() => {
            setEditingItem(null)
            setDialogOpen(true)
          }}
        >
          <Music className="h-4 w-4" />
          Nova Música
        </Button>
      </div>

      <div className="grid gap-3 sm:gap-4 grid-cols-2 md:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs sm:text-sm text-muted-foreground">Total de músicas</p>
          <p className="text-xl sm:text-2xl font-bold text-card-foreground">{musicas.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs sm:text-sm text-muted-foreground">Com BPM informado</p>
          <p className="text-xl sm:text-2xl font-bold text-primary">{musicasComBpm}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs sm:text-sm text-muted-foreground">Com tonalidade</p>
          <p className="text-xl sm:text-2xl font-bold text-amber-400">{musicasComTonalidade}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs sm:text-sm text-muted-foreground">Duração média</p>
          <p className="text-xl sm:text-2xl font-bold text-blue-400">
            {duracaoMedia > 0
              ? `${String(Math.floor(duracaoMedia / 3600)).padStart(2, "0")}:${String(Math.floor((duracaoMedia % 3600) / 60)).padStart(2, "0")}`
              : "--:--"}
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-40 items-center justify-center rounded-xl border border-border bg-card text-sm text-muted-foreground">
          <Spinner className="mr-2 h-4 w-4" />
          Carregando músicas...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-4">
          <ApiErrorState error={error} />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredMusicas.map((musica) => (
            <div
              key={musica.id}
              className="group rounded-xl border border-border bg-card p-4 sm:p-6 transition-all hover:border-primary/50 hover:shadow-md"
            >
              <div className="mb-4 flex items-start justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
                  <Music className="h-5 w-5 text-primary" />
                </div>
                <div className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                  <ResourceActionDropdown
                    actions={[
                      {
                        label: "Ver materiais",
                        icon: FolderOpen,
                        onSelect: () => {
                          setViewingMaterialsItem(musica)
                          setMaterialsDialogOpen(true)
                        },
                      },
                      {
                        label: "Upload materiais",
                        icon: Upload,
                        onSelect: () => {
                          setUploadingItem(musica)
                          setUploadDialogOpen(true)
                        },
                      },
                    ]}
                    onEdit={() => {
                      setEditingItem(musica)
                      setDialogOpen(true)
                    }}
                    onDelete={() => handleDelete(musica.id)}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <h3 className="text-lg font-semibold text-card-foreground">{musica.descricao ?? musica.titulo}</h3>
                  <p className="text-sm text-muted-foreground">Cadastro de música</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center rounded-full border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground">
                    {musica.tonalidade?.trim() ? `Tonalidade ${musica.tonalidade}` : "Sem tonalidade"}
                  </span>
                  <span className="inline-flex items-center rounded-full border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground">
                    {musica.bpm ? `${musica.bpm} BPM` : "Sem BPM"}
                  </span>
                  <span className="inline-flex items-center rounded-full border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground">
                    {musica.duracao || "Sem duração"}
                  </span>
                </div>

                <div className="rounded-xl bg-secondary/50 p-4 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="inline-flex items-center gap-2 text-muted-foreground">
                      <Waves className="h-3.5 w-3.5" />
                      Tonalidade
                    </span>
                    <span className="font-medium text-card-foreground">{musica.tonalidade || "-"}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="inline-flex items-center gap-2 text-muted-foreground">
                      <Radio className="h-3.5 w-3.5" />
                      BPM
                    </span>
                    <span className="font-medium text-card-foreground">{musica.bpm || "-"}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="inline-flex items-center gap-2 text-muted-foreground">
                      <TimerReset className="h-3.5 w-3.5" />
                      Duração
                    </span>
                    <span className="font-medium text-card-foreground">{musica.duracao || "-"}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ResourceFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editingItem ? "Editar música" : "Nova música"}
        description="Preencha os dados da música."
        fields={musicaFields}
        initialValues={editingItem ? {
          descricao: editingItem.descricao ?? editingItem.titulo,
          tonalidade: editingItem.tonalidade,
          bpm: editingItem.bpm,
          duracao: editingItem.duracao !== "Não informada" ? editingItem.duracao : "",
        } : {}}
        onSubmit={handleSubmit}
        submitLabel={editingItem ? "Atualizar música" : "Criar música"}
        submittingLabel={editingItem ? "Atualizando..." : "Criando..."}
      />

      <MusicMaterialsUploadDialog
        open={uploadDialogOpen}
        onOpenChange={(open) => {
          setUploadDialogOpen(open)
          if (!open) {
            setUploadingItem(null)
          }
        }}
        musicTitle={uploadingItem?.descricao ?? uploadingItem?.titulo ?? "Música"}
        onSubmit={handleUploadMaterials}
      />

      <MusicMaterialsViewDialog
        open={materialsDialogOpen}
        onOpenChange={(open) => {
          setMaterialsDialogOpen(open)
          if (!open) {
            setViewingMaterialsItem(null)
          }
        }}
        musicId={viewingMaterialsItem?.id}
        musicTitle={viewingMaterialsItem?.descricao ?? viewingMaterialsItem?.titulo ?? "Música"}
      />
    </AppShell>
  )
}
