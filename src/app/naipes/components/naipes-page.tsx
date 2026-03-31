'use client';

import { Plus, Users } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { mapNaipeItem, matchesSearch } from '@/lib/resource-mappers';
import { cn } from '@/lib/utils';
import { apiResourceRequest, getErrorDescription, getErrorPresentation } from '@/services/api';
import { ApiErrorState } from '@/shared/components/feedback/api-error-state';
import { ResourceActionDropdown } from '@/shared/components/resource/resource-action-dropdown';
import { ResourceFormDialog, type ResourceFormField } from '@/shared/components/resource/resource-form-dialog';
import { useApiResource } from '@/shared/hooks/use-api-resource';
import { Header } from '@/shared/layout/header';
import { Sidebar } from '@/shared/layout/sidebar';
import { useSweetAlert } from '@/shared/providers/sweet-alert-provider';

const naipeEndpoints = ['g_naipes'];
const naipeFields: ResourceFormField[] = [{ name: 'descricao', label: 'Descrição', required: true, placeholder: 'Descrição do naipe', cols: 2 }];

export default function NaipesPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ReturnType<typeof mapNaipeItem> | null>(null);
  const { confirm, notify } = useSweetAlert();
  const {
    data: naipes,
    isLoading,
    error,
    reload,
  } = useApiResource({
    endpoints: naipeEndpoints,
    mapItem: mapNaipeItem,
  });

  const filteredNaipes = naipes.filter(naipe => matchesSearch(naipe, search));
  const totalMembros = naipes.reduce((acc, item) => acc + item.membros, 0);

  async function handleSubmit(values: Record<string, unknown>) {
    try {
      await apiResourceRequest(editingItem ? `g_naipes/${editingItem.id}` : 'g_naipes', {
        method: editingItem ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          g_naipe: {
            descricao: values.descricao,
          },
        }),
      });

      await reload();
      setEditingItem(null);
      await notify({
        title: editingItem ? 'Naipe atualizado' : 'Naipe criado',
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
      title: 'Excluir naipe?',
      description: 'Essa ação não pode ser desfeita.',
      confirmText: 'Excluir',
      tone: 'warning',
    });

    if (!confirmed) {
      return;
    }

    try {
      await apiResourceRequest(`g_naipes/${id}`, { method: 'DELETE' });
      await reload();
      await notify({
        title: 'Naipe removido',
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
        <Header title="Naipes" description="Gerencie as seções vocais do coral" />
        <main className="space-y-6 p-4 sm:p-6">
          {/* Toolbar */}
          <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
            <div className="space-y-1">
              <p className="text-muted-foreground text-xs sm:text-sm">
                Total de {totalMembros} membros distribuídos em {naipes.length} naipes
              </p>
              <input
                value={search}
                onChange={event => setSearch(event.target.value)}
                placeholder="Filtrar por descrição..."
                className="border-border bg-secondary focus:border-primary w-full rounded-xl border px-3 py-2 text-sm transition outline-none sm:w-72"
              />
            </div>
            <Button
              className="w-full gap-2 sm:w-auto"
              onClick={() => {
                setEditingItem(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Novo Naipe
            </Button>
          </div>

          {/* Naipes Grid */}
          {isLoading ? (
            <div className="border-border bg-card text-muted-foreground flex h-40 items-center justify-center rounded-xl border text-sm">
              <Spinner className="mr-2 h-4 w-4" />
              Carregando naipes...
            </div>
          ) : error ? (
            <div className="border-border bg-card rounded-xl border border-dashed p-4">
              <ApiErrorState error={error} />
            </div>
          ) : filteredNaipes.length === 0 ? (
            <div className="border-border bg-card text-muted-foreground flex h-40 items-center justify-center rounded-xl border border-dashed px-6 text-center text-sm">Nenhum naipe encontrado.</div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
              {filteredNaipes.map(naipe => (
                <div key={naipe.id} className={cn('group bg-card rounded-xl border-2 p-4 transition-all hover:shadow-lg sm:p-6', naipe.borderColor)}>
                  <div className="mb-4 flex items-start justify-between sm:mb-6">
                    <div className="flex items-center gap-3 sm:gap-4">
                      <div className={cn('flex h-12 w-12 items-center justify-center rounded-xl sm:h-14 sm:w-14', naipe.cor)}>
                        <Users className="h-6 w-6 text-white sm:h-7 sm:w-7" />
                      </div>
                      <div>
                        <h3 className={cn('text-lg font-bold sm:text-xl', naipe.textColor)}>{naipe.descricao}</h3>
                      </div>
                    </div>
                    <ResourceActionDropdown
                      onEdit={() => {
                        setEditingItem(naipe);
                        setDialogOpen(true);
                      }}
                      onDelete={() => handleDelete(naipe.id)}
                    />
                  </div>

                  <div className="bg-secondary/50 flex flex-col justify-between gap-3 rounded-xl p-4 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-muted-foreground text-xs sm:text-sm">Membros ativos</p>
                      <p className="text-card-foreground text-2xl font-bold sm:text-3xl">{naipe.membros}</p>
                    </div>
                    <Button variant="secondary" size="sm" className="w-full sm:w-auto">
                      Ver membros
                    </Button>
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
        title={editingItem ? 'Editar naipe' : 'Novo naipe'}
        description="Preencha os dados do naipe."
        fields={naipeFields}
        initialValues={editingItem ? { ...editingItem, descricao: editingItem.descricao ?? editingItem.nome } : {}}
        onSubmit={handleSubmit}
        submitLabel={editingItem ? 'Atualizar naipe' : 'Criar naipe'}
        submittingLabel={editingItem ? 'Atualizando...' : 'Criando...'}
      />
    </div>
  );
}
