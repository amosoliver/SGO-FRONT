'use client';

import { FileText, Link as LinkIcon, Loader2, Music2 } from 'lucide-react';
import { useEffect, useState } from 'react';

import { NaipeBadge } from '@/src/components/naipe-badge';
import { Button } from '@/src/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/src/components/ui/sheet';
import { type ApiRecord, apiResourceRequest, extractCollection } from '@/src/lib/api';
import { mapMaterialItem, type MaterialItem } from '@/src/lib/resource-mappers';

interface MusicMaterialsViewDialogProps {
  open: boolean;
  musicId?: string;
  musicTitle: string;
  onOpenChange: (open: boolean) => void;
}

export function MusicMaterialsViewDialog(props: MusicMaterialsViewDialogProps) {
  const { open, musicId, onOpenChange } = props;
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !musicId) {
      return;
    }

    let ignore = false;
    const currentMusicId = musicId;

    async function loadMaterials() {
      setIsLoading(true);
      setError(null);

      try {
        const query = new URLSearchParams({ 'q[m_musica_id_eq]': currentMusicId }).toString();
        const payload = await apiResourceRequest<ApiRecord>(`m_materiais?${query}`);
        const nestedMaterials = extractCollection(payload);

        if (!ignore) {
          setMaterials(nestedMaterials.map((item, index) => mapMaterialItem(item, index)));
        }
      } catch (loadError) {
        if (!ignore) {
          setMaterials([]);
          setError(loadError instanceof Error ? loadError.message : 'Não foi possível carregar os materiais.');
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }

    loadMaterials();

    return () => {
      ignore = true;
    };
  }, [musicId, open]);

  const groupedMaterials = materials.reduce<Record<string, Record<string, MaterialItem[]>>>((accumulator, material) => {
    const instrumento = material.instrumento || 'Instrumento não informado';
    const naipe = material.naipe || 'Naipe não informado';

    if (!accumulator[instrumento]) {
      accumulator[instrumento] = {};
    }

    if (!accumulator[instrumento][naipe]) {
      accumulator[instrumento][naipe] = [];
    }

    accumulator[instrumento][naipe].push(material);
    return accumulator;
  }, {});

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-3xl">
        <SheetHeader className="border-border border-b pb-4">
          <SheetTitle className="flex items-center gap-2 text-xl">
            <Music2 className="text-primary h-5 w-5" />
            Materiais da música
          </SheetTitle>
        </SheetHeader>

        <div className="space-y-4 px-4 py-5">
          {isLoading ? (
            <div className="border-border bg-card text-muted-foreground flex h-32 items-center justify-center rounded-xl border text-sm">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Carregando materiais...
            </div>
          ) : error ? (
            <div className="border-border bg-card text-muted-foreground rounded-xl border border-dashed p-4 text-sm">{error}</div>
          ) : materials.length === 0 ? (
            <div className="border-border bg-card text-muted-foreground flex h-32 items-center justify-center rounded-xl border border-dashed px-6 text-center text-sm">
              Nenhum material encontrado para esta música.
            </div>
          ) : (
            <div className="space-y-3">
              {Object.entries(groupedMaterials).map(([instrumento, naipes]) => (
                <div key={instrumento} className="border-border bg-card rounded-2xl border p-4">
                  <div className="border-border mb-4 flex items-center justify-between gap-3 border-b pb-3">
                    <div>
                      <p className="text-card-foreground text-base font-semibold">{instrumento}</p>
                      <p className="text-muted-foreground text-sm">{Object.values(naipes).reduce((total, current) => total + current.length, 0)} arquivo(s)</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {Object.entries(naipes).map(([naipe, groupedItems]) => (
                      <div key={`${instrumento}-${naipe}`} className="border-border bg-secondary/20 rounded-xl border p-4">
                        <div className="mb-3 flex items-center justify-between gap-3">
                          <NaipeBadge naipe={naipe} size="sm" />
                          <span className="text-muted-foreground text-xs">{groupedItems.length} arquivo(s)</span>
                        </div>

                        <div className="space-y-3">
                          {groupedItems.map(material => (
                            <div key={material.id} className="bg-card flex items-start justify-between gap-4 rounded-xl p-3">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <div className="bg-primary/10 flex h-8 w-8 items-center justify-center rounded-lg">
                                    <FileText className="text-primary h-4 w-4" />
                                  </div>
                                  <div>
                                    <p className="text-card-foreground font-medium">{material.descricao}</p>
                                    <p className="text-muted-foreground text-sm">{material.tipo}</p>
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
  );
}
