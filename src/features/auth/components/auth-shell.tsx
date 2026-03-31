'use client';

import { Spinner } from '@/components/ui/spinner';
import { useAuth } from '@/features/auth/providers/auth-provider';

export function AuthShell({ children }: { children: React.ReactNode }) {
  const { isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="bg-background text-muted-foreground flex min-h-screen items-center justify-center text-sm">
        <Spinner className="mr-2 h-4 w-4" />
        Validando sessao...
      </div>
    );
  }

  return <>{children}</>;
}
