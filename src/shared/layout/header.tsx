'use client';

import { ThemeToggle } from '@/shared/components/theme/theme-toggle';

interface HeaderProps {
  title: string;
  description?: string;
}

export function Header({ title }: HeaderProps) {
  return (
    <header className="border-border bg-card sticky top-0 z-30 flex h-16 items-center justify-between border-b px-4 shadow-sm sm:px-6">
      <div className="pl-12 lg:pl-0">
        <h1 className="text-foreground text-lg font-semibold sm:text-xl">{title}</h1>
      </div>
      <div className="flex items-center">
        <ThemeToggle />
      </div>
    </header>
  );
}
