import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { SiteShell } from "@/components/site-shell";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/visit-status";
import { AccountControls } from "@/integrations/auth/auth-controls";
import { lovable } from "@/integrations/lovable-client";
import { cn } from "@/lib/utils";
import {
  checkOutVisit,
  deleteVisit,
  listVisits,
  updateVisit,
  type AdminVisit,
} from "@/lib/visits.functions";
import {
  SCHOOL_NAME,
  STATUSES,
  formatDate,
  formatDateTime,
  updateVisitSchema,
  type VisitStatus,
} from "@/lib/visits";

const PAGE_SIZE = 50;

export const Route = createFileRoute("/admin")({
  validateSearch: z.object({
    q: z.string().optional(),
    status: z.string().optional(),
  }),
  beforeLoad: ({ context }) => {
    if (!context.session) throw redirect({ to: "/petugas" });
  },
  head: () => ({
    meta: [
      { title: `Dasbor Petugas · Buku Tamu ${SCHOOL_NAME}` },
      { name: "description", content: "Dasbor petugas untuk memproses pengajuan kunjungan tamu." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: `Dasbor Petugas · Buku Tamu ${SCHOOL_NAME}` },
      { property: "og:description", content: "Dasbor petugas untuk memproses pengajuan kunjungan tamu." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: session } = lovable.auth.useSession();
  const queryClient = useQueryClient();

  const status = STATUSES.find((item) => item === search.status);
  const q = search.q ?? "";
  const [text, setText] = useState(q);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [editing, setEditing] = useState<AdminVisit | null>(null);
  const [deleting, setDeleting] = useState<AdminVisit | null>(null);

  // Typing updates the URL after a short pause, so the list is not reloaded on every key.
  useEffect(() => {
    if (text === q) return;
    const timer = setTimeout(() => {
      setLimit(PAGE_SIZE);
      void navigate({
        to: ".",
        search: (prev) => {
          const { q: _old, ...rest } = prev;
          return text.trim() ? { ...rest, q: text.trim() } : rest;
        },
        replace: true,
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [text, q, navigate]);

  const list = useServerFn(listVisits);
  const visits = useQuery({
    queryKey: ["visits", { q, status: status ?? null, limit }],
    queryFn: () => list({ data: { limit, ...(q ? { q } : {}), ...(status ? { status } : {}) } }),
    enabled: !!session,
    placeholderData: keepPreviousData,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["visits"] });

  const checkOut = useServerFn(checkOutVisit);
  const checkOutMutation = useMutation({
    mutationFn: (id: string) => checkOut({ data: { id } }),
    onSuccess: () => {
      toast.success("Tamu dicatat sudah keluar.");
      return refresh();
    },
    onError: () => toast.error("Perubahan gagal disimpan."),
  });

  const remove = useServerFn(deleteVisit);
  const removeMutation = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: () => {
      toast.success("Pengajuan dihapus.");
      setDeleting(null);
      return refresh();
    },
    onError: () => toast.error("Pengajuan gagal dihapus."),
  });

  const setStatusFilter = (next: VisitStatus | undefined) => {
    setLimit(PAGE_SIZE);
    void navigate({
      to: ".",
      search: (prev) => {
        const { status: _old, ...rest } = prev;
        return next ? { ...rest, status: next } : rest;
      },
      replace: true,
    });
  };

  const counts = visits.data?.counts;
  const rows = visits.data?.rows ?? [];
  const matching = visits.data?.matching ?? 0;
  const filters: { label: string; value: VisitStatus | undefined; count: number | undefined }[] = [
    { label: "Semua", value: undefined, count: counts?.all },
    ...STATUSES.map((item) => ({ label: item, value: item, count: counts?.[item] })),
  ];

  return (
    <SiteShell>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold sm:text-4xl">Dasbor petugas</h1>
            <p className="mt-1 text-muted-foreground">Pengajuan kunjungan tamu, terbaru di atas.</p>
          </div>
          <AccountControls locale="id" />
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-5" role="group" aria-label="Saring status">
          {filters.map((filter) => {
            const active = status === filter.value;
            return (
              <button
                key={filter.label}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(filter.value)}
                className={cn(
                  "cursor-pointer rounded-2xl border p-4 text-left transition-colors",
                  active
                    ? "border-transparent bg-primary text-primary-foreground"
                    : "border-border bg-card hover:bg-accent",
                )}
              >
                <span className="block font-display text-3xl font-semibold">{filter.count ?? "–"}</span>
                <span className={cn("text-sm", active ? "opacity-90" : "text-muted-foreground")}>
                  {filter.label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative mt-5">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Cari pengajuan"
            placeholder="Cari nama, kode, instansi, atau no. HP…"
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="h-11 rounded-full bg-card pl-11"
          />
        </div>

        <div className="mt-5">
          {visits.isError ? (
            <div role="alert" className="rounded-2xl bg-status-rejected-bg p-6 text-status-rejected">
              <p className="font-semibold">Data pengajuan belum bisa dimuat.</p>
              <Button variant="outline" className="mt-3" onClick={() => void visits.refetch()}>
                Coba lagi
              </Button>
            </div>
          ) : visits.isPending ? (
            <p className="rounded-2xl border border-border bg-card p-10 text-center text-muted-foreground">
              Memuat pengajuan…
            </p>
          ) : rows.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-muted-foreground">
              {q || status ? "Tidak ada pengajuan yang cocok." : "Belum ada pengajuan."}
            </p>
          ) : (
            <ul className="grid gap-3">
              {rows.map((visit) => (
                <li
                  key={visit.id}
                  className="grid gap-4 rounded-2xl border border-border bg-card p-5 shadow-paper lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] lg:items-start"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate font-sans text-base font-bold tracking-normal">{visit.name}</h2>
                      <StatusBadge status={visit.status} />
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      <span className="font-semibold tracking-wider text-foreground">{visit.code}</span> ·{" "}
                      <a href={`tel:${visit.phone}`} className="underline-offset-4 hover:underline">
                        {visit.phone}
                      </a>
                    </p>
                    {visit.institution && (
                      <p className="mt-1 truncate text-sm text-muted-foreground">{visit.institution}</p>
                    )}
                    <p className="mt-3 text-sm">
                      {visit.purpose} · bertemu <span className="font-semibold">{visit.meet_with}</span>
                    </p>
                    {visit.notes && (
                      <p className="mt-1 text-sm whitespace-pre-line text-muted-foreground">{visit.notes}</p>
                    )}
                  </div>
                  <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
                    <dt className="text-muted-foreground">Rencana</dt>
                    <dd>{formatDate(visit.planned_date)}</dd>
                    {visit.approved_date && (
                      <>
                        <dt className="text-muted-foreground">Hadir</dt>
                        <dd className="font-semibold">{formatDate(visit.approved_date)}</dd>
                      </>
                    )}
                    <dt className="text-muted-foreground">Diajukan</dt>
                    <dd>{formatDateTime(visit.created_at)}</dd>
                    {visit.checked_out_at && (
                      <>
                        <dt className="text-muted-foreground">Keluar</dt>
                        <dd>{formatDateTime(visit.checked_out_at)}</dd>
                      </>
                    )}
                    {visit.reply && (
                      <>
                        <dt className="text-muted-foreground">Jawaban</dt>
                        <dd className="whitespace-pre-line">{visit.reply}</dd>
                      </>
                    )}
                  </dl>
                  <div className="flex flex-wrap gap-2 lg:flex-col">
                    <Button onClick={() => setEditing(visit)} aria-label={`Proses ${visit.code}`}>
                      Proses
                    </Button>
                    {!visit.checked_out_at && visit.status === "Disetujui" && (
                      <Button
                        variant="outline"
                        disabled={checkOutMutation.isPending}
                        onClick={() => checkOutMutation.mutate(visit.id)}
                        aria-label={`Catat keluar ${visit.code}`}
                      >
                        Catat keluar
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setDeleting(visit)}
                      aria-label={`Hapus ${visit.code}`}
                    >
                      Hapus
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {rows.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
              <p>
                Menampilkan {rows.length} dari {matching} pengajuan
              </p>
              {rows.length < matching && (
                <Button
                  variant="outline"
                  disabled={visits.isFetching}
                  onClick={() => setLimit((current) => Math.min(current + PAGE_SIZE, 500))}
                >
                  Tampilkan lebih banyak
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {editing && (
        <ProcessDialog
          key={editing.id}
          visit={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void refresh();
          }}
        />
      )}

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus pengajuan ini?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting ? `${deleting.code} · ${deleting.name}. ` : ""}Pengajuan yang dihapus tidak bisa
              dikembalikan, dan tamu tidak bisa lagi mengecek statusnya.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={removeMutation.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (deleting) removeMutation.mutate(deleting.id);
              }}
            >
              Ya, hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SiteShell>
  );
}

function ProcessDialog({
  visit,
  onClose,
  onSaved,
}: {
  visit: AdminVisit;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [status, setStatus] = useState<VisitStatus>(visit.status);
  const [approvedDate, setApprovedDate] = useState(visit.approved_date ?? visit.planned_date);
  const [reply, setReply] = useState(visit.reply);
  const [error, setError] = useState<string | null>(null);

  const update = useServerFn(updateVisit);
  const mutation = useMutation({
    mutationFn: (input: z.infer<typeof updateVisitSchema>) => update({ data: input }),
    onSuccess: () => {
      toast.success("Pengajuan diperbarui.");
      onSaved();
    },
    onError: () => setError("Perubahan gagal disimpan. Coba lagi."),
  });

  const save = () => {
    const parsed = updateVisitSchema.safeParse({
      id: visit.id,
      status,
      approvedDate: status === "Disetujui" ? approvedDate || null : (visit.approved_date ?? null),
      reply,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Periksa lagi isian Anda.");
      return;
    }
    setError(null);
    mutation.mutate(parsed.data);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Proses pengajuan</DialogTitle>
          <DialogDescription>
            {visit.code} · {visit.name}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-5">
          <div className="grid gap-2">
            <Label id="status-label">Status</Label>
            <div role="radiogroup" aria-labelledby="status-label" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STATUSES.map((item) => {
                const active = item === status;
                return (
                  <button
                    key={item}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setStatus(item)}
                    className={cn(
                      "cursor-pointer rounded-xl border px-2 py-2.5 text-sm font-semibold transition-colors",
                      active
                        ? item === "Ditolak"
                          ? "border-transparent bg-destructive text-destructive-foreground"
                          : "border-transparent bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:bg-accent",
                    )}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          {status === "Disetujui" && (
            <div className="grid gap-2">
              <Label htmlFor="approved-date">Tanggal hadir yang disetujui</Label>
              <Input
                id="approved-date"
                type="date"
                value={approvedDate}
                onChange={(event) => setApprovedDate(event.target.value)}
                className="h-11"
              />
            </div>
          )}

          <div className="grid gap-2">
            <Label htmlFor="reply">Jawaban untuk tamu</Label>
            <Textarea
              id="reply"
              rows={4}
              maxLength={1000}
              placeholder="Contoh: Silakan hadir pukul 09.00 dan lapor ke ruang tamu."
              value={reply}
              onChange={(event) => setReply(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Jika dikosongkan, tamu melihat pesan bawaan sesuai statusnya.
            </p>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-status-rejected-bg px-4 py-3 text-sm font-medium text-status-rejected">
              {error}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={save} disabled={mutation.isPending}>
            {mutation.isPending ? "Menyimpan…" : "Simpan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
