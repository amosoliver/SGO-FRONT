"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { useAuth } from "@/components/auth-provider"
import {
  LayoutDashboard,
  Users,
  Music,
  Calendar,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Mic2,
  Shield,
  KeyRound,
  LockKeyhole,
  Menu,
  X,
  Building2,
  Church,
  Guitar,
  Disc3,
  Link2,
} from "lucide-react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"

const menuItems = [
  {
    title: "Dashboard",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    title: "Pessoas",
    href: "/pessoas",
    icon: Users,
  },
  {
    title: "Naipes",
    href: "/naipes",
    icon: Mic2,
  },
  {
    title: "Instrumentos",
    href: "/instrumentos",
    icon: Disc3,
  },
  {
    title: "Instr. x Naipes",
    href: "/instrumentos-naipes",
    icon: Link2,
  },
  {
    title: "Músicas",
    href: "/musicas",
    icon: Music,
  },
  {
    title: "Eventos",
    href: "/eventos",
    icon: Calendar,
  },
  {
    title: "Corais",
    href: "/corais",
    icon: Building2,
  },
  {
    title: "Orquestras",
    href: "/orquestras",
    icon: Guitar,
  },
  {
    title: "Igrejas",
    href: "/igrejas",
    icon: Church,
  },
  {
    title: "Usuários",
    href: "/usuarios",
    icon: Shield,
  },
  {
    title: "Perfis",
    href: "/perfis",
    icon: KeyRound,
  },
  {
    title: "Permissões",
    href: "/permissoes",
    icon: LockKeyhole,
  },
  {
    title: "Configurações",
    href: "/configuracoes",
    icon: Settings,
  },
]

interface SidebarProps {
  onCollapsedChange?: (collapsed: boolean) => void
}

export function Sidebar({ onCollapsedChange }: SidebarProps) {
  const pathname = usePathname()
  const { logout, user } = useAuth()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const userName = user?.nome?.trim() || "Usuário"
  const userIdentifier = user?.email?.trim() || "Sessão ativa"
  const userInitials = userName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  useEffect(() => {
    onCollapsedChange?.(collapsed)
  }, [collapsed, onCollapsedChange])

  // Close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  // Close mobile menu on resize
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setMobileOpen(false)
      }
    }
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  return (
    <>
      {/* Mobile menu button */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed left-4 top-4 z-50 lg:hidden"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? (
          <X className="h-5 w-5" />
        ) : (
          <Menu className="h-5 w-5" />
        )}
      </Button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-0 z-40 h-screen border-r border-border bg-sidebar transition-all duration-300",
          // Desktop
          "hidden lg:block",
          collapsed ? "lg:w-16" : "lg:w-64",
          // Mobile
          mobileOpen && "block w-64"
        )}
      >
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
            {!collapsed && (
              <Link href="/" className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary shadow-lg shadow-primary/25">
                  <Music className="h-5 w-5 text-primary-foreground" />
                </div>
                <span className="text-xl font-bold text-foreground">SGC</span>
              </Link>
            )}
            {collapsed && (
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary shadow-lg shadow-primary/25 mx-auto">
                <Music className="h-5 w-5 text-primary-foreground" />
              </div>
            )}
            <button
              onClick={() => setCollapsed(!collapsed)}
              className={cn(
                "rounded-md p-1.5 text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors hidden lg:flex",
                collapsed && "absolute -right-3 top-6 bg-sidebar border border-sidebar-border rounded-full"
              )}
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
            {menuItems.map((item) => {
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                    isActive
                      ? "bg-primary/15 text-primary shadow-sm"
                      : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  )}
                >
                  <item.icon className={cn("h-5 w-5 shrink-0", isActive && "text-primary")} />
                  {!collapsed && <span>{item.title}</span>}
                </Link>
              )
            })}
          </nav>

          {/* User section */}
          <div className="border-t border-sidebar-border p-3">
            <div
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5",
                collapsed && "justify-center"
              )}
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary text-sm font-semibold">
                {userInitials || "SG"}
              </div>
              {!collapsed && (
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{userName}</p>
                  <p className="text-xs text-muted-foreground truncate">{userIdentifier}</p>
                </div>
              )}
            </div>
            <button
              onClick={logout}
              className={cn(
                "mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-sidebar-accent hover:text-destructive transition-colors",
                collapsed && "justify-center"
              )}
            >
              <LogOut className="h-5 w-5 shrink-0" />
              {!collapsed && <span>Sair</span>}
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
