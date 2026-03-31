'use client';

import { cn } from '@/src/lib/utils';

interface Column<T> {
  key: keyof T | string;
  header: string;
  render?: (item: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  onRowClick?: (item: T) => void;
}

export function DataTable<T extends { id: string | number }>({ columns, data, onRowClick }: DataTableProps<T>) {
  const getValue = (item: T, key: string) => {
    const keys = key.split('.');
    let value: unknown = item;
    for (const k of keys) {
      value = (value as Record<string, unknown>)?.[k];
    }
    return value as string | number | null;
  };

  return (
    <div className="border-border bg-card overflow-hidden rounded-xl border shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-border bg-secondary/50 border-b">
              {columns.map(column => (
                <th key={String(column.key)} className={cn('text-muted-foreground px-6 py-4 text-left text-xs font-semibold tracking-wider uppercase', column.className)}>
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-border divide-y">
            {data.map(item => (
              <tr key={item.id} onClick={() => onRowClick?.(item)} className={cn('hover:bg-secondary/30 transition-colors', onRowClick && 'cursor-pointer')}>
                {columns.map(column => (
                  <td key={`${item.id}-${String(column.key)}`} className={cn('text-card-foreground px-6 py-4 text-sm', column.className)}>
                    {column.render ? column.render(item) : getValue(item, String(column.key))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.length === 0 && <div className="text-muted-foreground flex h-32 items-center justify-center text-sm">Nenhum registro encontrado</div>}
    </div>
  );
}
