'use client';

import { Building2, Calendar, Music, Users } from 'lucide-react';
import { useState } from 'react';

import { EventCard } from '@/app/eventos/components/event-card';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import { Header } from '@/shared/layout/header';
import { Sidebar } from '@/shared/layout/sidebar';

import { useDashboardMetrics } from '../hooks/use-dashboard-metrics';
import { NaipesOverview } from './naipes-overview';
import { QuickActions } from './quick-actions';
import { StatsCard } from './stats-card';

export default function DashboardPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { corais, eventos, isLoadingEventos: loadingEventos, isLoadingNaipes: loadingNaipes, musicas, naipes, naipesError, pessoas } = useDashboardMetrics();

  return (
    <div className="bg-background min-h-screen">
      <Sidebar onCollapsedChange={setSidebarCollapsed} />
      <div className={cn('transition-all duration-300', 'lg:pl-64', sidebarCollapsed && 'lg:pl-16')}>
        <Header title="Dashboard" />
        <main className="space-y-6 p-4 sm:space-y-8 sm:p-6">
          <section>
            <QuickActions />
          </section>

          <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatsCard title="Total de Membros" value={pessoas.length} icon={Users} />
            <StatsCard title="Músicas no Repertório" value={musicas.length} icon={Music} />
            <StatsCard title="Eventos" value={eventos.length} icon={Calendar} />
            <StatsCard title="Corais Vinculados" value={corais.length} icon={Building2} />
          </section>

          <section className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              <h2 className="text-foreground text-lg font-semibold">Próximos Eventos</h2>
              {loadingEventos ? (
                <div className="border-border bg-card text-muted-foreground flex h-40 items-center justify-center rounded-xl border text-sm">
                  <Spinner className="mr-2 h-4 w-4" />
                  Carregando eventos...
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {eventos.slice(0, 4).map(evento => (
                    <EventCard key={evento.id} {...evento} />
                  ))}
                </div>
              )}
            </div>
            <div>
              <NaipesOverview naipes={naipes} isLoading={loadingNaipes} error={naipesError} />
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
