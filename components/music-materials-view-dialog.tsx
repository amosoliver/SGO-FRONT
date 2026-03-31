"use client"

import { FileText, Link as LinkIcon, Loader2, Music2 } from "lucide-react"
import { useEffect, useState } from "react"

import { NaipeBadge } from "@/components/naipe-badge"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { type ApiRecord, apiResourceRequest, extractCollection } from "@/lib/api"
import { mapMaterialItem, type MaterialItem } from "@/lib/resource-mappers"

interface MusicMaterialsViewDialogProps {
  open: boolean
  musicId?: string
  musicTitle: string
  onOpenChange: (open: boolean) => void
}

export function MusicMaterialsViewDialog({
  open,
  musicId,
  musicTitle,
  onOpenChange,
}: MusicMaterialsViewDialogProps) {
  const [materials, setMaterials] = useState<MaterialItem[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open || !musicId) {
      return
    }

    let ignore = false
    const currentMusicId = musicId

    async function loadMaterials() {
      setIsLoading(true)
      setError(null)

      try {
        const query = new URLSearchParams({ "q[m_musica_id_eq]": currentMusicId }).toString()
        const payload = await apiResourceRequest<ApiRecord>(`m_materiais?${query}`)
        const nestedMaterials = extractCollection(payload)

        if (!ignore) {
          setMaterials(nestedMaterials.map((item, index) => mapMaterialItem(item, index)))
        }
      } catch (loadError) {
        if (!ignore) {
          setMaterials([])
          setError(loadError instanceof Error ? loadError.message : "Não foi possível carregar os materiais.")
        }
      } finally {
        if (!ignore) {
          setIsLoading(false)
        }
      }
    }

    loadMaterials()

    return () => {
      ignore = true
    }
  }, [musicId, open])

  const groupedMaterials = materials.reduce<Record<string, Record<string, MaterialItem[]>>>((accumulator, material) => {
    const instrumento = material.instrumento || "Instrumento não informado"
    const naipe = material.naipe || "Naipe não informado"

    if (!accumulator[instrumento]) {
      accumulator[instrumento] = {}
    }

    if (!accumulator[instrumento][naipe]) {
      accumulator[instrumento][naipe] = []
    }

    accumulator[instrumento][naipe].push(material)
    return accumulator
  }, {})

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-3xl">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle className="flex items-center gap-2 text-xl">
            <Music2 className="h-5 w-5 text-primary" />
            Materiais da música
          </SheetTitle>
          <SheetDescription>
            Visualize os materiais vinculados a <strong>{musicTitle}</strong>.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 px-4 py-5">
          {isLoading ? (
            <div className="flex h-32 items-center justify-center rounded-xl border border-border bg-card text-sm text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Carregando materiais...
            </div>
          ) : error ? (
            <div className="rounded-xl border border-dashed border-border bg-card p-4 text-sm text-muted-foreground">
              {error}
            </div>
          ) : materials.length === 0 ? (
            <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 text-center text-sm text-muted-foreground">
              Nenhum material encontrado para esta música.
            </div>
          ) : (
            <div className="space-y-3">
              {Object.entries(groupedMaterials).map(([instrumento, naipes]) => (
                <div key={instrumento} className="rounded-2xl border border-border bg-card p-4">
                  <div className="mb-4 flex items-center justify-between gap-3 border-b border-border pb-3">
                    <div>
                      <p className="text-base font-semibold text-card-foreground">{instrumento}</p>
                      <p className="text-sm text-muted-foreground">
                        {Object.values(naipes).reduce((total, current) => total + current.length, 0)} arquivo(s)
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {Object.entries(naipes).map(([naipe, groupedItems]) => (
                      <div key={`${instrumento}-${naipe}`} className="rounded-xl border border-border bg-secondary/20 p-4">
                        <div className="mb-3 flex items-center justify-between gap-3">
                          <NaipeBadge naipe={naipe} size="sm" />
                          <span className="text-xs text-muted-foreground">{groupedItems.length} arquivo(s)</span>
                        </div>

                        <div className="space-y-3">
                          {groupedItems.map((material) => (
                            <div key={material.id} className="flex items-start justify-between gap-4 rounded-xl bg-card p-3">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                                    <FileText className="h-4 w-4 text-primary" />
                                  </div>
                                  <div>
                                    <p className="font-medium text-card-foreground">{material.descricao}</p>
                                    <p className="text-sm text-muted-foreground">{material.tipo}</p>
                                  </div>
                                </div>
                              </div>

                              {material.arquivo_url ? (
                                <Button asChild size="sm" variant="outline" className="gap-2">
                                  <a href={material.arquivo_url} target="_blank" rel="noreferrer">
                                    <LinkIcon className="h-4 w-4" />
                                    Abrir
                                  </a>
                                </Button>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
