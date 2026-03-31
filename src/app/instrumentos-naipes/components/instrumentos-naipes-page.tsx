'use client';

import { Link2 } from 'lucide-react';
import { useState } from 'react';

import { mapInstrumentoNaipeItem, matchesSearch } from '@/lib/resource-mappers';
import { apiResourceRequest, getErrorDescription, getErrorPresentation } from '@/services/api';
import { ResourceActionDropdown } from '@/shared/components/resource/resource-action-dropdown';
import { ResourceFormDialog, type ResourceFormField } from '@/shared/components/resource/resource-form-dialog';
import { ResourceTablePage } from '@/shared/components/resource/resource-table-page';
import { useApiResource } from '@/shared/hooks/use-api-resource';
import { useSweetAlert } from '@/shared/providers/sweet-alert-provider';

const instrumentoNaipeEndpoints = ['g_instrumentos_naipes'];
const instrumentoNaipeFields: ResourceFormField[] = [
  {
    name: 'g_instrumento_id',
    label: 'Instrumento',
    type: 'select',
    required: true,
    referenceEndpoint: 'g_instrumentos',
    referenceLabelKeys: ['descricao', 'nome'],
    valueType: 'number',
  },
  {
    name: 'g_naipe_id',
    label: 'Naipe',
    type: 'select',
    required: true,
    referenceEndpoint: 'g_naipes',
    referenceLabelKeys: ['descricao', 'nome'],
    valueType: 'number',
  },
  { name: 'ordem', label: 'Ordem', type: 'number', placeholder: '1', cols: 2 },
];

export default function InstrumentosNaipesPage() {
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ReturnType<typeof mapInstrumentoNaipeItem> | null>(null);
  const { confirm, notify } = useSweetAlert();
  const {
    data: vinculos,
    isLoading,
    error,
    reload,
  } = useApiResource({
    endpoints: instrumentoNaipeEndpoints,
    mapItem: mapInstrumentoNaipeItem,
  });

  const filteredVinculos = vinculos.filter(item => matchesSearch(item, search));

  async function handleSubmit(values: Record<string, unknown>) {
    try {
      await apiResourceRequest(editingItem ? `g_instrumentos_naipes/${editingItem.id}` : 'g_instrumentos_naipes', {
        method: editingItem ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          g_instrumento_naipe: {
            g_instrumento_id: values.g_instrumento_id,
            g_naipe_id: values.g_naipe_id,
            ordem: values.ordem || undefined,
          },
        }),
      });

      await reload();
      setEditingItem(null);
      await notify({
        title: editingItem ? 'Vínculo atualizado' : 'Vínculo criado',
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
      title: 'Excluir vínculo?',
      description: 'Essa ação não pode ser desfeita.',
      confirmText: 'Excluir',
      tone: 'warning',
    });

    if (!confirmed) return;

    try {
      await apiResourceRequest(`g_instrumentos_naipes/${id}`, { method: 'DELETE' });
      await reload();
      await notify({
        title: 'Vínculo removido',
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
        title="Instrumentos x Naipes"
        description="Gerencie os vínculos entre instrumentos e naipes."
        searchPlaceholder="Buscar vínculo..."
        createLabel="Novo Vínculo"
        stats={[
          { label: 'Vínculos', value: vinculos.length },
          { label: 'Instrumentos usados', value: new Set(vinculos.map(item => item.instrumento)).size, valueClassName: 'text-primary' },
          { label: 'Naipes usados', value: new Set(vinculos.map(item => item.naipe)).size },
          { label: 'Filtrados', value: filteredVinculos.length },
        ]}
        columns={[
          {
            key: 'instrumento',
            header: 'Instrumento',
            render: item => (
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 flex h-9 w-9 items-center justify-center rounded-xl">
                  <Link2 className="text-primary h-4 w-4" />
                </div>
                <span className="text-card-foreground font-medium">{item.instrumento}</span>
              </div>
            ),
          },
          { key: 'naipe', header: 'Naipe' },
          { key: 'ordem', header: 'Ordem' },
        ]}
        data={filteredVinculos}
        searchValue={search}
        onSearchChange={setSearch}
        isLoading={isLoading}
        errorMessage={error}
        emptyMessage="Nenhum vínculo encontrado."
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
        title={editingItem ? 'Editar vínculo' : 'Novo vínculo'}
        description="Preencha os dados do vínculo entre instrumento e naipe."
        fields={instrumentoNaipeFields}
        initialValues={editingItem ?? {}}
        onSubmit={handleSubmit}
        submitLabel={editingItem ? 'Atualizar vínculo' : 'Criar vínculo'}
        submittingLabel={editingItem ? 'Atualizando...' : 'Criando...'}
      />
    </>
  );
}
