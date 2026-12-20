import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { BrandMark } from "@/components/brand-mark";
import { lovable } from "@/integrations/lovable-client";
import { SCHOOL_NAME } from "@/lib/visits";

const navLink =
  "rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground";

export function SiteHeader() {
  const { data: session } = lovable.auth.useSession();
  return (
    <header className="border-b border-border/70 bg-background/85 backdrop-blur-sm">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:px-6">
        <Link to="/" className="flex min-w-0 items-center gap-3">
          <BrandMark />
          <span className="min-w-0">
            <span className="block truncate font-display text-lg leading-tight font-semibold">
              Buku Tamu Digital
            </span>
            <span className="block truncate text-xs tracking-wide text-muted-foreground uppercase">
              {SCHOOL_NAME}
            </span>
          </span>
        </Link>
        <nav className="flex items-center gap-1" aria-label="Menu utama">
          <Link to="/ajukan" className={`${navLink} hidden sm:inline-flex`}>
            Ajukan kunjungan
          </Link>
          <Link to="/cek" className={`${navLink} hidden sm:inline-flex`}>
            Cek status
          </Link>
          {session ? (
            <Link
              to="/admin"
              className="ml-1 inline-flex h-10 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Dasbor petugas
            </Link>
          ) : (
            <Link
              to="/petugas"
              className="ml-1 inline-flex h-10 items-center rounded-full border border-input bg-card px-4 text-sm font-semibold transition-colors hover:bg-accent"
            >
              Masuk petugas
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border/70">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground sm:px-6">
        <p>Buku Tamu Digital · {SCHOOL_NAME}</p>
        <div className="flex gap-4">
          <Link to="/ajukan" className="hover:text-foreground">
            Ajukan kunjungan
          </Link>
          <Link to="/cek" className="hover:text-foreground">
            Cek status
          </Link>
        </div>
      </div>
    </footer>
  );
}

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
