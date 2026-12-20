import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ClipboardPen, MessageSquareText, SearchCheck } from "lucide-react";

import { SiteShell } from "@/components/site-shell";
import { StatusBadge } from "@/components/visit-status";
import { PURPOSES, SCHOOL_NAME } from "@/lib/visits";

const title = `Buku Tamu Digital ${SCHOOL_NAME}`;
const description = `Ajukan kunjungan ke ${SCHOOL_NAME}, simpan kode pengajuan, lalu pantau status dan jawaban dari sekolah secara daring.`;

export const Route = createFileRoute("/")({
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
  component: Index,
});

const STEPS = [
  {
    icon: ClipboardPen,
    title: "Isi form pengajuan",
    text: "Tulis nama, keperluan, siapa yang ingin ditemui, dan rencana tanggal kunjungan.",
  },
  {
    icon: SearchCheck,
    title: "Simpan kode Anda",
    text: "Anda langsung mendapat kode pengajuan. Pakai kode itu bersama nomor HP untuk mengecek status.",
  },
  {
    icon: MessageSquareText,
    title: "Terima jawaban sekolah",
    text: "Petugas memproses pengajuan, lalu memberi jawaban beserta tanggal hadir yang disetujui.",
  },
];

function Index() {
  return (
    <SiteShell>
      <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
        <div className="relative overflow-hidden rounded-3xl bg-ink text-ink-foreground shadow-paper">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-40 -right-24 size-[28rem] rounded-full bg-gold/25 blur-3xl"
          />
          <div className="relative grid gap-10 p-6 sm:p-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center lg:p-14">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-ink-foreground/20 px-3 py-1 text-xs font-semibold tracking-wide uppercase">
                <span className="size-1.5 rounded-full bg-gold" />
                {SCHOOL_NAME}
              </p>
              <h1 className="mt-5 text-4xl leading-[1.08] font-semibold text-balance sm:text-5xl lg:text-6xl">
                Berkunjung ke sekolah, <span className="text-gold">tanpa menebak-nebak.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base text-ink-foreground/80 sm:text-lg">
                Ajukan kunjungan dari rumah, pantau prosesnya, dan datang setelah sekolah
                mengonfirmasi tanggalnya.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/ajukan"
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-gold px-6 text-base font-bold text-gold-foreground transition-transform hover:-translate-y-0.5"
                >
                  Ajukan kunjungan
                  <ArrowRight className="size-5" />
                </Link>
                <Link
                  to="/cek"
                  className="inline-flex h-12 items-center rounded-full border border-ink-foreground/30 px-6 text-base font-semibold transition-colors hover:bg-ink-foreground/10"
                >
                  Cek status pengajuan
                </Link>
              </div>
            </div>

            <div aria-hidden="true" className="relative mx-auto w-full max-w-sm lg:rotate-2">
              <div className="paper-lines rounded-2xl bg-card p-6 text-card-foreground shadow-paper">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Contoh kartu status
                  </p>
                  <StatusBadge status="Disetujui" />
                </div>
                <p className="mt-4 font-display text-3xl font-semibold tracking-widest">BT-7K2MQX</p>
                <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm leading-8">
                  <dt className="text-muted-foreground">Keperluan</dt>
                  <dd className="font-medium">Wali murid</dd>
                  <dt className="text-muted-foreground">Bertemu</dt>
                  <dd className="font-medium">Wali kelas</dd>
                  <dt className="text-muted-foreground">Jawaban</dt>
                  <dd className="font-medium">Silakan hadir dan lapor ke ruang tamu.</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <h2 className="text-2xl font-semibold sm:text-3xl">Cara kerjanya</h2>
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="rounded-2xl border border-border bg-card p-6 shadow-paper">
              <div className="flex items-center justify-between">
                <span className="grid size-12 place-items-center rounded-xl bg-accent text-accent-foreground">
                  <step.icon className="size-6" />
                </span>
                <span className="font-display text-4xl font-semibold text-border">0{index + 1}</span>
              </div>
              <h3 className="mt-5 text-xl font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24">
        <div className="grid gap-8 rounded-3xl border border-border bg-card p-6 shadow-paper sm:p-10 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="text-2xl font-semibold sm:text-3xl">Untuk keperluan apa saja?</h2>
            <p className="mt-3 text-muted-foreground">
              Semua tamu di luar warga sekolah dipersilakan mengisi buku tamu sebelum datang.
            </p>
            <Link
              to="/ajukan"
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Mulai isi form
              <ArrowRight className="size-4" />
            </Link>
          </div>
          <ul className="flex flex-wrap gap-2">
            {PURPOSES.map((purpose) => (
              <li
                key={purpose}
                className="rounded-full border border-border bg-background px-4 py-2 text-sm font-medium"
              >
                {purpose}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </SiteShell>
  );
}
