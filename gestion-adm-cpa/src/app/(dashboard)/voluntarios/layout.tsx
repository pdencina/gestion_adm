'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Users, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth-store';

const tabs = [
  { name: 'Listado', href: '/voluntarios', icon: Users },
  { name: 'Equipos y Puntos', href: '/voluntarios/configuracion', icon: Settings },
];

export default function VoluntariosLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { hasRole } = useAuthStore();
  const canManage = hasRole(['admin', 'pastor', 'lider']);

  const visibleTabs = canManage ? tabs : tabs.slice(0, 1);

  return (
    <div>
      {/* Tabs */}
      <div className="border-b border-dark-700 px-6">
        <nav className="flex gap-1">
          {visibleTabs.map((tab) => {
            const isActive =
              tab.href === '/voluntarios'
                ? pathname === '/voluntarios'
                : pathname.startsWith(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  'flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors',
                  isActive
                    ? 'border-primary-500 text-primary-400'
                    : 'border-transparent text-dark-400 hover:border-dark-600 hover:text-dark-200'
                )}
              >
                <tab.icon className="h-4 w-4" />
                {tab.name}
              </Link>
            );
          })}
        </nav>
      </div>
      {children}
    </div>
  );
}
