"use client"

import { Sidebar } from "@/components/sidebar"
import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Settings, Bell, Shield, Database } from "lucide-react"
import { cn } from "@/lib/utils"
import { useState } from "react"

const settingsSections = [
  {
    id: "geral",
    title: "Geral",
    icon: Settings,
    description: "Configurações gerais do sistema",
  },
  {
    id: "notificacoes",
    title: "Notificações",
    icon: Bell,
    description: "Gerencie alertas e notificações",
  },
  {
    id: "seguranca",
    title: "Segurança",
    icon: Shield,
    description: "Configurações de acesso e permissões",
  },
  {
    id: "dados",
    title: "Dados",
    icon: Database,
    description: "Backup e exportação de dados",
  },
]

export default function ConfiguracoesPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [activeSection, setActiveSection] = useState("geral")

  return (
    <div className="min-h-screen bg-background">
      <Sidebar onCollapsedChange={setSidebarCollapsed} />
      <div className={cn(
        "transition-all duration-300",
        "lg:pl-64",
        sidebarCollapsed && "lg:pl-16"
      )}>
        <Header 
          title="Configurações" 
          description="Personalize o sistema" 
        />
        <main className="p-4 sm:p-6">
          <div className="grid gap-6 lg:grid-cols-4">
            {/* Sidebar */}
            <div className="flex lg:flex-col gap-2 overflow-x-auto pb-2 lg:pb-0">
              {settingsSections.map((section) => (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-4 py-3 text-left transition-colors whitespace-nowrap lg:w-full",
                    activeSection === section.id
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}
                >
                  <section.icon className="h-5 w-5 shrink-0" />
                  <div className="hidden lg:block">
                    <p className="font-medium">{section.title}</p>
                    <p className="text-xs opacity-70">{section.description}</p>
                  </div>
                  <span className="lg:hidden">{section.title}</span>
                </button>
              ))}
            </div>

            {/* Content */}
            <div className="lg:col-span-3 space-y-6">
              {/* General Settings */}
              <div className="rounded-xl border border-border bg-card p-4 sm:p-6">
                <h3 className="text-lg font-semibold text-card-foreground mb-6">
                  Informações do Coral
                </h3>
                <div className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="nome">Nome do Coral</Label>
                      <Input
                        id="nome"
                        placeholder="Ex: Coral Municipal"
                        defaultValue="Coral Municipal de São Paulo"
                        className="bg-secondary border-border"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">E-mail de Contato</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="contato@coral.com"
                        defaultValue="contato@coralmunicipal.com.br"
                        className="bg-secondary border-border"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="endereco">Endereço</Label>
                    <Input
                      id="endereco"
                      placeholder="Endereço completo"
                      defaultValue="Rua das Artes, 123 - Centro - São Paulo/SP"
                      className="bg-secondary border-border"
                    />
                  </div>
                </div>
              </div>

              {/* Notifications */}
              <div className="rounded-xl border border-border bg-card p-4 sm:p-6">
                <h3 className="text-lg font-semibold text-card-foreground mb-6">
                  Preferências de Notificação
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-medium text-card-foreground">Notificações por e-mail</p>
                      <p className="text-xs sm:text-sm text-muted-foreground">Receba atualizações importantes por e-mail</p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-medium text-card-foreground">Lembretes de eventos</p>
                      <p className="text-xs sm:text-sm text-muted-foreground">Notificações 24h antes de cada evento</p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-medium text-card-foreground">Novos materiais</p>
                      <p className="text-xs sm:text-sm text-muted-foreground">Avise quando novos materiais forem adicionados</p>
                    </div>
                    <Switch />
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row justify-end gap-3">
                <Button variant="secondary" className="w-full sm:w-auto">Cancelar</Button>
                <Button className="w-full sm:w-auto">Salvar Alterações</Button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
