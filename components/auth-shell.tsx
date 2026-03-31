"use client"

import { Spinner } from "@/components/ui/spinner"
import { useAuth } from "@/components/auth-provider"

export function AuthShell({ children }: { children: React.ReactNode }) {
  const { isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        <Spinner className="mr-2 h-4 w-4" />
        Validando sessao...
      </div>
    )
  }

  return <>{children}</>
}
