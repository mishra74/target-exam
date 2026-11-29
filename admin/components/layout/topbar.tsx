'use client';

import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { AdminBrand } from './admin-brand';

export function Topbar() {
  const { user, logout } = useAuth();

  return (
    <header className="flex h-16 items-center justify-between border-b border-border bg-background px-5">
      <div className="lg:hidden"><AdminBrand /></div>
      <div className="flex items-center gap-3">
        <span className="hidden text-sm text-muted-foreground sm:inline">{user?.email}</span>
        <Button variant="outline" size="sm" onClick={() => logout()}>
          <LogOut className="h-3.5 w-3.5" /> Logout
        </Button>
      </div>
    </header>
  );
}
