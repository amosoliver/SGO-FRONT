'use client';

import { Building2, Calendar, Music, Users } from 'lucide-react';
import { useState } from 'react';

import { EventCard } from '@/src/components/event-card';
import { Header } from '@/src/components/header';
import { NaipesOverview } from '@/src/components/naipes-overview';
import { QuickActions } from '@/src/components/quick-actions';
import { Sidebar } from '@/src/components/sidebar';
import { StatsCard } from '@/src/components/stats-card';
import { Spinner } from '@/src/components/ui/spinner';
import { useApiResource } from '@/src/hooks/use-api-resource';
import { mapCoralItem, mapEventoItem, mapMusicaItem, mapNaipeItem, mapPessoaItem } from '@/src/lib/resource-mappers';
import { cn } from '@/src/lib/utils';

const pessoaEndpoints = ['g_pessoa_naipes'];
const eventoEndpoints = ['m_eventos'];
const musicaEndpoints = ['m_musicas'];
const coralEndpoints = ['c_corais'];
const naipeEndpoints = ['g_naipes'];

export default function DashboardPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { data: pessoas } = useApiResource({
    endpoints: pessoaEndpoints,
    mapItem: mapPessoaItem,
  });
  const { data: eventos, isLoading: loadingEventos } = useApiResource({
    endpoints: eventoEndpoints,
    mapItem: mapEventoItem,
  });
  const { data: musicas } = useApiResource({
    endpoints: musicaEndpoints,
    mapItem: mapMusicaItem,
  });
  const { data: corais } = useApiResource({
    endpoints: coralEndpoints,
    mapItem: mapCoralItem,
  });
  const {
    data: naipes,
    isLoading: loadingNaipes,
    error: naipesError,
  } = useApiResource({
    endpoints: naipeEndpoints,
    mapItem: mapNaipeItem,
  });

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
