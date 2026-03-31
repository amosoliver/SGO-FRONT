"use client"

import { MoreHorizontal, Plus, Search } from "lucide-react"

import { AppShell } from "@/components/app-shell"
import { ApiErrorState } from "@/components/api-error-state"
import { DataTable } from "@/components/data-table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

type ResourceRow = {
  id: string | number
}

type ResourceColumn<T extends ResourceRow> = {
  key: keyof T | string
  header: string
  render?: (item: T) => React.ReactNode
  className?: string
}

interface ResourceStat {
  label: string
  value: string | number
  valueClassName?: string
}

interface ResourceTablePageProps<T extends ResourceRow> {
  title: string
  description: string
  searchPlaceholder: string
  createLabel: string
  stats: ResourceStat[]
  columns: ResourceColumn<T>[]
  data: T[]
  searchValue?: string
  onSearchChange?: (value: string) => void
  isLoading?: boolean
  errorMessage?: string | null
  emptyMessage?: string
  onCreate?: () => void
  renderRowActions?: (item: T) => React.ReactNode
}

export function ResourceTablePage<T extends ResourceRow>({
  title,
  description,
  searchPlaceholder,
  createLabel,
  stats,
  columns,
  data,
  searchValue,
  onSearchChange,
  isLoading = false,
  errorMessage,
  emptyMessage = "Nenhum registro encontrado.",
  onCreate,
  renderRowActions,
}: ResourceTablePageProps<T>) {
  return (
    <AppShell title={title} description={description}>
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={searchPlaceholder}
            className="w-full sm:w-72 pl-9 bg-secondary border-border"
            value={searchValue}
            onChange={(event) => onSearchChange?.(event.target.value)}
          />
        </div>
        <Button className="gap-2 w-full sm:w-auto" onClick={onCreate}>
          <Plus className="h-4 w-4" />
          {createLabel}
        </Button>
      </div>

      <div className="grid gap-3 sm:gap-4 grid-cols-2 md:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs sm:text-sm text-muted-foreground">{stat.label}</p>
            <p
              className={cn(
                "text-xl sm:text-2xl font-bold text-card-foreground",
                stat.valueClassName
              )}
            >
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto">
        {isLoading ? (
          <div className="flex h-40 items-center justify-center rounded-xl border border-border bg-card text-sm text-muted-foreground">
            <Spinner className="mr-2 h-4 w-4" />
            Carregando dados...
          </div>
        ) : errorMessage ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-4">
            <ApiErrorState error={new Error(errorMessage)} />
          </div>
        ) : data.length === 0 ? (
          <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 text-center text-sm text-muted-foreground">
            {emptyMessage}
          </div>
        ) : (
          <DataTable
            columns={[
              ...columns,
              {
                key: "actions",
                header: "",
                render: (item) =>
                  renderRowActions ? (
                    renderRowActions(item)
                  ) : (
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  ),
                className: "w-12",
              },
            ]}
            data={data}
          />
        )}
      </div>
    </AppShell>
  )
}
