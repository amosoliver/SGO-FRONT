"use client"

import { Spinner } from "@/components/ui/spinner"
import { useApiResource } from "@/hooks/use-api-resource"
import { cn } from "@/lib/utils"
import { mapNaipeItem, type NaipeItem } from "@/lib/resource-mappers"

interface NaipesOverviewProps {
  naipes?: NaipeItem[]
  isLoading?: boolean
  error?: string | null
}

const naipeEndpoints = ["g_naipes"]

export function NaipesOverview({
  naipes: externalNaipes,
  isLoading: externalLoading,
  error: externalError,
}: NaipesOverviewProps) {
  const {
    data: internalNaipes,
    isLoading: internalLoading,
    error: internalError,
  } = useApiResource({
    endpoints: naipeEndpoints,
    mapItem: mapNaipeItem,
  })

  const naipes = externalNaipes ?? internalNaipes
  const isLoading = externalLoading ?? internalLoading
  const error = externalError ?? internalError
  const total = naipes.reduce((acc, naipe) => acc + naipe.membros, 0)
  const totalForWidth = total || naipes.length

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-card-foreground mb-6">
        Distribuição por Naipe
      </h3>

      {isLoading ? (
        <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
          <Spinner className="mr-2 h-4 w-4" />
          Carregando naipes...
        </div>
      ) : error ? (
        <div className="flex h-32 items-center justify-center text-center text-sm text-muted-foreground">
          {error}
        </div>
      ) : naipes.length === 0 ? (
        <div className="flex h-32 items-center justify-center text-center text-sm text-muted-foreground">
          Nenhum naipe encontrado.
        </div>
      ) : (
        <>
          <div className="flex h-4 w-full overflow-hidden rounded-full mb-6">
            {naipes.map((naipe) => (
              <div
                key={naipe.id}
                className={cn("h-full transition-all", naipe.cor)}
                style={{ width: `${(naipe.membros / totalForWidth) * 100}%` }}
              />
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4">
            {naipes.map((naipe) => (
              <div key={naipe.id} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={cn("h-3 w-3 rounded-full", naipe.cor)} />
                  <span className="text-sm text-muted-foreground">{naipe.nome}</span>
                </div>
                <span className="text-sm font-medium text-card-foreground">
                  {naipe.membros}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-4 border-t border-border">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total de membros</span>
              <span className="text-lg font-bold text-card-foreground">{total}</span>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
