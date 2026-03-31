"use client"

import { MinusCircle, Music, Plus, Upload } from "lucide-react"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
import { apiResourceRequest, extractCollection, getRecord, getString } from "@/lib/api"

interface UploadMaterialDraft {
  descricao: string
  tipo: string
  g_instrumento_id: string
  g_instrumento_naipe_id: string
  arquivo: File | null
}

interface UploadReferenceOption {
  value: string
  label: string
}

interface MusicMaterialsUploadDialogProps {
  open: boolean
  musicTitle: string
  onOpenChange: (open: boolean) => void
  onSubmit: (materials: UploadMaterialDraft[]) => Promise<void>
}

const tipoOptions = [
  { value: "Partitura", label: "Partitura" },
  { value: "Áudio", label: "Áudio" },
  { value: "Letra", label: "Letra" },
]

function createEmptyDraft(): UploadMaterialDraft {
  return {
    descricao: "",
    tipo: "",
    g_instrumento_id: "",
    g_instrumento_naipe_id: "",
    arquivo: null,
  }
}

function toInstrumentOptions(records: Record<string, unknown>[]) {
  return records.map((record) => ({
    value: String(record.id ?? ""),
    label: getString(record, ["descricao", "nome"], String(record.id ?? "Sem descrição")),
  }))
}

function toInstrumentoNaipeOptions(records: Record<string, unknown>[]) {
  return records.map((record) => ({
    value: String(record.id ?? ""),
    label: `${getString(getRecord(record, ["g_instrumento", "instrumento"]) ?? {}, ["descricao", "nome"], "Instrumento")} - ${getString(getRecord(record, ["g_naipe", "naipe"]) ?? {}, ["descricao", "nome"], "Naipe")}`,
  }))
}

export function MusicMaterialsUploadDialog({
  open,
  musicTitle,
  onOpenChange,
  onSubmit,
}: MusicMaterialsUploadDialogProps) {
  const [items, setItems] = useState<UploadMaterialDraft[]>([createEmptyDraft()])
  const [instrumentOptions, setInstrumentOptions] = useState<UploadReferenceOption[]>([])
  const [instrumentoNaipeOptionsByInstrument, setInstrumentoNaipeOptionsByInstrument] = useState<Record<string, UploadReferenceOption[]>>({})

  useEffect(() => {
    if (!open) {
      return
    }

    setItems([createEmptyDraft()])

    let ignore = false

    async function loadReferences() {
      const payload = await apiResourceRequest<unknown>("g_instrumentos")
      const instrumentos = extractCollection(payload)

      if (!ignore) {
        setInstrumentOptions(toInstrumentOptions(instrumentos))
        setInstrumentoNaipeOptionsByInstrument({})
      }
    }

    loadReferences().catch(() => {
      if (!ignore) {
        setInstrumentOptions([])
        setInstrumentoNaipeOptionsByInstrument({})
      }
    })

    return () => {
      ignore = true
    }
  }, [open])

  async function loadInstrumentoNaipes(instrumentId: string) {
    if (!instrumentId || instrumentoNaipeOptionsByInstrument[instrumentId]) {
      return
    }

    const payload = await apiResourceRequest<unknown>(`g_instrumentos_naipes?q[g_instrumento_id_eq]=${instrumentId}`)
    const records = extractCollection(payload)

    setInstrumentoNaipeOptionsByInstrument((current) => ({
      ...current,
      [instrumentId]: toInstrumentoNaipeOptions(records),
    }))
  }

  function updateItem(index: number, nextValue: Partial<UploadMaterialDraft>) {
    setItems((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...nextValue } : item))
    )
  }

  async function handleInstrumentChange(index: number, instrumentId: string) {
    updateItem(index, {
      g_instrumento_id: instrumentId,
      g_instrumento_naipe_id: "",
    })

    try {
      await loadInstrumentoNaipes(instrumentId)
    } catch {
      setInstrumentoNaipeOptionsByInstrument((current) => ({
        ...current,
        [instrumentId]: [],
      }))
    }
  }

  function addItem() {
    setItems((current) => [...current, createEmptyDraft()])
  }

  function removeItem(index: number) {
    setItems((current) => (current.length === 1 ? current : current.filter((_, itemIndex) => itemIndex !== index)))
  }

  async function handleSubmit() {
    await onSubmit(items)
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-3xl">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle className="flex items-center gap-2 text-xl">
            <Music className="h-5 w-5 text-primary" />
            Upload de materiais
          </SheetTitle>
          <SheetDescription>
            Envie materiais para <strong>{musicTitle}</strong> usando o endpoint de upload em lote.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 px-4 py-5">
          {items.map((item, index) => (
            <div key={`upload-item-${index}`} className="space-y-4 rounded-2xl border border-border bg-secondary/20 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-card-foreground">Material {index + 1}</p>
                  <p className="text-xs text-muted-foreground">Informe os dados e selecione o arquivo.</p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="gap-2 text-muted-foreground"
                  onClick={() => removeItem(index)}
                  disabled={items.length === 1}
                >
                  <MinusCircle className="h-4 w-4" />
                  Remover
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-card-foreground">Descrição</label>
                  <Input
                    value={item.descricao}
                    onChange={(event) => updateItem(index, { descricao: event.target.value })}
                    placeholder="Descrição do material"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-card-foreground">Tipo</label>
                  <Select value={item.tipo} onValueChange={(value) => updateItem(index, { tipo: value })}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Selecione o tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      {tipoOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-card-foreground">Instrumento</label>
                  <Select value={item.g_instrumento_id} onValueChange={(value) => void handleInstrumentChange(index, value)}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Selecione o instrumento" />
                    </SelectTrigger>
                    <SelectContent>
                      {instrumentOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-card-foreground">Instrumento x Naipe</label>
                  <Select value={item.g_instrumento_naipe_id} onValueChange={(value) => updateItem(index, { g_instrumento_naipe_id: value })}>
                    <SelectTrigger className="w-full" disabled={!item.g_instrumento_id}>
                      <SelectValue placeholder={item.g_instrumento_id ? "Selecione o vínculo" : "Escolha o instrumento primeiro"} />
                    </SelectTrigger>
                    <SelectContent>
                      {(instrumentoNaipeOptionsByInstrument[item.g_instrumento_id] ?? []).map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-card-foreground">Arquivo</label>
                  <Input
                    type="file"
                    onChange={(event) => updateItem(index, { arquivo: event.target.files?.[0] ?? null })}
                  />
                </div>
              </div>
            </div>
          ))}

          <Button type="button" variant="outline" className="gap-2" onClick={addItem}>
            <Plus className="h-4 w-4" />
            Adicionar material
          </Button>
        </div>

        <SheetFooter className="border-t border-border bg-background/95">
          <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="button" className="gap-2" onClick={handleSubmit}>
              <Upload className="h-4 w-4" />
              Enviar materiais
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
