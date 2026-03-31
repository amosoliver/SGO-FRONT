'use client';

import { Music2 } from 'lucide-react';
import { useState } from 'react';

import { mapCoralItem, matchesSearch } from '@/lib/resource-mappers';
import { apiResourceRequest, getErrorDescription, getErrorPresentation } from '@/services/api';
import { ResourceActionDropdown } from '@/shared/components/resource/resource-action-dropdown';
import { ResourceFormDialog, type ResourceFormField } from '@/shared/components/resource/resource-form-dialog';
import { ResourceTablePage } from '@/shared/components/resource/resource-table-page';
import { useApiResource } from '@/shared/hooks/use-api-resource';
import { useSweetAlert } from '@/shared/providers/sweet-alert-provider';

const statusClassName: Record<string, string> = {
  Ativo: 'bg-primary/20 text-primary',
  'Em formação': 'bg-blue-500/20 text-blue-400',
  Planejamento: 'bg-amber-500/20 text-amber-400',
};

const coralEndpoints = ['c_corais'];
const coralFields: ResourceFormField[] = [
  { name: 'descricao', label: 'Descrição', required: true, placeholder: 'Descrição do coral', cols: 2 },
  {
    name: 'g_igreja_id',
    label: 'Igreja',
    type: 'select',
    required: true,
    referenceEndpoint: 'g_igrejas',
    referenceLabelKeys: ['descricao', 'nome'],
    valueType: 'number',
  },
  { name: 'ativo', label: 'Ativo', type: 'checkbox', description: 'Manter coral ativo', cols: 2 },
];

export default function CoraisPage() {
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ReturnType<typeof mapCoralItem> | null>(null);
  const { confirm, notify } = useSweetAlert();
  const {
    data: corais,
    isLoading,
    error,
    reload,
  } = useApiResource({
    endpoints: coralEndpoints,
    mapItem: mapCoralItem,
  });

  const filteredCorais = corais.filter(item => matchesSearch(item, search));
  const ativos = corais.filter(item => item.status === 'Ativo').length;
  const membros = corais.reduce((acc, item) => acc + item.membros, 0);

  async function handleSubmit(values: Record<string, unknown>) {
    try {
      await apiResourceRequest(editingItem ? `c_corais/${editingItem.id}` : 'c_corais', {
        method: editingItem ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          c_coral: {
            descricao: values.descricao,
            g_igreja_id: values.g_igreja_id,
            ativo: Boolean(values.ativo),
          },
        }),
      });

      await reload();
      setEditingItem(null);
      await notify({
        title: editingItem ? 'Coral atualizado' : 'Coral criado',
        description: 'A operação foi concluída com sucesso.',
        tone: 'success',
      });
    } catch (apiError) {
      const presentation = getErrorPresentation(apiError);
      await notify({
        title: presentation.title,
        description: getErrorDescription(apiError),
        tone: 'error',
      });
    }
  }

  async function handleDelete(id: string) {
    const confirmed = await confirm({
      title: 'Excluir coral?',
      description: 'Essa ação não pode ser desfeita.',
      confirmText: 'Excluir',
      tone: 'warning',
    });

    if (!confirmed) {
      return;
    }

    try {
      await apiResourceRequest(`c_corais/${id}`, { method: 'DELETE' });
      await reload();
      await notify({
        title: 'Coral removido',
        description: 'O registro foi excluído com sucesso.',
        tone: 'success',
      });
    } catch (apiError) {
      const presentation = getErrorPresentation(apiError);
      await notify({
        title: presentation.title,
        description: getErrorDescription(apiError),
        tone: 'error',
      });
    }
  }

  return (
    <>
      <ResourceTablePage
        title="Corais"
        description="Acompanhe grupos, regência e capacidade dos corais."
        searchPlaceholder="Buscar coral..."
        createLabel="Novo Coral"
        searchValue={search}
        onSearchChange={setSearch}
        isLoading={isLoading}
        errorMessage={error}
        emptyMessage="Nenhum coral encontrado."
        onCreate={() => {
          setEditingItem(null);
          setDialogOpen(true);
        }}
        renderRowActions={item => (
          <ResourceActionDropdown
            onEdit={() => {
              setEditingItem(item);
              setDialogOpen(true);
            }}
            onDelete={() => handleDelete(item.id)}
          />
        )}
        stats={[
          { label: 'Corais cadastrados', value: corais.length },
          { label: 'Ativos', value: ativos, valueClassName: 'text-primary' },
          { label: 'Membros somados', value: membros },
          { label: 'Com agenda aberta', value: filteredCorais.length, valueClassName: 'text-blue-400' },
        ]}
        columns={[
          {
            key: 'descricao',
            header: 'Descrição',
            render: item => (
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 flex h-9 w-9 items-center justify-center rounded-xl">
                  <Music2 className="text-primary h-4 w-4" />
                </div>
                <div>
                  <p className="text-card-foreground font-medium">{item.descricao ?? item.nome}</p>
                  <p className="text-muted-foreground text-xs">{item.cidade}</p>
                </div>
              </div>
            ),
          },
          { key: 'g_igreja_id', header: 'Igreja', render: item => item.cidade, className: 'hidden md:table-cell' },
          {
            key: 'ativo',
            header: 'Ativo',
            render: item => (
              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${statusClassName[item.status] ?? 'bg-secondary text-muted-foreground'}`}>{item.status}</span>
            ),
          },
        ]}
        data={filteredCorais}
      />

      <ResourceFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editingItem ? 'Editar coral' : 'Novo coral'}
        description="Preencha os dados do coral."
        fields={coralFields}
        initialValues={editingItem ? { ...editingItem, descricao: editingItem.descricao ?? editingItem.nome } : { ativo: true }}
        onSubmit={handleSubmit}
        submitLabel={editingItem ? 'Atualizar coral' : 'Criar coral'}
        submittingLabel={editingItem ? 'Atualizando...' : 'Criando...'}
      />
    </>
  );
}
