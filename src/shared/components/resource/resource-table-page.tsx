'use client';

import { MoreHorizontal, Plus, Search } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import { DataTable } from '@/shared/components/data-display/data-table';
import { ApiErrorState } from '@/shared/components/feedback/api-error-state';
import { AppShell } from '@/shared/layout/app-shell';

type ResourceRow = {
  id: string | number;
};

type ResourceColumn<T extends ResourceRow> = {
  key: keyof T | string;
  header: string;
  render?: (item: T) => React.ReactNode;
  className?: string;
};

interface ResourceStat {
  label: string;
  value: string | number;
  valueClassName?: string;
}

interface ResourceTablePageProps<T extends ResourceRow> {
  title: string;
  description: string;
  searchPlaceholder: string;
  createLabel: string;
  stats: ResourceStat[];
  columns: ResourceColumn<T>[];
  data: T[];
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  isLoading?: boolean;
  errorMessage?: string | null;
  emptyMessage?: string;
  onCreate?: () => void;
  renderRowActions?: (item: T) => React.ReactNode;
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
  emptyMessage = 'Nenhum registro encontrado.',
  onCreate,
  renderRowActions,
}: ResourceTablePageProps<T>) {
  return (
    <AppShell title={title} description={description}>
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
        <div className="relative">
          <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
          <Input placeholder={searchPlaceholder} className="bg-secondary border-border w-full pl-9 sm:w-72" value={searchValue} onChange={event => onSearchChange?.(event.target.value)} />
        </div>
        <Button className="w-full gap-2 sm:w-auto" onClick={onCreate}>
          <Plus className="h-4 w-4" />
          {createLabel}
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        {stats.map(stat => (
          <div key={stat.label} className="border-border bg-card rounded-xl border p-4">
            <p className="text-muted-foreground text-xs sm:text-sm">{stat.label}</p>
            <p className={cn('text-card-foreground text-xl font-bold sm:text-2xl', stat.valueClassName)}>{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto">
        {isLoading ? (
          <div className="border-border bg-card text-muted-foreground flex h-40 items-center justify-center rounded-xl border text-sm">
            <Spinner className="mr-2 h-4 w-4" />
            Carregando dados...
          </div>
        ) : errorMessage ? (
          <div className="border-border bg-card rounded-xl border border-dashed p-4">
            <ApiErrorState error={new Error(errorMessage)} />
          </div>
        ) : data.length === 0 ? (
          <div className="border-border bg-card text-muted-foreground flex h-40 items-center justify-center rounded-xl border border-dashed px-6 text-center text-sm">{emptyMessage}</div>
        ) : (
          <DataTable
            columns={[
              ...columns,
              {
                key: 'actions',
                header: '',
                render: item =>
                  renderRowActions ? (
                    renderRowActions(item)
                  ) : (
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <MoreHorizontal className="text-muted-foreground h-4 w-4" />
                    </Button>
                  ),
                className: 'w-12',
              },
            ]}
            data={data}
          />
        )}
      </div>
    </AppShell>
  );
}
