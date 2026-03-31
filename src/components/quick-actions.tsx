'use client';

import { Users } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/src/components/ui/button';

const actions = [
  {
    label: 'Nova Pessoa',
    icon: Users,
    variant: 'default' as const,
    href: '/pessoas',
  },
];

export function QuickActions() {
  return (
    <div className="flex flex-wrap gap-3">
      {actions.map(action => (
        <Button key={action.label} variant={action.variant} className="gap-2" asChild>
          <Link href={action.href}>
            <action.icon className="h-4 w-4" />
            {action.label}
          </Link>
        </Button>
      ))}
    </div>
  );
}
