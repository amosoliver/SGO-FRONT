'use client';

import { Filter, KeyRound, Plus, Save, Search, ShieldCheck, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { mapPerfilItem, mapPerfilPermissaoItem, mapPermissaoItem, matchesSearch } from '@/lib/resource-mappers';
import { cn } from '@/lib/utils';
import { apiResourceRequest, extractCollection, getErrorDescription, getErrorPresentation } from '@/services/api';
import { DataTable } from '@/shared/components/data-display/data-table';
import { ApiErrorState } from '@/shared/components/feedback/api-error-state';
import { ResourceActionDropdown } from '@/shared/components/resource/resource-action-dropdown';
import { useApiResource } from '@/shared/hooks/use-api-resource';
import { Header } from '@/shared/layout/header';
import { Sidebar } from '@/shared/layout/sidebar';
import { useSweetAlert } from '@/shared/providers/sweet-alert-provider';

const perfilEndpoints = ['g_perfis'];
const permissaoEndpoints = ['g_permissoes'];

type DialogTab = 'geral' | 'permissoes';

function formatControllerName(value?: string) {
  if (!value) return 'Geral';
  return value.replace(/_/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase());
}

export default function PerfisPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [search, setSearch] = useState('');
  const [permissionSearch, setPermissionSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DialogTab>('geral');
  const [editingItem, setEditingItem] = useState<ReturnType<typeof mapPerfilItem> | null>(null);
  const [descricao, setDescricao] = useState('');
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<number[]>([]);
  const [permissionsLoading, setPermissionsLoading] = useState(false);
  const [permissionsSaving, setPermissionsSaving] = useState(false);
  const [permissionsError, setPermissionsError] = useState<string | null>(null);
  const { confirm, notify } = useSweetAlert();

  const {
    data: perfis,
    isLoading,
    error,
    reload,
  } = useApiResource({
    endpoints: perfilEndpoints,
    mapItem: mapPerfilItem,
  });
  const {
    data: permissoes,
    isLoading: loadingPermissoesCatalogo,
    error: permissoesCatalogoError,
  } = useApiResource({
    endpoints: permissaoEndpoints,
    mapItem: mapPermissaoItem,
  });

  const filteredPerfis = perfis.filter(item => matchesSearch(item, search));
  const groupedAllPermissionOptions = useMemo(() => {
    return permissoes.reduce<Record<string, typeof permissoes>>((acc, permission) => {
      const controllerKey = permission.nomeControlador?.trim() || permission.controlador?.trim() || 'Outros';

      if (!acc[controllerKey]) {
        acc[controllerKey] = [];
      }

      acc[controllerKey].push(permission);
      return acc;
    }, {});
  }, [permissoes]);
  const filteredGroupedPermissionOptions = useMemo(() => {
    const normalizedSearch = permissionSearch.trim().toLowerCase();

    if (!normalizedSearch) {
      return groupedAllPermissionOptions;
    }

    return Object.entries(groupedAllPermissionOptions).reduce<Record<string, typeof permissoes>>((acc, [controller, controllerPermissions]) => {
      const filteredPermissions = controllerPermissions.filter(permission => matchesSearch(permission, normalizedSearch));

      if (filteredPermissions.length > 0) {
        acc[controller] = filteredPermissions;
      }

      return acc;
    }, {});
  }, [groupedAllPermissionOptions, permissionSearch, permissoes]);
  const selectedPermissionsByController = useMemo(() => {
    return Object.entries(groupedAllPermissionOptions).reduce<Record<string, typeof permissoes>>((acc, [controller, controllerPermissions]) => {
      const selectedPermissions = controllerPermissions.filter(permission => selectedPermissionIds.includes(Number(permission.id)));

      if (selectedPermissions.length > 0) {
        acc[controller] = selectedPermissions;
      }

      return acc;
    }, {});
  }, [groupedAllPermissionOptions, permissoes, selectedPermissionIds]);
  const totalPermissoes = permissoes.length;
  const totalSelecionadas = selectedPermissionIds.length;
  const todasSelecionadas = totalPermissoes > 0 && totalSelecionadas === totalPermissoes;

  useEffect(() => {
    if (!dialogOpen) {
      return;
    }

    if (!editingItem) {
      setSelectedPermissionIds([]);
      setPermissionsError(null);
      return;
    }

    const currentEditingItem = editingItem;
    let ignore = false;

    async function loadPerfilPermissoes() {
      try {
        setPermissionsLoading(true);
        setPermissionsError(null);

        const response = await apiResourceRequest<Record<string, unknown>>(`g_perfis_permissoes/${currentEditingItem.id}`);
        const items = extractCollection(response);
        const mapped = items.map((item, index) => mapPerfilPermissaoItem(item, index));

        if (!ignore) {
          setSelectedPermissionIds(mapped.map(item => item.g_permissao_id).filter((id): id is number => typeof id === 'number' && id > 0));
        }
      } catch (apiError) {
        if (!ignore) {
          setSelectedPermissionIds([]);
          setPermissionsError(getErrorDescription(apiError));
        }
      } finally {
        if (!ignore) {
          setPermissionsLoading(false);
        }
      }
    }

    loadPerfilPermissoes();

    return () => {
      ignore = true;
    };
  }, [dialogOpen, editingItem]);

  function openCreateDialog() {
    setEditingItem(null);
    setDescricao('');
    setPermissionSearch('');
    setPermissionsError(null);
    setSelectedPermissionIds([]);
    setActiveTab('geral');
    setDialogOpen(true);
  }

  function openEditDialog(item: ReturnType<typeof mapPerfilItem>, tab: DialogTab = 'geral') {
    setEditingItem(item);
    setDescricao(item.descricao);
    setPermissionSearch('');
    setPermissionsError(null);
    setActiveTab(tab);
    setDialogOpen(true);
  }

  function togglePermission(permissionId: number) {
    setSelectedPermissionIds(current => (current.includes(permissionId) ? current.filter(id => id !== permissionId) : [...current, permissionId]));
  }

  function toggleAllPermissions() {
    if (todasSelecionadas) {
      setSelectedPermissionIds([]);
      return;
    }

    setSelectedPermissionIds(permissoes.map(permission => Number(permission.id)));
  }

  function clearPermissionSelection() {
    setSelectedPermissionIds([]);
  }

  async function handleSaveProfile() {
    if (!descricao.trim()) {
      await notify({
        title: 'Descrição obrigatória',
        description: 'Informe a descrição do perfil para continuar.',
        tone: 'error',
      });
      return;
    }

    try {
      const response = await apiResourceRequest<{
        data?: {
          id?: string | number;
          descricao?: string;
          quantidade_usuarios?: number;
          quantidade_permissoes?: number;
        };
      }>(editingItem ? `g_perfis/${editingItem.id}` : 'g_perfis', {
        method: editingItem ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          g_perfil: {
            descricao: descricao.trim(),
          },
        }),
      });

      await reload();

      if (editingItem) {
        setEditingItem({ ...editingItem, descricao: descricao.trim() });
      } else if (response.data?.id) {
        setEditingItem({
          id: String(response.data.id),
          descricao: String(response.data.descricao ?? descricao.trim()),
          quantidadeUsuarios: Number(response.data.quantidade_usuarios ?? 0),
          quantidadePermissoes: Number(response.data.quantidade_permissoes ?? 0),
        });
      }

      await notify({
        title: editingItem ? 'Perfil atualizado' : 'Perfil criado',
        description: editingItem ? 'Os dados gerais do perfil foram atualizados.' : 'Perfil criado com sucesso. Você já pode configurar a aba de permissões.',
        tone: 'success',
      });

      if (!editingItem) {
        setActiveTab('permissoes');
      }
    } catch (apiError) {
      const presentation = getErrorPresentation(apiError);
      await notify({ title: presentation.title, description: getErrorDescription(apiError), tone: 'error' });
    }
  }

  async function handleDelete(id: string) {
    const confirmed = await confirm({
      title: 'Excluir perfil?',
      description: 'Essa ação remove o perfil do catálogo ativo.',
      confirmText: 'Excluir',
      tone: 'warning',
    });

    if (!confirmed) {
      return;
    }

    try {
      await apiResourceRequest(`g_perfis/${id}`, { method: 'DELETE' });
      await reload();
      if (editingItem?.id === id) {
        setDialogOpen(false);
        setEditingItem(null);
      }
      await notify({
        title: 'Perfil removido',
        description: 'O registro foi excluído com sucesso.',
        tone: 'success',
      });
    } catch (apiError) {
      const presentation = getErrorPresentation(apiError);
      await notify({ title: presentation.title, description: getErrorDescription(apiError), tone: 'error' });
    }
  }

  async function handleSavePermissions() {
    if (!editingItem) {
      await notify({
        title: 'Salve o perfil primeiro',
        description: 'Crie o perfil na aba Geral antes de configurar as permissões.',
        tone: 'error',
      });
      return;
    }

    try {
      setPermissionsSaving(true);
      setPermissionsError(null);

      await apiResourceRequest(`g_perfis_permissoes/${editingItem.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          g_perfil_permissao: {
            g_permissoes_ids: selectedPermissionIds,
          },
        }),
      });

      const refreshed = await apiResourceRequest<Record<string, unknown>>(`g_perfis_permissoes/${editingItem.id}`);
      const items = extractCollection(refreshed);
      const mapped = items.map((item, index) => mapPerfilPermissaoItem(item, index));
      setSelectedPermissionIds(mapped.map(item => item.g_permissao_id).filter((id): id is number => typeof id === 'number' && id > 0));
      await reload();
      await notify({
        title: 'Permissões atualizadas',
        description: 'As permissões foram salvas na configuração do perfil.',
        tone: 'success',
      });
    } catch (apiError) {
      const presentation = getErrorPresentation(apiError);
      setPermissionsError(getErrorDescription(apiError));
      await notify({ title: presentation.title, description: getErrorDescription(apiError), tone: 'error' });
    } finally {
      setPermissionsSaving(false);
    }
  }

  return (
    <div className="bg-background min-h-screen">
      <Sidebar onCollapsedChange={setSidebarCollapsed} />
      <div className={cn('transition-all duration-300', 'lg:pl-64', sidebarCollapsed && 'lg:pl-16')}>
        <Header title="Perfis" description="Cadastre perfis e configure permissões no próprio perfil." />
        <main className="space-y-6 p-4 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                <Input placeholder="Buscar perfil..." className="bg-secondary border-border w-full pl-9 sm:w-72" value={search} onChange={event => setSearch(event.target.value)} />
              </div>
              <Button variant="secondary" className="w-full gap-2 sm:w-auto">
                <Filter className="h-4 w-4" />
                Filtros
              </Button>
            </div>
            <Button className="w-full gap-2 sm:w-auto" onClick={openCreateDialog}>
              <Plus className="h-4 w-4" />
              Novo Perfil
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
            <div className="border-border bg-card rounded-xl border p-4">
              <p className="text-muted-foreground text-xs sm:text-sm">Perfis</p>
              <p className="text-card-foreground text-xl font-bold sm:text-2xl">{perfis.length}</p>
            </div>
            <div className="border-border bg-card rounded-xl border p-4">
              <p className="text-muted-foreground text-xs sm:text-sm">Permissões cadastradas</p>
              <p className="text-primary text-xl font-bold sm:text-2xl">{permissoes.length}</p>
            </div>
            <div className="border-border bg-card rounded-xl border p-4">
              <p className="text-muted-foreground text-xs sm:text-sm">Filtrados</p>
              <p className="text-card-foreground text-xl font-bold sm:text-2xl">{filteredPerfis.length}</p>
            </div>
            <div className="border-border bg-card rounded-xl border p-4">
              <p className="text-muted-foreground text-xs sm:text-sm">Catálogo ativo</p>
              <p className="text-xl font-bold text-amber-400 sm:text-2xl">{permissoes.length}</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            {isLoading ? (
              <div className="border-border bg-card text-muted-foreground flex h-40 items-center justify-center rounded-xl border text-sm">
                <Spinner className="mr-2 h-4 w-4" />
                Carregando perfis...
              </div>
            ) : error ? (
              <div className="border-border bg-card rounded-xl border border-dashed p-4">
                <ApiErrorState error={error} />
              </div>
            ) : (
              <DataTable
                columns={[
                  {
                    key: 'descricao',
                    header: 'Perfil',
                    render: item => (
                      <div className="flex items-center gap-3">
                        <div className="bg-primary/10 text-primary flex h-9 w-9 items-center justify-center rounded-full">
                          <KeyRound className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-card-foreground font-medium">{item.descricao}</p>
                          <p className="text-muted-foreground text-xs">
                            {item.quantidadeUsuarios} usuário(s) e {item.quantidadePermissoes} permissão(ões)
                          </p>
                        </div>
                      </div>
                    ),
                  },
                  {
                    key: 'quantidadeUsuarios',
                    header: 'Usuários',
                    render: item => (
                      <span className="text-muted-foreground inline-flex items-center gap-1 text-sm">
                        <Users className="h-3.5 w-3.5" />
                        {item.quantidadeUsuarios}
                      </span>
                    ),
                  },
                  {
                    key: 'quantidadePermissoes',
                    header: 'Permissões',
                    render: item => (
                      <span className="text-muted-foreground inline-flex items-center gap-1 text-sm">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {item.quantidadePermissoes}
                      </span>
                    ),
                  },
                  {
                    key: 'actions',
                    header: '',
                    render: item => (
                      <ResourceActionDropdown
                        onEdit={() => openEditDialog(item, 'geral')}
                        onDelete={() => handleDelete(item.id)}
                        actions={[
                          {
                            label: 'Configurar permissões',
                            icon: ShieldCheck,
                            onSelect: () => openEditDialog(item, 'permissoes'),
                          },
                        ]}
                      />
                    ),
                    className: 'w-16',
                  },
                ]}
                data={filteredPerfis}
              />
            )}
          </div>
        </main>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-5xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingItem ? `Configurar ${editingItem.descricao}` : 'Novo Perfil'}</DialogTitle>
            <DialogDescription>Ajuste os dados gerais do perfil e use a aba de permissões para vincular os acessos.</DialogDescription>
          </DialogHeader>

          <Tabs value={activeTab} onValueChange={value => setActiveTab(value as DialogTab)} className="gap-4">
            <TabsList>
              <TabsTrigger value="geral">Geral</TabsTrigger>
              <TabsTrigger value="permissoes">Permissões</TabsTrigger>
            </TabsList>

            <TabsContent value="geral" className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="grid gap-2 md:col-span-2">
                  <label className="text-foreground text-sm font-medium">Descrição</label>
                  <Input value={descricao} onChange={event => setDescricao(event.target.value)} placeholder="Ex.: Regente" />
                </div>
              </div>

              {editingItem ? (
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="border-border bg-secondary/30 rounded-xl border p-4">
                    <p className="text-muted-foreground text-xs">Usuários vinculados</p>
                    <p className="text-card-foreground mt-1 text-2xl font-bold">{editingItem.quantidadeUsuarios}</p>
                  </div>
                  <div className="border-border bg-secondary/30 rounded-xl border p-4">
                    <p className="text-muted-foreground text-xs">Permissões vinculadas</p>
                    <p className="text-primary mt-1 text-2xl font-bold">{editingItem.quantidadePermissoes}</p>
                  </div>
                </div>
              ) : (
                <div className="border-border bg-card text-muted-foreground rounded-xl border border-dashed px-4 py-3 text-sm">Salve o perfil primeiro para habilitar a aba de permissões.</div>
              )}
            </TabsContent>

            <TabsContent value="permissoes" className="space-y-4">
              {!editingItem ? (
                <div className="border-border bg-card text-muted-foreground rounded-xl border border-dashed px-4 py-3 text-sm">Crie o perfil na aba Geral para depois configurar as permissões.</div>
              ) : (
                <>
                  <div className="grid gap-4 lg:grid-cols-[0.95fr_1.4fr]">
                    <aside className="space-y-4">
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                        <div className="border-border bg-card rounded-2xl border p-4 shadow-sm">
                          <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">Permissões disponíveis</p>
                          <p className="text-card-foreground mt-1 text-2xl font-semibold">{totalPermissoes}</p>
                        </div>
                        <div className="border-border bg-card rounded-2xl border p-4 shadow-sm">
                          <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">Selecionadas para o perfil</p>
                          <p className="text-primary mt-1 text-2xl font-semibold">{totalSelecionadas}</p>
                        </div>
                      </div>

                      <div className="border-border bg-secondary/20 rounded-2xl border p-4">
                        <div className="space-y-1">
                          <p className="text-card-foreground text-sm font-semibold">Resumo das seleções</p>
                          <p className="text-muted-foreground text-xs">
                            {totalSelecionadas === 0
                              ? 'Selecione permissões à direita para vê-las aqui.'
                              : `Você selecionou ${totalSelecionadas} ${totalSelecionadas === 1 ? 'permissão' : 'permissões'}.`}
                          </p>
                        </div>

                        {totalPermissoes > 0 ? (
                          <div className="mt-3 flex flex-wrap gap-2">
                            <Button variant="outline" size="sm" onClick={clearPermissionSelection}>
                              Limpar tudo
                            </Button>
                            <Button variant="secondary" size="sm" onClick={toggleAllPermissions}>
                              {todasSelecionadas ? 'Desmarcar todas' : 'Selecionar todas'}
                            </Button>
                          </div>
                        ) : null}

                        <div className="mt-4 max-h-[20rem] space-y-3 overflow-y-auto pr-1">
                          {totalSelecionadas === 0 ? (
                            <div className="border-border bg-card text-muted-foreground rounded-2xl border border-dashed px-4 py-10 text-center text-sm">Nenhuma permissão selecionada ainda.</div>
                          ) : (
                            Object.entries(selectedPermissionsByController).map(([controller, permissions]) => (
                              <div key={controller} className="border-border bg-card rounded-2xl border p-4">
                                <div className="border-border mb-3 flex items-center justify-between gap-3 border-b pb-3">
                                  <p className="text-card-foreground text-sm font-semibold tracking-wide uppercase">{formatControllerName(controller)}</p>
                                  <span className="bg-secondary text-muted-foreground rounded-full px-2 py-0.5 text-[11px] font-semibold">
                                    {permissions.length} {permissions.length === 1 ? 'ação' : 'ações'}
                                  </span>
                                </div>
                                <div className="space-y-2">
                                  {permissions.map(permission => (
                                    <div key={permission.id} className="bg-secondary/20 flex items-center justify-between gap-3 rounded-xl px-3 py-2">
                                      <div className="min-w-0">
                                        <p className="text-card-foreground text-sm font-medium">{permission.nomeAcao || permission.acao}</p>
                                        <p className="text-muted-foreground text-xs uppercase">{permission.acao}</p>
                                      </div>
                                      <button type="button" onClick={() => togglePermission(Number(permission.id))} className="text-destructive text-xs font-semibold hover:underline">
                                        Remover
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </aside>

                    <section className="space-y-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h3 className="text-card-foreground text-base font-semibold">Permissões do perfil</h3>
                          <p className="text-muted-foreground text-sm">Selecione as permissões e salve na configuração do perfil.</p>
                        </div>
                        <Button className="gap-2" onClick={handleSavePermissions} disabled={permissionsSaving}>
                          <Save className="h-4 w-4" />
                          {permissionsSaving ? 'Salvando...' : 'Salvar permissões'}
                        </Button>
                      </div>

                      <div className="relative">
                        <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                        <Input
                          placeholder="Buscar permissões por nome, ação ou controlador"
                          className="bg-secondary border-border pl-9"
                          value={permissionSearch}
                          onChange={event => setPermissionSearch(event.target.value)}
                        />
                      </div>

                      {permissionsError ? (
                        <div className="border-border bg-card rounded-xl border border-dashed p-4">
                          <ApiErrorState error={permissionsError} />
                        </div>
                      ) : null}

                      {loadingPermissoesCatalogo ? (
                        <div className="border-border bg-card text-muted-foreground flex h-32 items-center justify-center rounded-xl border text-sm">
                          <Spinner className="mr-2 h-4 w-4" />
                          Carregando catálogo de permissões...
                        </div>
                      ) : permissoesCatalogoError ? (
                        <div className="border-border bg-card rounded-xl border border-dashed p-4">
                          <ApiErrorState error={permissoesCatalogoError} />
                        </div>
                      ) : permissionsLoading ? (
                        <div className="border-border bg-card text-muted-foreground flex h-32 items-center justify-center rounded-xl border text-sm">
                          <Spinner className="mr-2 h-4 w-4" />
                          Carregando permissões do perfil...
                        </div>
                      ) : totalPermissoes === 0 ? (
                        <div className="border-border bg-card text-muted-foreground rounded-xl border border-dashed px-4 py-10 text-center text-sm">Nenhuma permissão encontrada no sistema.</div>
                      ) : Object.keys(filteredGroupedPermissionOptions).length === 0 ? (
                        <div className="border-border bg-card text-muted-foreground rounded-xl border border-dashed px-4 py-10 text-center text-sm">
                          Nenhuma permissão encontrada para &quot;{permissionSearch}&quot;.
                        </div>
                      ) : (
                        <div className="max-h-[28rem] space-y-4 overflow-y-auto pr-1">
                          {Object.entries(filteredGroupedPermissionOptions).map(([controller, controllerPermissions]) => (
                            <div key={controller} className="border-border bg-card rounded-2xl border p-4 shadow-sm">
                              <div className="border-border mb-3 flex items-center justify-between gap-3 border-b pb-3">
                                <div>
                                  <p className="text-card-foreground font-semibold tracking-wide uppercase">{formatControllerName(controller)}</p>
                                  <p className="text-muted-foreground text-xs">
                                    {controllerPermissions.length} {controllerPermissions.length === 1 ? 'ação' : 'ações'}
                                  </p>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                {controllerPermissions.map(permission => {
                                  const checked = selectedPermissionIds.includes(Number(permission.id));

                                  return (
                                    <label
                                      key={permission.id}
                                      className={cn(
                                        'flex items-start gap-3 rounded-2xl border p-4 transition',
                                        checked ? 'border-primary/40 bg-primary/5' : 'border-border bg-secondary/10 hover:border-primary/30'
                                      )}
                                    >
                                      <Checkbox checked={checked} onCheckedChange={() => togglePermission(Number(permission.id))} />
                                      <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                          <p className="text-card-foreground text-sm font-semibold">{permission.nomeAcao || permission.acao}</p>
                                          <span
                                            className={cn(
                                              'rounded-full border px-2 py-0.5 text-[11px] font-medium',
                                              permission.admin ? 'border-red-500/30 bg-red-500/10 text-red-400' : 'border-border bg-secondary text-muted-foreground'
                                            )}
                                          >
                                            {permission.admin ? 'Admin' : 'Operacional'}
                                          </span>
                                        </div>
                                        <p className="text-muted-foreground/80 mt-1 text-xs uppercase">
                                          {permission.controlador}#{permission.acao}
                                        </p>
                                      </div>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  </div>
                </>
              )}
            </TabsContent>
          </Tabs>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Fechar
            </Button>
            <Button className="gap-2" onClick={handleSaveProfile}>
              <Save className="h-4 w-4" />
              {editingItem ? 'Salvar perfil' : 'Criar perfil'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
