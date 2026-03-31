"use client"

import { startTransition, useState } from "react"
import { LogIn } from "lucide-react"

import { ApiErrorState } from "@/components/api-error-state"
import { useAuth } from "@/components/auth-provider"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export default function LoginPage() {
  const { login } = useAuth()
  const [credential, setCredential] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      await login(credential, password)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nao foi possivel entrar no sistema.")
    } finally {
      startTransition(() => {
        setIsSubmitting(false)
      })
    }
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(29,161,123,0.18),_transparent_38%),linear-gradient(135deg,_rgba(244,247,246,1)_0%,_rgba(232,240,237,1)_50%,_rgba(248,250,249,1)_100%)] px-4 py-10 text-foreground">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-5xl items-center">
        <div className="grid w-full overflow-hidden rounded-[2rem] border border-border/60 bg-white/90 shadow-[0_30px_80px_rgba(20,40,32,0.12)] backdrop-blur md:grid-cols-[1.05fr_0.95fr]">
          <section className="hidden bg-[linear-gradient(160deg,_rgba(20,73,58,1)_0%,_rgba(28,106,82,1)_55%,_rgba(40,145,108,1)_100%)] p-10 text-white md:flex md:flex-col md:justify-between">
            <div className="space-y-4">
              <span className="inline-flex w-fit rounded-full border border-white/20 px-3 py-1 text-xs uppercase tracking-[0.24em] text-white/80">
                SGC
              </span>
              <h1 className="max-w-sm text-4xl font-semibold leading-tight">
                Gerencie corais, eventos e materiais em um unico lugar.
              </h1>
              <p className="max-w-md text-sm leading-6 text-white/75">
                Entre com seu usuario para acessar naipes, repertorio, igrejas e toda a operacao do sistema.
              </p>
            </div>

            <div className="grid gap-3 text-sm text-white/80">
              <div className="rounded-2xl border border-white/15 bg-white/8 p-4">
                Controle centralizado de pessoas, corais e orquestras.
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/8 p-4">
                Integrado com autenticacao e permissoes do `sgo_api`.
              </div>
            </div>
          </section>

          <section className="flex items-center p-6 sm:p-10">
            <div className="mx-auto w-full max-w-md space-y-8">
              <div className="space-y-2">
                <p className="text-sm font-medium uppercase tracking-[0.2em] text-primary">Acesso</p>
                <h2 className="text-3xl font-semibold tracking-tight">Entrar no sistema</h2>
                <p className="text-sm text-muted-foreground">
                  Use seu CPF cadastrado no `sgo_api`.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <label htmlFor="credential" className="text-sm font-medium text-foreground">
                    CPF
                  </label>
                  <Input
                    id="credential"
                    value={credential}
                    onChange={(event) => setCredential(event.target.value)}
                    placeholder="000.000.000-00"
                    className="h-12 bg-background"
                    autoComplete="username"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="password" className="text-sm font-medium text-foreground">
                    Senha
                  </label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Digite sua senha"
                    className="h-12 bg-background"
                    autoComplete="current-password"
                    required
                  />
                </div>

                {error ? <ApiErrorState error={error} compact /> : null}

                <Button type="submit" className="h-12 w-full gap-2 text-sm" disabled={isSubmitting}>
                  <LogIn className="h-4 w-4" />
                  {isSubmitting ? "Entrando..." : "Entrar"}
                </Button>
              </form>
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}
