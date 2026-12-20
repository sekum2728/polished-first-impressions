import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { z } from "zod";

import { SiteShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge, StatusSteps } from "@/components/visit-status";
import { checkVisit } from "@/lib/visits.functions";
import { SCHOOL_NAME, formatDate, formatDateTime } from "@/lib/visits";

const title = `Cek Status Pengajuan · Buku Tamu ${SCHOOL_NAME}`;
const description = `Lihat status pengajuan kunjungan Anda ke ${SCHOOL_NAME} dengan kode pengajuan dan nomor HP.`;

export const Route = createFileRoute("/cek")({
  validateSearch: z.object({ kode: z.string().optional() }),
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CekPage,
});

function CekPage() {
  const { kode } = Route.useSearch();
  const [code, setCode] = useState(kode ?? "");
  const [phone, setPhone] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);

  const check = useServerFn(checkVisit);
  const mutation = useMutation({
    mutationFn: (input: { code: string; phone: string }) => check({ data: input }),
  });
  const result = mutation.data;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!code.trim() || !phone.trim()) {
      setInputError("Isi kode pengajuan dan nomor HP.");
      return;
    }
    setInputError(null);
    mutation.mutate({ code, phone });
  };

  const message =
    inputError ??
    (mutation.isError
      ? "Status belum bisa dimuat. Coba lagi sebentar lagi."
      : result && !result.found
        ? "Kode atau nomor HP tidak cocok. Periksa lagi ya."
        : null);

  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-3xl font-semibold sm:text-4xl">Cek status pengajuan</h1>
        <p className="mt-2 text-muted-foreground">
          Masukkan kode pengajuan dan nomor HP yang Anda pakai saat mengajukan.
        </p>

        <form
          onSubmit={onSubmit}
          noValidate
          className="mt-8 grid gap-5 rounded-3xl border border-border bg-card p-5 shadow-paper sm:grid-cols-2 sm:p-8"
        >
          <div className="grid gap-2">
            <Label htmlFor="code">Kode pengajuan</Label>
            <Input
              id="code"
              placeholder="BT-XXXXXX"
              autoCapitalize="characters"
              autoComplete="off"
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              className="h-11 font-semibold tracking-widest"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="phone">No. HP</Label>
            <Input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="08xxxxxxxxxx"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="h-11"
            />
          </div>
          {message && (
            <p role="alert" className="rounded-xl bg-status-rejected-bg px-4 py-3 text-sm font-medium text-status-rejected sm:col-span-2">
              {message}
            </p>
          )}
          <Button
            type="submit"
            size="lg"
            disabled={mutation.isPending}
            className="h-12 rounded-full text-base sm:col-span-2"
          >
            {mutation.isPending ? "Mencari…" : "Lihat status"}
          </Button>
        </form>

        {result?.found && (
          <section
            aria-label="Hasil status pengajuan"
            className="paper-lines mt-6 rounded-3xl border border-border bg-card p-5 shadow-paper sm:p-8"
          >
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Kode pengajuan
                </p>
                <h2 className="truncate text-3xl font-semibold tracking-widest">{result.visit.code}</h2>
              </div>
              <StatusBadge status={result.visit.status} className="text-sm" />
            </div>

            <div className="mt-6">
              <StatusSteps status={result.visit.status} />
            </div>

            <dl className="mt-6 grid gap-x-6 gap-y-3 rounded-2xl bg-card text-sm sm:grid-cols-[10rem_minmax(0,1fr)]">
              <dt className="text-muted-foreground">Nama</dt>
              <dd className="font-semibold">{result.visit.name}</dd>
              <dt className="text-muted-foreground">Keperluan</dt>
              <dd>{result.visit.purpose}</dd>
              <dt className="text-muted-foreground">Bertemu dengan</dt>
              <dd>{result.visit.meetWith}</dd>
              <dt className="text-muted-foreground">Rencana tanggal</dt>
              <dd>{formatDate(result.visit.plannedDate)}</dd>
              {result.visit.approvedDate && (
                <>
                  <dt className="text-muted-foreground">Tanggal hadir</dt>
                  <dd className="font-semibold text-status-approved">
                    {formatDate(result.visit.approvedDate)}
                  </dd>
                </>
              )}
              <dt className="text-muted-foreground">Diajukan</dt>
              <dd>{formatDateTime(result.visit.createdAt)} WIB</dd>
            </dl>

            <div className="mt-6 rounded-2xl border border-border bg-background p-5">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Jawaban sekolah
              </p>
              <p className="mt-2 whitespace-pre-line">{result.visit.reply}</p>
            </div>
          </section>
        )}

        <p className="mt-8 text-sm text-muted-foreground">
          Belum mengajukan?{" "}
          <Link to="/ajukan" className="font-semibold text-primary underline-offset-4 hover:underline">
            Isi form pengajuan
          </Link>
        </p>
      </div>
    </SiteShell>
  );
}
