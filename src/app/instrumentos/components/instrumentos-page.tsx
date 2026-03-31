'use client';

import { Disc3 } from 'lucide-react';
import { useState } from 'react';

import { mapInstrumentoItem, matchesSearch } from '@/lib/resource-mappers';
import { apiResourceRequest, getErrorDescription, getErrorPresentation } from '@/services/api';
import { ResourceActionDropdown } from '@/shared/components/resource/resource-action-dropdown';
import { ResourceFormDialog, type ResourceFormField } from '@/shared/components/resource/resource-form-dialog';
import { ResourceTablePage } from '@/shared/components/resource/resource-table-page';
import { useApiResource } from '@/shared/hooks/use-api-resource';
import { useSweetAlert } from '@/shared/providers/sweet-alert-provider';

const instrumentoEndpoints = ['g_instrumentos'];
const instrumentoFields: ResourceFormField[] = [
  { name: 'descricao', label: 'Descrição', required: true, placeholder: 'Descrição do instrumento', cols: 2 },
  { name: 'ordem', label: 'Ordem', type: 'number', placeholder: '1' },
];

export default function InstrumentosPage() {
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ReturnType<typeof mapInstrumentoItem> | null>(null);
  const { confirm, notify } = useSweetAlert();
  const {
    data: instrumentos,
    isLoading,
    error,
    reload,
  } = useApiResource({
    endpoints: instrumentoEndpoints,
    mapItem: mapInstrumentoItem,
  });

  const filteredInstrumentos = instrumentos.filter(item => matchesSearch(item, search));

  async function handleSubmit(values: Record<string, unknown>) {
    try {
      await apiResourceRequest(editingItem ? `g_instrumentos/${editingItem.id}` : 'g_instrumentos', {
        method: editingItem ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          g_instrumento: {
            descricao: values.descricao,
            ordem: values.ordem || undefined,
          },
        }),
      });

      await reload();
      setEditingItem(null);
      await notify({
        title: editingItem ? 'Instrumento atualizado' : 'Instrumento criado',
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
      title: 'Excluir instrumento?',
      description: 'Essa ação não pode ser desfeita.',
      confirmText: 'Excluir',
      tone: 'warning',
    });

    if (!confirmed) return;

    try {
      await apiResourceRequest(`g_instrumentos/${id}`, { method: 'DELETE' });
      await reload();
      await notify({
        title: 'Instrumento removido',
        description: 'O registro foi excluído com sucesso.',
        tone: 'success',
      });
    } catch (apiError) {
      const presentation = getErrorPresentation(apiError);
      await notify({ title: presentation.title, description: getErrorDescription(apiError), tone: 'error' });
    }
  }

  return (
    <>
      <ResourceTablePage
        title="Instrumentos"
        description="Gerencie os instrumentos cadastrados no sistema."
        searchPlaceholder="Buscar instrumento..."
        createLabel="Novo Instrumento"
        stats={[
          { label: 'Instrumentos', value: instrumentos.length },
          { label: 'Com ordem definida', value: instrumentos.filter(item => item.ordem > 0).length, valueClassName: 'text-primary' },
          { label: 'Filtrados', value: filteredInstrumentos.length },
          { label: 'Maior ordem', value: instrumentos.reduce((max, item) => Math.max(max, item.ordem), 0) },
        ]}
        columns={[
          {
            key: 'descricao',
            header: 'Descrição',
            render: item => (
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 flex h-9 w-9 items-center justify-center rounded-xl">
                  <Disc3 className="text-primary h-4 w-4" />
                </div>
                <span className="text-card-foreground font-medium">{item.descricao}</span>
              </div>
            ),
          },
          { key: 'ordem', header: 'Ordem' },
        ]}
        data={filteredInstrumentos}
        searchValue={search}
        onSearchChange={setSearch}
        isLoading={isLoading}
        errorMessage={error}
        emptyMessage="Nenhum instrumento encontrado."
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
      />

      <ResourceFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editingItem ? 'Editar instrumento' : 'Novo instrumento'}
        description="Preencha os dados do instrumento."
        fields={instrumentoFields}
        initialValues={editingItem ?? {}}
        onSubmit={handleSubmit}
        submitLabel={editingItem ? 'Atualizar instrumento' : 'Criar instrumento'}
        submittingLabel={editingItem ? 'Atualizando...' : 'Criando...'}
      />
    </>
  );
}
