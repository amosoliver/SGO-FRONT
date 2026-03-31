'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';

import { Button } from '@/src/components/ui/button';

function subscribeToHydration(_callback: () => void) {
  return () => {};
}

export function ThemeToggle() {
  const mounted = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false
  );
  const { resolvedTheme, setTheme } = useTheme();

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  return (
    <Button variant="ghost" size="icon" onClick={toggleTheme} className="relative" aria-label="Alternar tema" suppressHydrationWarning>
      {mounted ? resolvedTheme === 'dark' ? <Moon className="text-muted-foreground h-5 w-5" /> : <Sun className="text-muted-foreground h-5 w-5" /> : <Sun className="text-muted-foreground h-5 w-5" />}
    </Button>
  );
}
