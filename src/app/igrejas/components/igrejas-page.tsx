'use client';

import { Church } from 'lucide-react';
import { useState } from 'react';

import { mapIgrejaItem, matchesSearch } from '@/lib/resource-mappers';
import { apiResourceRequest, getErrorDescription, getErrorPresentation } from '@/services/api';
import { ResourceActionDropdown } from '@/shared/components/resource/resource-action-dropdown';
import { ResourceFormDialog, type ResourceFormField } from '@/shared/components/resource/resource-form-dialog';
import { ResourceTablePage } from '@/shared/components/resource/resource-table-page';
import { useApiResource } from '@/shared/hooks/use-api-resource';
import { useSweetAlert } from '@/shared/providers/sweet-alert-provider';

const igrejaEndpoints = ['g_igrejas'];
const igrejaFields: ResourceFormField[] = [
  { name: 'descricao', label: 'Descrição', required: true, placeholder: 'Descrição da igreja', cols: 2 },
  { name: 'endereco', label: 'Endereço', required: true, placeholder: 'Rua, número', cols: 2 },
  {
    name: 'g_cidade_id',
    label: 'Município',
    type: 'select',
    required: true,
    referenceEndpoint: 'g_cidades',
    referenceLabelKeys: ['descricao', 'nome'],
    valueType: 'number',
  },
  { name: 'ativo', label: 'Ativo', type: 'checkbox', description: 'Permitir uso da igreja nos cadastros do sistema', cols: 2 },
];

export default function IgrejasPage() {
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ReturnType<typeof mapIgrejaItem> | null>(null);
  const { confirm, notify } = useSweetAlert();
  const {
    data: igrejas,
    isLoading,
    error,
    reload,
  } = useApiResource({
    endpoints: igrejaEndpoints,
    mapItem: mapIgrejaItem,
  });

  const filteredIgrejas = igrejas.filter(item => matchesSearch(item, search));
  const totalCorais = igrejas.reduce((acc, item) => acc + item.corais, 0);
  const totalOrquestras = igrejas.reduce((acc, item) => acc + item.orquestras, 0);
  const cidades = new Set(igrejas.map(item => item.cidade)).size;

  async function handleSubmit(values: Record<string, unknown>) {
    try {
      await apiResourceRequest(editingItem ? `g_igrejas/${editingItem.id}` : 'g_igrejas', {
        method: editingItem ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          g_igreja: {
            descricao: values.descricao,
            endereco: values.endereco,
            g_cidade_id: values.g_cidade_id,
            ativo: Boolean(values.ativo),
          },
        }),
      });

      await reload();
      setEditingItem(null);
      await notify({ title: editingItem ? 'Igreja atualizada' : 'Igreja criada', description: 'A operação foi concluída com sucesso.', tone: 'success' });
    } catch (apiError) {
      const presentation = getErrorPresentation(apiError);
      await notify({ title: presentation.title, description: getErrorDescription(apiError), tone: 'error' });
    }
  }

  async function handleDelete(id: string) {
    const confirmed = await confirm({
      title: 'Excluir igreja?',
      description: 'Essa ação não pode ser desfeita.',
      confirmText: 'Excluir',
      tone: 'warning',
    });

    if (!confirmed) return;

    try {
      await apiResourceRequest(`g_igrejas/${id}`, { method: 'DELETE' });
      await reload();
      await notify({ title: 'Igreja removida', description: 'O registro foi excluído com sucesso.', tone: 'success' });
    } catch (apiError) {
      const presentation = getErrorPresentation(apiError);
      await notify({ title: presentation.title, description: getErrorDescription(apiError), tone: 'error' });
    }
  }

  return (
    <>
      <ResourceTablePage
        title="Igrejas"
        description="Acompanhe polos, responsáveis e grupos vinculados."
        searchPlaceholder="Buscar igreja ou cidade..."
        createLabel="Nova Igreja"
        searchValue={search}
        onSearchChange={setSearch}
        isLoading={isLoading}
        errorMessage={error}
        emptyMessage="Nenhuma igreja encontrada."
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
          { label: 'Igrejas ativas', value: igrejas.length },
          { label: 'Cidades cobertas', value: cidades, valueClassName: 'text-primary' },
          { label: 'Corais vinculados', value: totalCorais },
          { label: 'Orquestras vinculadas', value: totalOrquestras, valueClassName: 'text-blue-400' },
        ]}
        columns={[
          {
            key: 'descricao',
            header: 'Descrição',
            render: item => (
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10">
                  <Church className="h-4 w-4 text-amber-400" />
                </div>
                <div>
                  <p className="text-card-foreground font-medium">{item.descricao ?? item.nome}</p>
                  <p className="text-muted-foreground text-xs">{item.cidade}</p>
                </div>
              </div>
            ),
          },
          { key: 'g_cidade_id', header: 'Município', render: item => item.cidade, className: 'hidden lg:table-cell' },
          { key: 'endereco', header: 'Endereço' },
          { key: 'ativo', header: 'Ativo', render: item => (item.ativo ? 'Sim' : 'Não') },
        ]}
        data={filteredIgrejas}
      />

      <ResourceFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editingItem ? 'Editar igreja' : 'Nova igreja'}
        description="Preencha os dados da igreja."
        fields={igrejaFields}
        initialValues={editingItem ? { ...editingItem, descricao: editingItem.descricao ?? editingItem.nome } : { ativo: true }}
        onSubmit={handleSubmit}
        submitLabel={editingItem ? 'Atualizar igreja' : 'Criar igreja'}
        submittingLabel={editingItem ? 'Atualizando...' : 'Criando...'}
      />
    </>
  );
}
