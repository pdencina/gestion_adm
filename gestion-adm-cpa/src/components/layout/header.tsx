'use client';

import { Bell, Search } from 'lucide-react';
import { useUIStore } from '@/store/ui-store';
import { cn } from '@/lib/utils';

interface HeaderProps {
  title: string;
  subtitle?: string;
}

export function Header({ title, subtitle }: HeaderProps) {
  const { sidebarOpen } = useUIStore();

  return (
    <header
      className={cn(
        'sticky top-0 z-30 flex h-16 items-center justify-between border-b border-dark-700 bg-dark-950/80 px-6 backdrop-blur-sm transition-all',
        sidebarOpen ? 'ml-64' : 'ml-[72px]'
      )}
    >
      <div>
        <h1 className="text-xl font-bold text-dark-50">{title}</h1>
        {subtitle && (
          <p className="text-sm text-dark-400">{subtitle}</p>
        )}
      </div>

      <div className="flex items-center gap-3">
        <button className="rounded-lg p-2 text-dark-400 hover:bg-dark-800 hover:text-dark-200">
          <Search className="h-5 w-5" />
        </button>
        <button className="relative rounded-lg p-2 text-dark-400 hover:bg-dark-800 hover:text-dark-200">
          <Bell className="h-5 w-5" />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-primary-500" />
        </button>
      </div>
    </header>
  );
}
