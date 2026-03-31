'use client';

import { Building2, Calendar, ChevronLeft, ChevronRight, Church, Disc3, Guitar, KeyRound, LayoutDashboard, Link2, LockKeyhole, LogOut, Menu, Mic2, Music, Shield, Users, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/providers/auth-provider';
import { cn } from '@/lib/utils';

const menuItems = [
  {
    title: 'Dashboard',
    href: '/',
    icon: LayoutDashboard,
  },
  {
    title: 'Pessoas',
    href: '/pessoas',
    icon: Users,
  },
  {
    title: 'Naipes',
    href: '/naipes',
    icon: Mic2,
  },
  {
    title: 'Instrumentos',
    href: '/instrumentos',
    icon: Disc3,
  },
  {
    title: 'Instr. x Naipes',
    href: '/instrumentos-naipes',
    icon: Link2,
  },
  {
    title: 'Músicas',
    href: '/musicas',
    icon: Music,
  },
  {
    title: 'Eventos',
    href: '/eventos',
    icon: Calendar,
  },
  {
    title: 'Corais',
    href: '/corais',
    icon: Building2,
  },
  {
    title: 'Orquestras',
    href: '/orquestras',
    icon: Guitar,
  },
  {
    title: 'Igrejas',
    href: '/igrejas',
    icon: Church,
  },
  {
    title: 'Usuários',
    href: '/usuarios',
    icon: Shield,
  },
  {
    title: 'Perfis',
    href: '/perfis',
    icon: KeyRound,
  },
  {
    title: 'Permissões',
    href: '/permissoes',
    icon: LockKeyhole,
  },
];

interface SidebarProps {
  onCollapsedChange?: (collapsed: boolean) => void;
}

export function Sidebar({ onCollapsedChange }: SidebarProps) {
  const pathname = usePathname();
  const { logout, user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeMobileMenu = () => setMobileOpen(false);

  const userName = user?.nome?.trim() || 'Usuário';
  const userInitials = userName
    .split(' ')
    .filter(Boolean)
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    onCollapsedChange?.(collapsed);
  }, [collapsed, onCollapsedChange]);

  // Close mobile menu on resize
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setMobileOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <>
      {/* Mobile menu button */}
      <Button variant="ghost" size="icon" className="fixed top-4 left-4 z-50 lg:hidden" onClick={() => setMobileOpen(!mobileOpen)}>
        {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {/* Mobile overlay */}
      {mobileOpen && <div className="bg-background/80 fixed inset-0 z-40 backdrop-blur-sm lg:hidden" onClick={() => setMobileOpen(false)} />}

      {/* Sidebar */}
      <aside
        className={cn(
          'border-border bg-sidebar fixed top-0 left-0 z-40 h-screen border-r transition-all duration-300',
          // Desktop
          'hidden lg:block',
          collapsed ? 'lg:w-16' : 'lg:w-64',
          // Mobile
          mobileOpen && 'block w-64'
        )}
      >
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="border-sidebar-border flex h-16 items-center justify-between border-b px-4">
            {!collapsed && (
              <Link href="/" className="flex items-center gap-2" onClick={closeMobileMenu}>
                <div className="bg-primary shadow-primary/25 flex h-9 w-9 items-center justify-center rounded-xl shadow-lg">
                  <Music className="text-primary-foreground h-5 w-5" />
                </div>
                <span className="text-foreground text-xl font-bold">SGC</span>
              </Link>
            )}
            {collapsed && (
              <div className="bg-primary shadow-primary/25 mx-auto flex h-9 w-9 items-center justify-center rounded-xl shadow-lg">
                <Music className="text-primary-foreground h-5 w-5" />
              </div>
            )}
            <button
              onClick={() => setCollapsed(!collapsed)}
              className={cn(
                'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hidden rounded-md p-1.5 transition-colors lg:flex',
                collapsed && 'bg-sidebar border-sidebar-border absolute top-6 -right-3 rounded-full border'
              )}
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 overflow-y-auto p-3">
            {menuItems.map(item => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={closeMobileMenu}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                    isActive ? 'bg-primary/15 text-primary shadow-sm' : 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                  )}
                >
                  <item.icon className={cn('h-5 w-5 shrink-0', isActive && 'text-primary')} />
                  {!collapsed && <span>{item.title}</span>}
                </Link>
              );
            })}
          </nav>

          {/* User section */}
          <div className="border-sidebar-border border-t p-3">
            <div className={cn('flex items-center gap-3 rounded-xl px-3 py-2.5', collapsed && 'justify-center')}>
              <div className="bg-primary/20 text-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold">{userInitials || 'SG'}</div>
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <p className="text-foreground truncate text-sm font-medium">{userName}</p>
                </div>
              )}
            </div>
            <button
              onClick={() => {
                closeMobileMenu();
                logout();
              }}
              className={cn(
                'text-muted-foreground hover:bg-sidebar-accent hover:text-destructive mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                collapsed && 'justify-center'
              )}
            >
              <LogOut className="h-5 w-5 shrink-0" />
              {!collapsed && <span>Sair</span>}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
