import EventosMusicasPage from './components/eventos-musicas-page';

interface EventosMusicasRoutePageProps {
  params: Promise<{
    id: string;
  }>;
}

export default function EventosMusicasRoutePage({ params }: EventosMusicasRoutePageProps) {
  return <EventosMusicasPage params={params} />;
}
