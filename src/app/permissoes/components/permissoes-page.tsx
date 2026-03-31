'use client';

import { Filter, LockKeyhole, Plus, Search } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { mapPermissaoItem, matchesSearch } from '@/lib/resource-mappers';
import { cn } from '@/lib/utils';
import { apiResourceRequest, getErrorDescription, getErrorPresentation } from '@/services/api';
import { DataTable } from '@/shared/components/data-display/data-table';
import { ApiErrorState } from '@/shared/components/feedback/api-error-state';
import { ResourceActionDropdown } from '@/shared/components/resource/resource-action-dropdown';
import { ResourceFormDialog, type ResourceFormField } from '@/shared/components/resource/resource-form-dialog';
import { useApiResource } from '@/shared/hooks/use-api-resource';
import { Header } from '@/shared/layout/header';
import { Sidebar } from '@/shared/layout/sidebar';
import { useSweetAlert } from '@/shared/providers/sweet-alert-provider';

const permissaoFields: ResourceFormField[] = [
  { name: 'controlador', label: 'Controlador', required: true, placeholder: 'g_usuarios', cols: 2 },
  { name: 'acao', label: 'Ação', required: true, placeholder: 'index' },
  { name: 'nome_controlador', label: 'Nome do controlador', required: true, placeholder: 'Usuários', cols: 2 },
  { name: 'nome_acao', label: 'Nome da ação', required: true, placeholder: 'Listar' },
  { name: 'admin', label: 'Administrativa', type: 'checkbox', description: 'Marcar quando a permissão for exclusiva de administração', cols: 2 },
];
const permissaoEndpoints = ['g_permissoes'];

export default function PermissoesPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ReturnType<typeof mapPermissaoItem> | null>(null);
  const { confirm, notify } = useSweetAlert();
  const {
    data: permissoes,
    isLoading,
    error,
    reload,
  } = useApiResource({
    endpoints: permissaoEndpoints,
    mapItem: mapPermissaoItem,
  });

  const filteredPermissoes = permissoes.filter(item => matchesSearch(item, search));
  const totalAdmin = permissoes.filter(item => item.admin).length;

  async function handleSubmit(values: Record<string, unknown>) {
    try {
      await apiResourceRequest(editingItem ? `g_permissoes/${editingItem.id}` : 'g_permissoes', {
        method: editingItem ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          g_permissao: {
            controlador: values.controlador,
            acao: values.acao,
            nome_controlador: values.nome_controlador,
            nome_acao: values.nome_acao,
            admin: Boolean(values.admin),
          },
        }),
      });

      await reload();
      setEditingItem(null);
      await notify({
        title: editingItem ? 'Permissão atualizada' : 'Permissão criada',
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
      title: 'Excluir permissão?',
      description: 'Essa ação remove a permissão do catálogo ativo.',
      confirmText: 'Excluir',
      tone: 'warning',
    });

    if (!confirmed) {
      return;
    }

    try {
      await apiResourceRequest(`g_permissoes/${id}`, { method: 'DELETE' });
      await reload();
      await notify({
        title: 'Permissão removida',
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
        <Header title="Permissões" description="Cadastre e mantenha as permissões do sistema." />
        <main className="space-y-6 p-4 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                <Input placeholder="Buscar permissão..." className="bg-secondary border-border w-full pl-9 sm:w-72" value={search} onChange={event => setSearch(event.target.value)} />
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
              Nova Permissão
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
            <div className="border-border bg-card rounded-xl border p-4">
              <p className="text-muted-foreground text-xs sm:text-sm">Total</p>
              <p className="text-card-foreground text-xl font-bold sm:text-2xl">{permissoes.length}</p>
            </div>
            <div className="border-border bg-card rounded-xl border p-4">
              <p className="text-muted-foreground text-xs sm:text-sm">Administrativas</p>
              <p className="text-xl font-bold text-red-400 sm:text-2xl">{totalAdmin}</p>
            </div>
            <div className="border-border bg-card rounded-xl border p-4">
              <p className="text-muted-foreground text-xs sm:text-sm">Operacionais</p>
              <p className="text-primary text-xl font-bold sm:text-2xl">{permissoes.length - totalAdmin}</p>
            </div>
            <div className="border-border bg-card rounded-xl border p-4">
              <p className="text-muted-foreground text-xs sm:text-sm">Filtradas</p>
              <p className="text-card-foreground text-xl font-bold sm:text-2xl">{filteredPermissoes.length}</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            {isLoading ? (
              <div className="border-border bg-card text-muted-foreground flex h-40 items-center justify-center rounded-xl border text-sm">
                <Spinner className="mr-2 h-4 w-4" />
                Carregando permissões...
              </div>
            ) : error ? (
              <div className="border-border bg-card rounded-xl border border-dashed p-4">
                <ApiErrorState error={error} />
              </div>
            ) : (
              <DataTable
                columns={[
                  {
                    key: 'nome_controlador',
                    header: 'Permissão',
                    render: item => (
                      <div className="flex items-center gap-3">
                        <div className="bg-primary/10 text-primary flex h-9 w-9 items-center justify-center rounded-full">
                          <LockKeyhole className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-card-foreground font-medium">{item.nomeControlador || item.controlador}</p>
                          <p className="text-muted-foreground text-xs">{item.nomeAcao || item.acao}</p>
                        </div>
                      </div>
                    ),
                  },
                  { key: 'controlador', header: 'Controlador', className: 'hidden md:table-cell' },
                  { key: 'acao', header: 'Ação', className: 'hidden md:table-cell' },
                  {
                    key: 'admin',
                    header: 'Tipo',
                    render: item => (
                      <span
                        className={cn(
                          'inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium',
                          item.admin ? 'border-red-500/30 bg-red-500/10 text-red-400' : 'border-border bg-secondary text-muted-foreground'
                        )}
                      >
                        {item.admin ? 'Administrativa' : 'Operacional'}
                      </span>
                    ),
                  },
                  {
                    key: 'actions',
                    header: '',
                    render: item => (
                      <ResourceActionDropdown
                        onEdit={() => {
                          setEditingItem(item);
                          setDialogOpen(true);
                        }}
                        onDelete={() => handleDelete(item.id)}
                      />
                    ),
                    className: 'w-16',
                  },
                ]}
                data={filteredPermissoes}
              />
            )}
          </div>
        </main>
      </div>

      <ResourceFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editingItem ? 'Editar permissão' : 'Nova permissão'}
        description="Preencha os dados da permissão."
        fields={permissaoFields}
        initialValues={
          editingItem
            ? {
                controlador: editingItem.controlador,
                acao: editingItem.acao,
                nome_controlador: editingItem.nomeControlador,
                nome_acao: editingItem.nomeAcao,
                admin: editingItem.admin,
              }
            : { admin: false }
        }
        onSubmit={handleSubmit}
        submitLabel={editingItem ? 'Atualizar permissão' : 'Criar permissão'}
        submittingLabel={editingItem ? 'Atualizando...' : 'Criando...'}
      />
    </div>
  );
}
