'use client';

import { FileText, Filter, Music2, Plus, Search } from 'lucide-react';
import { useState } from 'react';

import { NaipeBadge } from '@/components/naipe-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { mapMaterialItem, matchesSearch } from '@/lib/resource-mappers';
import { cn } from '@/lib/utils';
import { apiResourceRequest, getErrorDescription, getErrorPresentation, getRecord, getString } from '@/services/api';
import { DataTable } from '@/shared/components/data-display/data-table';
import { ApiErrorState } from '@/shared/components/feedback/api-error-state';
import { ResourceActionDropdown } from '@/shared/components/resource/resource-action-dropdown';
import { ResourceFormDialog, type ResourceFormField } from '@/shared/components/resource/resource-form-dialog';
import { useApiResource } from '@/shared/hooks/use-api-resource';
import { Header } from '@/shared/layout/header';
import { Sidebar } from '@/shared/layout/sidebar';
import { useSweetAlert } from '@/shared/providers/sweet-alert-provider';

const tipoIcons: Record<string, typeof FileText> = {
  Partitura: FileText,
  Áudio: Music2,
  Letra: FileText,
};

const tipoColors: Record<string, string> = {
  Partitura: 'bg-blue-500/20 text-blue-400',
  Áudio: 'bg-amber-500/20 text-amber-400',
  Letra: 'bg-emerald-500/20 text-emerald-400',
};

const materialEndpoints = ['m_materiais'];
const materialFields: ResourceFormField[] = [
  { name: 'descricao', label: 'Descrição', required: true, placeholder: 'Descrição do material', cols: 2 },
  {
    name: 'tipo',
    label: 'Tipo',
    type: 'select',
    required: true,
    options: [
      { label: 'Partitura', value: 'Partitura' },
      { label: 'Áudio', value: 'Áudio' },
      { label: 'Letra', value: 'Letra' },
    ],
  },
  { name: 'arquivo_url', label: 'URL do arquivo', placeholder: 'https://...' },
  {
    name: 'm_musica_id',
    label: 'Música',
    type: 'select',
    required: true,
    referenceEndpoint: 'm_musicas',
    referenceLabelKeys: ['descricao', 'nome'],
    valueType: 'number',
    cols: 2,
  },
  {
    name: 'g_instrumento_naipe_id',
    label: 'Instrumento x Naipe',
    type: 'select',
    required: true,
    referenceEndpoint: 'g_instrumentos_naipes',
    referenceOptionLabel: record => {
      const instrumento = getRecord(record, ['g_instrumento', 'instrumento']);
      const naipe = getRecord(record, ['g_naipe', 'naipe']);
      const instrumentoLabel = instrumento ? getString(instrumento, ['descricao', 'nome'], 'Instrumento') : getString(record, ['instrumento'], 'Instrumento');
      const naipeLabel = naipe ? getString(naipe, ['descricao', 'nome'], 'Naipe') : getString(record, ['naipe'], 'Naipe');
      return `${instrumentoLabel} - ${naipeLabel}`;
    },
    valueType: 'number',
    cols: 2,
  },
];

export default function MateriaisPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ReturnType<typeof mapMaterialItem> | null>(null);
  const { confirm, notify } = useSweetAlert();
  const {
    data: materiais,
    isLoading,
    error,
    reload,
  } = useApiResource({
    endpoints: materialEndpoints,
    mapItem: mapMaterialItem,
  });

  const filteredMateriais = materiais.filter(item => matchesSearch(item, search));
  const totalDownloads = materiais.reduce((acc, item) => acc + item.downloads, 0);

  async function handleSubmit(values: Record<string, unknown>) {
    try {
      await apiResourceRequest(editingItem ? `m_materiais/${editingItem.id}` : 'm_materiais', {
        method: editingItem ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          m_material: {
            descricao: values.descricao,
            tipo: values.tipo,
            arquivo_url: values.arquivo_url,
            m_musica_id: values.m_musica_id,
            g_instrumento_naipe_id: values.g_instrumento_naipe_id,
          },
        }),
      });

      await reload();
      setEditingItem(null);
      await notify({
        title: editingItem ? 'Material atualizado' : 'Material criado',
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
      title: 'Excluir material?',
      description: 'Essa ação não pode ser desfeita.',
      confirmText: 'Excluir',
      tone: 'warning',
    });

    if (!confirmed) {
      return;
    }

    try {
      await apiResourceRequest(`m_materiais/${id}`, { method: 'DELETE' });
      await reload();
      await notify({
        title: 'Material removido',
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
        <Header title="Materiais" description="Partituras, áudios e recursos para estudo" />
        <main className="space-y-6 p-4 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                <Input placeholder="Buscar material..." className="bg-secondary border-border w-full pl-9 sm:w-64" value={search} onChange={event => setSearch(event.target.value)} />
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
              Upload Material
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
            <div className="border-border bg-card rounded-xl border p-4">
              <p className="text-muted-foreground text-xs sm:text-sm">Total</p>
              <p className="text-card-foreground text-xl font-bold sm:text-2xl">{materiais.length}</p>
            </div>
            <div className="border-border bg-card rounded-xl border p-4">
              <p className="text-muted-foreground text-xs sm:text-sm">Partituras</p>
              <p className="text-xl font-bold text-blue-400 sm:text-2xl">{materiais.filter(item => item.tipo === 'Partitura').length}</p>
            </div>
            <div className="border-border bg-card rounded-xl border p-4">
              <p className="text-muted-foreground text-xs sm:text-sm">Áudios</p>
              <p className="text-xl font-bold text-amber-400 sm:text-2xl">{materiais.filter(item => item.tipo === 'Áudio').length}</p>
            </div>
            <div className="border-border bg-card rounded-xl border p-4">
              <p className="text-muted-foreground text-xs sm:text-sm">Downloads</p>
              <p className="text-xl font-bold text-emerald-400 sm:text-2xl">{totalDownloads}</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            {isLoading ? (
              <div className="border-border bg-card text-muted-foreground flex h-40 items-center justify-center rounded-xl border text-sm">
                <Spinner className="mr-2 h-4 w-4" />
                Carregando materiais...
              </div>
            ) : error ? (
              <div className="border-border bg-card rounded-xl border border-dashed p-4">
                <ApiErrorState error={error} />
              </div>
            ) : (
              <DataTable
                columns={[
                  { key: 'descricao', header: 'Descrição' },
                  {
                    key: 'tipo',
                    header: 'Tipo',
                    render: item => {
                      const Icon = tipoIcons[item.tipo] || FileText;
                      return (
                        <div className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium', tipoColors[item.tipo] ?? 'bg-secondary text-muted-foreground')}>
                          <Icon className="h-3 w-3" />
                          <span className="hidden sm:inline">{item.tipo}</span>
                        </div>
                      );
                    },
                  },
                  { key: 'm_musica_id', header: 'Música', render: item => item.obra, className: 'hidden md:table-cell' },
                  {
                    key: 'g_instrumento_naipe_id',
                    header: 'Instrumento x Naipe',
                    render: item => (
                      <div className="flex flex-col gap-1">
                        <span className="text-card-foreground text-sm font-medium">{item.instrumento}</span>
                        <NaipeBadge naipe={item.naipe} size="sm" />
                      </div>
                    ),
                    className: 'hidden lg:table-cell',
                  },
                  {
                    key: 'downloads',
                    header: 'Downloads',
                    render: item => <span className="text-muted-foreground">{item.downloads}</span>,
                    className: 'hidden sm:table-cell',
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
                data={filteredMateriais}
              />
            )}
          </div>
        </main>
      </div>

      <ResourceFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editingItem ? 'Editar material' : 'Novo material'}
        description="Preencha os dados do material."
        fields={materialFields}
        initialValues={editingItem ?? {}}
        onSubmit={handleSubmit}
        submitLabel={editingItem ? 'Atualizar material' : 'Criar material'}
        submittingLabel={editingItem ? 'Atualizando...' : 'Criando...'}
      />
    </div>
  );
}
