'use client';

import { useState } from 'react';

import { cn } from '@/lib/utils';
import { Header } from '@/shared/layout/header';
import { Sidebar } from '@/shared/layout/sidebar';

interface AppShellProps {
  title: string;
  description?: string;
  children: React.ReactNode;
  mainClassName?: string;
}

export function AppShell({ title, children, mainClassName }: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="bg-background min-h-screen">
      <Sidebar onCollapsedChange={setSidebarCollapsed} />
      <div className={cn('transition-all duration-300', 'lg:pl-64', sidebarCollapsed && 'lg:pl-16')}>
        <Header title={title} />
        <main className={cn('space-y-6 p-4 sm:p-6', mainClassName)}>{children}</main>
      </div>
    </div>
  );
}
