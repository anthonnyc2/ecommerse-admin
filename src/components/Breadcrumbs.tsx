"use client";

import Link from "next/link";
import { ChevronRightIcon, HomeIcon } from "@heroicons/react/20/solid";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface Props {
  items: BreadcrumbItem[];
}

export default function Breadcrumbs({ items }: Props) {
  return (
    <nav className="flex mb-6 overflow-x-auto pb-2 sm:pb-0" aria-label="Breadcrumb">
      <ol role="list" className="flex items-center space-x-2 whitespace-nowrap">
        <li>
          <div>
            <Link href="/" className="text-muted hover:text-foreground transition-colors">
              <HomeIcon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
              <span className="sr-only">Inicio</span>
            </Link>
          </div>
        </li>
        {items.map((item) => (
          <li key={item.label}>
            <div className="flex items-center">
              <ChevronRightIcon
                className="h-5 w-5 flex-shrink-0 text-card-border"
                aria-hidden="true"
              />
              {item.href ? (
                <Link
                  href={item.href}
                  className="ml-2 text-xs font-bold uppercase tracking-widest text-muted hover:text-foreground transition-colors"
                >
                  {item.label}
                </Link>
              ) : (
                <span className="ml-2 text-xs font-black uppercase tracking-widest text-foreground">
                  {item.label}
                </span>
              )}
            </div>
          </li>
        ))}
      </ol>
    </nav>
  );
}
