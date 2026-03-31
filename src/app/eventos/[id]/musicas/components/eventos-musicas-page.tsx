'use client';

import { ArrowLeft, FolderOpen, ListMusic, Music4, Plus, Search, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { use, useEffect, useMemo, useState } from 'react';

import { MusicMaterialsViewDialog } from '@/app/musicas/components/music-materials-view-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { type EventoItem, mapEventoItem, mapEventoMusicaItem, matchesSearch } from '@/lib/resource-mappers';
import { apiResourceRequest, getErrorDescription, getErrorPresentation } from '@/services/api';
import { ApiErrorState } from '@/shared/components/feedback/api-error-state';
import { ResourceFormDialog, type ResourceFormField } from '@/shared/components/resource/resource-form-dialog';
import { useApiResource } from '@/shared/hooks/use-api-resource';
import { AppShell } from '@/shared/layout/app-shell';
import { useSweetAlert } from '@/shared/providers/sweet-alert-provider';

const eventoMusicaFields: ResourceFormField[] = [
  {
    name: 'm_musica_id',
    label: 'Música',
    type: 'select',
    required: true,
    referenceEndpoint: 'm_musicas',
    referenceLabelKeys: ['descricao', 'nome', 'titulo'],
    valueType: 'number',
    cols: 2,
  },
  {
    name: 'ordem',
    label: 'Ordem',
    type: 'number',
    placeholder: '1',
    valueType: 'number',
  },
];

interface EventSongsPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default function EventSongsPage({ params }: EventSongsPageProps) {
  const { id: eventId } = use(params);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ReturnType<typeof mapEventoMusicaItem> | null>(null);
  const [viewingMaterialsItem, setViewingMaterialsItem] = useState<ReturnType<typeof mapEventoMusicaItem> | null>(null);
  const [materialsDialogOpen, setMaterialsDialogOpen] = useState(false);
  const [evento, setEvento] = useState<EventoItem | null>(null);
  const [eventoLoading, setEventoLoading] = useState(true);
  const [eventoError, setEventoError] = useState<string | null>(null);
  const { confirm, notify } = useSweetAlert();
  const eventoMusicaEndpoints = useMemo(() => (eventId ? [`m_eventos/${eventId}/m_evento_musicas`] : []), [eventId]);

  const {
    data: eventoMusicas,
    isLoading,
    error,
    reload,
  } = useApiResource({
    endpoints: eventoMusicaEndpoints,
    mapItem: mapEventoMusicaItem,
  });

  useEffect(() => {
    if (!eventId) {
      return;
    }

    let ignore = false;

    async function loadEvento() {
      try {
        setEventoLoading(true);
        setEventoError(null);

        const response = await apiResourceRequest<{ data?: Record<string, unknown> }>(`m_eventos/${eventId}`);
        const eventData = response?.data;

        if (!ignore && eventData) {
          setEvento(mapEventoItem(eventData, 0));
        }
      } catch (apiError) {
        if (!ignore) {
          const presentation = getErrorPresentation(apiError);
          setEventoError(`${presentation.title}: ${getErrorDescription(apiError)}`);
          setEvento(null);
        }
      } finally {
        if (!ignore) {
          setEventoLoading(false);
        }
      }
    }

    loadEvento();

    return () => {
      ignore = true;
    };
  }, [eventId]);

  const filteredItems = eventoMusicas.filter(item => matchesSearch(item, search));

  async function handleSubmit(values: Record<string, unknown>) {
    if (!eventId) {
      return;
    }

    try {
      await apiResourceRequest(editingItem ? `m_evento_musicas/${editingItem.id}` : `m_eventos/${eventId}/m_evento_musicas`, {
        method: editingItem ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          m_evento_musica: {
            m_musica_id: values.m_musica_id,
            ordem: values.ordem || undefined,
          },
        }),
      });

      await reload();
      setEditingItem(null);
      await notify({
        title: editingItem ? 'Música atualizada no evento' : 'Música adicionada ao evento',
        description: 'O repertório do evento foi atualizado com sucesso.',
        tone: 'success',
      });
    } catch (apiError) {
      const presentation = getErrorPresentation(apiError);
      await notify({ title: presentation.title, description: getErrorDescription(apiError), tone: 'error' });
    }
  }

  async function handleDelete(id: string) {
    const confirmed = await confirm({
      title: 'Remover música do evento?',
      description: 'Essa música será retirada apenas deste evento.',
      confirmText: 'Remover',
      tone: 'warning',
    });

    if (!confirmed) {
      return;
    }

    try {
      await apiResourceRequest(`m_evento_musicas/${id}`, { method: 'DELETE' });
      await reload();
      await notify({
        title: 'Música removida do evento',
        description: 'O repertório foi atualizado com sucesso.',
        tone: 'success',
      });
    } catch (apiError) {
      const presentation = getErrorPresentation(apiError);
      await notify({ title: presentation.title, description: getErrorDescription(apiError), tone: 'error' });
    }
  }

  return (
    <AppShell title="Músicas do Evento" description={evento ? `Gerencie o repertório de ${evento.title}.` : 'Gerencie o repertório vinculado ao evento.'}>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button asChild variant="outline" className="gap-2">
            <Link href="/eventos">
              <ArrowLeft className="h-4 w-4" />
              Voltar para eventos
            </Link>
          </Button>
          <div className="relative">
            <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
            <Input placeholder="Buscar no repertório..." className="bg-secondary border-border w-full pl-9 sm:w-80" value={search} onChange={event => setSearch(event.target.value)} />
          </div>
        </div>
        <Button
          className="gap-2"
          onClick={() => {
            setEditingItem(null);
            setDialogOpen(true);
          }}
          disabled={!eventId}
        >
          <Plus className="h-4 w-4" />
          Adicionar música
        </Button>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="border-border bg-card rounded-xl border p-4">
          <p className="text-muted-foreground text-sm">Evento</p>
          <p className="text-card-foreground mt-1 text-lg font-semibold">{eventoLoading ? 'Carregando...' : (evento?.title ?? 'Não encontrado')}</p>
        </div>
        <div className="border-border bg-card rounded-xl border p-4">
          <p className="text-muted-foreground text-sm">Músicas vinculadas</p>
          <p className="text-primary mt-1 text-2xl font-bold">{eventoMusicas.length}</p>
        </div>
        <div className="border-border bg-card rounded-xl border p-4">
          <p className="text-muted-foreground text-sm">Resultado da busca</p>
          <p className="text-card-foreground mt-1 text-2xl font-bold">{filteredItems.length}</p>
        </div>
      </div>

      {eventoError ? (
        <div className="border-border bg-card rounded-xl border border-dashed p-4">
          <ApiErrorState error={eventoError} />
        </div>
      ) : null}

      {isLoading ? (
        <div className="border-border bg-card text-muted-foreground flex h-40 items-center justify-center rounded-xl border text-sm">
          <Spinner className="mr-2 h-4 w-4" />
          Carregando repertório do evento...
        </div>
      ) : error ? (
        <div className="border-border bg-card rounded-xl border border-dashed p-4">
          <ApiErrorState error={error} />
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="border-border bg-card rounded-xl border border-dashed p-8 text-center">
          <div className="bg-primary/10 mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full">
            <ListMusic className="text-primary h-6 w-6" />
          </div>
          <h2 className="text-card-foreground text-lg font-semibold">Nenhuma música vinculada</h2>
          <p className="text-muted-foreground mt-2 text-sm">Adicione músicas para montar o repertório deste evento.</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filteredItems.map(item => (
            <div key={item.id} className="border-border bg-card hover:border-primary/40 rounded-xl border p-5 shadow-sm transition-all">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 flex h-11 w-11 items-center justify-center rounded-xl">
                      <Music4 className="text-primary h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-card-foreground text-lg font-semibold">{item.musica}</h2>
                      <p className="text-muted-foreground text-sm">{item.ordem ? `Ordem ${item.ordem}` : 'Sem ordem definida'}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <span className="border-border bg-secondary text-muted-foreground rounded-full border px-2.5 py-1 text-xs font-medium">
                      {item.tonalidade ? `Tonalidade ${item.tonalidade}` : 'Sem tonalidade'}
                    </span>
                    <span className="border-border bg-secondary text-muted-foreground rounded-full border px-2.5 py-1 text-xs font-medium">{item.bpm ? `${item.bpm} BPM` : 'Sem BPM'}</span>
                    <span className="border-border bg-secondary text-muted-foreground rounded-full border px-2.5 py-1 text-xs font-medium">{item.duracao}</span>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      onClick={() => {
                        setViewingMaterialsItem(item);
                        setMaterialsDialogOpen(true);
                      }}
                    >
                      <FolderOpen className="h-4 w-4" />
                      Ver materiais
                    </Button>
                    <Button variant="destructive" size="sm" className="gap-2" onClick={() => handleDelete(item.id)}>
                      <Trash2 className="h-4 w-4" />
                      Remover deste evento
                    </Button>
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
        title={editingItem ? 'Editar música do evento' : 'Adicionar música ao evento'}
        description="Selecione a música e ajuste a ordem de execução no repertório."
        fields={eventoMusicaFields}
        initialValues={
          editingItem
            ? {
                m_musica_id: editingItem.m_musica_id,
                ordem: editingItem.ordem,
              }
            : {}
        }
        onSubmit={handleSubmit}
        submitLabel={editingItem ? 'Atualizar vínculo' : 'Adicionar ao evento'}
        submittingLabel={editingItem ? 'Atualizando...' : 'Adicionando...'}
      />

      <MusicMaterialsViewDialog
        open={materialsDialogOpen}
        onOpenChange={open => {
          setMaterialsDialogOpen(open);
          if (!open) {
            setViewingMaterialsItem(null);
          }
        }}
        musicId={viewingMaterialsItem?.m_musica_id ? String(viewingMaterialsItem.m_musica_id) : undefined}
        musicTitle={viewingMaterialsItem?.musica ?? 'Música'}
      />
    </AppShell>
  );
}
