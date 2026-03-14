'use client';

import Link from 'next/link';
import { useState } from 'react';
import { usePathname } from 'next/navigation';

const navLinks = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/products', label: 'Productos' },
  { href: '/customers', label: 'Clientes' },
  { href: '/inventory', label: 'Inventario' },
  { href: '/sales', label: 'Ventas / POS' },
];

function linkClass(pathname: string, href: string) {
  const isActive = pathname === href || pathname.startsWith(href + '/');
  return `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
    isActive
      ? 'bg-foreground text-background shadow-md'
      : 'text-muted hover:bg-neutral-100 dark:hover:bg-neutral-900 hover:text-foreground'
  }`;
}

/**
 * Sidebar navigation content (nav links + sign out button).
 * Extracted as a named component to satisfy react-hooks/static-components.
 */
function SidebarContent({
  onLinkClick,
  pathname,
}: {
  onLinkClick: () => void;
  pathname: string;
}) {
  return (
    <>
      <div className="h-16 flex items-center px-6 border-b border-card-border shrink-0">
        <Link href="/dashboard" className="font-bold text-lg tracking-tight text-foreground hover:text-muted transition-colors">
          Raquel Admin
        </Link>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-1">
        {navLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={linkClass(pathname, link.href)}
            onClick={onLinkClick}
          >
            {link.label}
          </Link>
        ))}
      </nav>

      <div className="p-4 border-t border-card-border shrink-0">
        <form action="/auth/signout" method="post">
          <button className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors">
            Cerrar Sesión
          </button>
        </form>
      </div>
    </>
  );
}

/**
 * Client Component for the admin sidebar.
 * Handles mobile toggle state and highlights the active route.
 */
export default function AdminSidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  const close = () => setIsOpen(false);

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="w-64 bg-card border-r border-card-border hidden md:flex flex-col shrink-0">
        <SidebarContent onLinkClick={close} pathname={pathname} />
      </aside>

      {/* Mobile Top Bar */}
      <header className="md:hidden fixed top-0 left-0 right-0 z-30 h-16 bg-card border-b border-card-border flex items-center justify-between px-4">
        <Link href="/dashboard" className="font-bold text-lg tracking-tight text-foreground hover:text-muted transition-colors">
          Raquel Admin
        </Link>
        <button
          onClick={() => setIsOpen((prev) => !prev)}
          className="p-2 rounded-md text-muted hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors"
          aria-label="Abrir menú"
        >
          {isOpen ? (
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
      </header>

      {/* Mobile Drawer Overlay */}
      {isOpen && (
        <div
          className="md:hidden fixed inset-0 z-20 bg-black/50"
          onClick={close}
        />
      )}

      {/* Mobile Drawer Panel */}
      <aside
        className={`md:hidden fixed top-0 left-0 z-40 h-full w-64 bg-card border-r border-card-border flex flex-col transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <SidebarContent onLinkClick={close} pathname={pathname} />
      </aside>
    </>
  );
}
