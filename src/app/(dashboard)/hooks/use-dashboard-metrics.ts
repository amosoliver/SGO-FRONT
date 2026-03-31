'use client';

import { mapCoralItem, mapEventoItem, mapMusicaItem, mapNaipeItem, mapPessoaItem } from '@/lib/resource-mappers';
import { useApiResource } from '@/shared/hooks/use-api-resource';

const pessoaEndpoints = ['g_pessoa_naipes'];
const eventoEndpoints = ['m_eventos'];
const musicaEndpoints = ['m_musicas'];
const coralEndpoints = ['c_corais'];
const naipeEndpoints = ['g_naipes'];

export function useDashboardMetrics() {
  const pessoasQuery = useApiResource({
    endpoints: pessoaEndpoints,
    mapItem: mapPessoaItem,
  });
  const eventosQuery = useApiResource({
    endpoints: eventoEndpoints,
    mapItem: mapEventoItem,
  });
  const musicasQuery = useApiResource({
    endpoints: musicaEndpoints,
    mapItem: mapMusicaItem,
  });
  const coraisQuery = useApiResource({
    endpoints: coralEndpoints,
    mapItem: mapCoralItem,
  });
  const naipesQuery = useApiResource({
    endpoints: naipeEndpoints,
    mapItem: mapNaipeItem,
  });

  return {
    corais: coraisQuery.data,
    eventos: eventosQuery.data,
    isLoadingEventos: eventosQuery.isLoading,
    isLoadingNaipes: naipesQuery.isLoading,
    musicas: musicasQuery.data,
    naipes: naipesQuery.data,
    naipesError: naipesQuery.error,
    pessoas: pessoasQuery.data,
  };
}
