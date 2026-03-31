'use client';

import { Download, FileText, Filter, Music, Plus, Search } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { mapObraItem, matchesSearch } from '@/lib/resource-mappers';
import { cn } from '@/lib/utils';
import { apiResourceRequest, getErrorDescription, getErrorPresentation } from '@/services/api';
import { ApiErrorState } from '@/shared/components/feedback/api-error-state';
import { ResourceActionDropdown } from '@/shared/components/resource/resource-action-dropdown';
import { ResourceFormDialog, type ResourceFormField } from '@/shared/components/resource/resource-form-dialog';
import { useApiResource } from '@/shared/hooks/use-api-resource';
import { Header } from '@/shared/layout/header';
import { Sidebar } from '@/shared/layout/sidebar';
import { useSweetAlert } from '@/shared/providers/sweet-alert-provider';

const obraEndpoints = ['m_musicas'];
const obraFields: ResourceFormField[] = [
  { name: 'descricao', label: 'Descrição', required: true, placeholder: 'Descrição da obra', cols: 2 },
  { name: 'tonalidade', label: 'Tonalidade', placeholder: 'Ex.: C, Dm, F#' },
  { name: 'bpm', label: 'BPM', type: 'number', placeholder: '90' },
  { name: 'duracao', label: 'Duração em segundos', type: 'number', placeholder: '240', cols: 2 },
];

export default function ObrasPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ReturnType<typeof mapObraItem> | null>(null);
  const { confirm, notify } = useSweetAlert();
  const {
    data: obras,
    isLoading,
    error,
    reload,
  } = useApiResource({
    endpoints: obraEndpoints,
    mapItem: mapObraItem,
  });

  const filteredObras = obras.filter(item => matchesSearch(item, search));

  async function handleSubmit(values: Record<string, unknown>) {
    try {
      await apiResourceRequest(editingItem ? `m_musicas/${editingItem.id}` : 'm_musicas', {
        method: editingItem ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          m_musica: {
            descricao: values.descricao,
            tonalidade: values.tonalidade,
            bpm: values.bpm || undefined,
            duracao: values.duracao || undefined,
          },
        }),
      });

      await reload();
      setEditingItem(null);
      await notify({
        title: editingItem ? 'Obra atualizada' : 'Obra criada',
        description: 'A operação foi concluída com sucesso.',
        tone: 'success',
      });
    } catch (apiError) {
      const presentation = getErrorPresentation(apiError);
      await notify({ title: presentation.title, description: getErrorDescription(apiError), tone: 'error' });
    }
  }

  async function handleDelete(id: string) {
    const confirmed = await confirm({
      title: 'Excluir obra?',
      description: 'Essa ação não pode ser desfeita.',
      confirmText: 'Excluir',
      tone: 'warning',
    });

    if (!confirmed) {
      return;
    }

    try {
      await apiResourceRequest(`m_musicas/${id}`, { method: 'DELETE' });
      await reload();
      await notify({
        title: 'Obra removida',
        description: 'O registro foi excluído com sucesso.',
        tone: 'success',
      });
    } catch (apiError) {
      const presentation = getErrorPresentation(apiError);
      await notify({ title: presentation.title, description: getErrorDescription(apiError), tone: 'error' });
    }
  }

  return (
    <div className="bg-background min-h-screen">
      <Sidebar onCollapsedChange={setSidebarCollapsed} />
      <div className={cn('transition-all duration-300', 'lg:pl-64', sidebarCollapsed && 'lg:pl-16')}>
        <Header title="Obras" description="Gerencie o repertório do coral" />
        <main className="space-y-6 p-4 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                <Input placeholder="Buscar obra..." className="bg-secondary border-border w-full pl-9 sm:w-64" value={search} onChange={event => setSearch(event.target.value)} />
              </div>
              <Button variant="secondary" className="w-full gap-2 sm:w-auto">
                <Filter className="h-4 w-4" />
                Filtros
              </Button>
            </div>
            <Button
              className="w-full gap-2 sm:w-auto"
              onClick={() => {
                setEditingItem(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Nova Obra
            </Button>
          </div>

          {isLoading ? (
            <div className="border-border bg-card text-muted-foreground flex h-40 items-center justify-center rounded-xl border text-sm">
              <Spinner className="mr-2 h-4 w-4" />
              Carregando obras...
            </div>
          ) : error ? (
            <div className="border-border bg-card rounded-xl border border-dashed p-4">
              <ApiErrorState error={error} />
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredObras.map(obra => (
                <div key={obra.id} className="group border-border bg-card hover:border-primary/50 rounded-xl border p-4 transition-all sm:p-6">
                  <div className="mb-4 flex items-start justify-between">
                    <div className="bg-primary/10 flex h-10 w-10 items-center justify-center rounded-xl sm:h-12 sm:w-12">
                      <Music className="text-primary h-5 w-5 sm:h-6 sm:w-6" />
                    </div>
                    <div className="opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                      <ResourceActionDropdown
                        onEdit={() => {
                          setEditingItem(obra);
                          setDialogOpen(true);
                        }}
                        onDelete={() => handleDelete(obra.id)}
                      />
                    </div>
                  </div>
                  <h3 className="text-card-foreground mb-1 text-base font-semibold sm:text-lg">{obra.descricao ?? obra.titulo}</h3>
                  <p className="text-muted-foreground mb-4 text-xs sm:text-sm">{obra.compositor}</p>
                  <div className="flex flex-wrap items-center gap-3 text-xs sm:gap-4 sm:text-sm">
                    <div className="text-muted-foreground flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>{obra.materiais} materiais</span>
                    </div>
                    <div className="text-muted-foreground flex items-center gap-1.5">
                      <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>{obra.eventos} eventos</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      <ResourceFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editingItem ? 'Editar obra' : 'Nova obra'}
        description="Preencha os dados da obra."
        fields={obraFields}
        initialValues={
          editingItem
            ? {
                descricao: editingItem.descricao ?? editingItem.titulo,
                tonalidade: editingItem.tonalidade,
                bpm: editingItem.bpm,
                duracao: editingItem.duracaoSegundos,
              }
            : {}
        }
        onSubmit={handleSubmit}
        submitLabel={editingItem ? 'Atualizar obra' : 'Criar obra'}
        submittingLabel={editingItem ? 'Atualizando...' : 'Criando...'}
      />
    </div>
  );
}
