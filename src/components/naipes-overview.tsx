'use client';

import { Spinner } from '@/src/components/ui/spinner';
import { useApiResource } from '@/src/hooks/use-api-resource';
import { mapNaipeItem, type NaipeItem } from '@/src/lib/resource-mappers';
import { cn } from '@/src/lib/utils';

interface NaipesOverviewProps {
  naipes?: NaipeItem[];
  isLoading?: boolean;
  error?: string | null;
}

const naipeEndpoints = ['g_naipes'];

export function NaipesOverview({ naipes: externalNaipes, isLoading: externalLoading, error: externalError }: NaipesOverviewProps) {
  const {
    data: internalNaipes,
    isLoading: internalLoading,
    error: internalError,
  } = useApiResource({
    endpoints: naipeEndpoints,
    mapItem: mapNaipeItem,
  });

  const naipes = externalNaipes ?? internalNaipes;
  const isLoading = externalLoading ?? internalLoading;
  const error = externalError ?? internalError;
  const total = naipes.reduce((acc, naipe) => acc + naipe.membros, 0);
  const totalForWidth = total || naipes.length;

  return (
    <div className="border-border bg-card rounded-xl border p-4 shadow-sm sm:p-6">
      <h3 className="text-card-foreground mb-6 text-lg font-semibold">Distribuição por Naipe</h3>

      {isLoading ? (
        <div className="text-muted-foreground flex h-32 items-center justify-center text-sm">
          <Spinner className="mr-2 h-4 w-4" />
          Carregando naipes...
        </div>
      ) : error ? (
        <div className="text-muted-foreground flex h-32 items-center justify-center text-center text-sm">{error}</div>
      ) : naipes.length === 0 ? (
        <div className="text-muted-foreground flex h-32 items-center justify-center text-center text-sm">Nenhum naipe encontrado.</div>
      ) : (
        <>
          <div className="mb-6 flex h-4 w-full overflow-hidden rounded-full">
            {naipes.map(naipe => (
              <div key={naipe.id} className={cn('h-full transition-all', naipe.cor)} style={{ width: `${(naipe.membros / totalForWidth) * 100}%` }} />
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4">
            {naipes.map(naipe => (
              <div key={naipe.id} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={cn('h-3 w-3 rounded-full', naipe.cor)} />
                  <span className="text-muted-foreground text-sm">{naipe.nome}</span>
                </div>
                <span className="text-card-foreground text-sm font-medium">{naipe.membros}</span>
              </div>
            ))}
          </div>

          <div className="border-border mt-6 border-t pt-4">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground text-sm">Total de membros</span>
              <span className="text-card-foreground text-lg font-bold">{total}</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
