import { createFileRoute, redirect } from "@tanstack/react-router";
import { LockKeyhole } from "lucide-react";
import { z } from "zod";

import { SiteShell } from "@/components/site-shell";
import { SignInButtons } from "@/integrations/auth/auth-controls";
import { SCHOOL_NAME } from "@/lib/visits";

const title = `Masuk Petugas · Buku Tamu ${SCHOOL_NAME}`;
const description = `Halaman masuk khusus petugas ${SCHOOL_NAME} untuk memproses pengajuan kunjungan.`;

export const Route = createFileRoute("/petugas")({
  validateSearch: z.object({
    error: z.string().optional(),
    error_description: z.string().optional(),
  }),
  beforeLoad: ({ context }) => {
    if (context.session) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PetugasPage,
});

function PetugasPage() {
  const search = Route.useSearch();
  const failed = search.error !== undefined;
  const denied = search.error === "access_denied";

  return (
    <SiteShell>
      <div className="mx-auto max-w-md px-4 py-14 sm:px-6 sm:py-20">
        <div className="rounded-3xl border border-border bg-card p-6 text-center shadow-paper sm:p-10">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-accent text-accent-foreground">
            <LockKeyhole className="size-6" />
          </span>
          <h1 className="mt-5 text-3xl font-semibold">Masuk petugas</h1>
          <p className="mt-2 text-muted-foreground">
            Khusus petugas sekolah yang memproses pengajuan kunjungan.
          </p>

          {failed && (
            <div role="alert" className="mt-6 rounded-xl bg-status-rejected-bg px-4 py-3 text-left text-sm text-status-rejected">
              <p className="font-semibold">
                {denied ? "Akun ini belum diizinkan masuk." : "Proses masuk belum berhasil."}
              </p>
              {search.error_description && <p className="mt-1">{search.error_description}</p>}
              <p className="mt-1">Silakan coba lagi.</p>
            </div>
          )}

          <SignInButtons
            locale="id"
            callbackURL="/admin"
            errorCallbackURL="/petugas"
            showSignUp={false}
            className="mt-6 flex flex-col items-stretch gap-2"
          />

          <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
            Belum punya akun? Akun petugas hanya dibuat lewat undangan dari admin sekolah.
          </p>
        </div>
      </div>
    </SiteShell>
  );
}
