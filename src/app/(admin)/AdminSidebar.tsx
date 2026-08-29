"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import {
  Squares2X2Icon,
  ShoppingBagIcon,
  UsersIcon,
  InboxStackIcon,
  CreditCardIcon,
  BanknotesIcon,
  ArrowRightOnRectangleIcon,
  Bars3Icon,
  XMarkIcon,
  TagIcon,
  ArchiveBoxIcon,
  PrinterIcon,
  CurrencyDollarIcon,
  LifebuoyIcon,
  ChatBubbleLeftRightIcon,
  QuestionMarkCircleIcon,
} from "@heroicons/react/24/outline";
import { Button } from "@/components/ui/Button";
const navLinks = [
  { href: "/dashboard", label: "Dashboard", icon: Squares2X2Icon },
  { href: "/sales", label: "Ventas", icon: CreditCardIcon },
  { href: "/finances", label: "Finanzas", icon: CurrencyDollarIcon },
  { href: "/bot", label: "Bot WhatsApp", icon: ChatBubbleLeftRightIcon },
  { href: "/products", label: "Productos", icon: ShoppingBagIcon },
  { href: "/customers", label: "Clientes", icon: UsersIcon },
  { href: "/inventory", label: "Inventario", icon: InboxStackIcon },
  { href: "/expenses", label: "Gastos", icon: BanknotesIcon },
  { href: "/collections", label: "Colecciones", icon: ArchiveBoxIcon },
  { href: "/attributes", label: "Atributos", icon: TagIcon },
  { href: "/catalog/print", label: "Catálogo PDF", icon: PrinterIcon },
  { href: "/help", label: "Ayuda", icon: QuestionMarkCircleIcon },
  { href: "?support=true", label: "Soporte", icon: LifebuoyIcon },
];

function linkClass(pathname: string, href: string) {
  // Soporte is a special action link (opens modal via query param), never shows as "active"
  if (href.startsWith("?")) {
    return `flex items-center gap-3 px-4 py-3 rounded-xl text-[11px] font-black uppercase tracking-[0.15em] transition-all duration-300 text-muted hover:bg-neutral-100 dark:hover:bg-neutral-900 hover:text-foreground hover:translate-x-1`;
  }

  const isActive = pathname === href || pathname.startsWith(href + "/");
  return `flex items-center gap-3 px-4 py-3 rounded-xl text-[11px] font-black uppercase tracking-[0.15em] transition-all duration-300 ${
    isActive
      ? "bg-foreground text-background shadow-lg shadow-foreground/10 ring-1 ring-foreground/20"
      : "text-muted hover:bg-neutral-100 dark:hover:bg-neutral-900 hover:text-foreground hover:translate-x-1"
  }`;
}

function SidebarContent({ onLinkClick, pathname }: { onLinkClick: () => void; pathname: string }) {
  return (
    <>
      <div className="h-20 flex items-center px-6 border-b border-card-border/50 shrink-0">
        <Link
          href="/dashboard"
          className="font-black text-xl tracking-tighter text-foreground group flex items-center gap-2"
          onClick={onLinkClick}
        >
          <div className="w-8 h-8 bg-foreground rounded-lg flex items-center justify-center text-background transform group-hover:rotate-6 transition-transform">
            RB
          </div>
          <span className="uppercase tracking-widest text-[13px]">Raquel Admin</span>
        </Link>
      </div>

      <nav className="flex-1 px-4 py-8 space-y-2 overflow-y-auto custom-scrollbar">
        {navLinks.map((link) => {
          const Icon = link.icon;
          const isActive = pathname === link.href || pathname.startsWith(link.href + "/");

          return (
            <Link
              key={link.href}
              href={link.href}
              className={linkClass(pathname, link.href)}
              onClick={onLinkClick}
            >
              <Icon className={`h-5 w-5 ${isActive ? "stroke-[2.5]" : "stroke-[1.5]"}`} />
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-card-border/50 shrink-0 bg-neutral-50/30 dark:bg-neutral-900/10">
        <form action="/auth/signout" method="post">
          <Button
            variant="ghost-danger"
            className="w-full justify-start text-[11px]"
            leftIcon={<ArrowRightOnRectangleIcon className="h-5 w-5 stroke-[2.5]" />}
          >
            Cerrar Sesión
          </Button>
        </form>
      </div>
    </>
  );
}

export default function AdminSidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  const close = () => setIsOpen(false);

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="w-64 bg-card border-r border-card-border hidden md:flex flex-col shrink-0 animate-in fade-in slide-in-from-left duration-500 h-screen sticky top-0 print:hidden">
        <SidebarContent onLinkClick={close} pathname={pathname} />
      </aside>

      {/* Mobile Top Bar */}
      <header className="md:hidden fixed top-0 left-0 right-0 z-30 h-16 bg-card border-b border-card-border/50 flex items-center justify-between px-6 shadow-sm print:hidden">
        <Link href="/dashboard" className="font-black text-lg tracking-tighter text-foreground">
          RAQUEL BOUTIQUE
        </Link>
        <Button
          variant="outline"
          size="icon"
          onClick={() => setIsOpen((prev) => !prev)}
          className="rounded-xl border border-card-border"
          aria-label="Abrir menú"
        >
          {isOpen ? <XMarkIcon className="w-6 h-6" /> : <Bars3Icon className="w-6 h-6" />}
        </Button>
      </header>

      {/* Mobile Drawer Overlay */}
      {isOpen && (
        <div
          className="md:hidden fixed inset-0 z-20 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300"
          onClick={close}
        />
      )}

      {/* Mobile Drawer Panel */}
      <aside
        className={`md:hidden fixed top-0 left-0 z-40 h-full w-72 bg-card border-r border-card-border flex flex-col transform transition-transform duration-500 ease-in-out ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } shadow-2xl print:hidden`}
      >
        <SidebarContent onLinkClick={close} pathname={pathname} />
      </aside>
    </>
  );
}
