import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, Copy } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { SiteShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { submitVisit } from "@/lib/visits.functions";
import {
  PURPOSES,
  SCHOOL_NAME,
  isPastDate,
  submitVisitSchema,
  todayInJakarta,
  type SubmitVisitInput,
} from "@/lib/visits";

const title = `Ajukan Kunjungan · Buku Tamu ${SCHOOL_NAME}`;
const description = `Isi form pengajuan kunjungan ke ${SCHOOL_NAME} dan dapatkan kode untuk memantau statusnya.`;

export const Route = createFileRoute("/ajukan")({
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
  component: AjukanPage,
});

type FieldName = keyof SubmitVisitInput;
type FieldErrors = Partial<Record<FieldName, string>>;

const EMPTY: SubmitVisitInput = {
  name: "",
  institution: "",
  phone: "",
  purpose: PURPOSES[0],
  meetWith: "",
  plannedDate: "",
  notes: "",
  trap: "",
};

function AjukanPage() {
  const [form, setForm] = useState<SubmitVisitInput>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [today, setToday] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // The date depends on the visitor's clock, so it is filled in after the page loads.
  useEffect(() => {
    const now = todayInJakarta();
    setToday(now);
    setForm((current) => (current.plannedDate ? current : { ...current, plannedDate: now }));
  }, []);

  const submit = useServerFn(submitVisit);
  const mutation = useMutation({
    mutationFn: (input: SubmitVisitInput) => submit({ data: input }),
    onSuccess: (result) => {
      if (result.ok) {
        setCode(result.code);
        setForm({ ...EMPTY, plannedDate: today });
        window.scrollTo({ top: 0 });
      } else {
        setFormError(result.error);
      }
    },
    onError: () => setFormError("Pengajuan gagal dikirim. Periksa koneksi Anda lalu coba lagi."),
  });

  const set = <K extends FieldName>(key: K, value: SubmitVisitInput[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      const { [key]: _removed, ...rest } = current;
      return rest;
    });
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (mutation.isPending) return;
    setFormError(null);
    const parsed = submitVisitSchema.safeParse(form);
    const next: FieldErrors = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field === "string" && !(field in next)) next[field as FieldName] = issue.message;
      }
    }
    if (!next.plannedDate && form.plannedDate && isPastDate(form.plannedDate, todayInJakarta())) {
      next.plannedDate = "Rencana tanggal kunjungan tidak boleh sudah lewat.";
    }
    setErrors(next);
    if (!parsed.success || Object.keys(next).length > 0) {
      setFormError("Masih ada isian yang perlu diperbaiki.");
      return;
    }
    mutation.mutate(parsed.data);
  };

  const copy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success("Kode disalin.");
    } catch {
      toast.info(`Salin manual ya: ${code}`);
    }
  };

  if (code) {
    return (
      <SiteShell>
        <div className="mx-auto max-w-xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="rounded-3xl border border-border bg-card p-6 text-center shadow-paper sm:p-10">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-status-approved-bg text-status-approved">
              <Check className="size-7" />
            </span>
            <h1 className="mt-5 text-3xl font-semibold">Pengajuan terkirim</h1>
            <p className="mt-2 text-muted-foreground">
              Simpan kode ini. Untuk mengecek status, pakai kode ini bersama nomor HP yang tadi
              Anda isi.
            </p>
            <p
              data-testid="kode-pengajuan"
              className="mt-6 rounded-2xl border-2 border-dashed border-primary bg-background py-5 font-display text-4xl font-semibold tracking-[0.12em] select-all"
            >
              {code}
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Button size="lg" className="h-12 rounded-full" onClick={copy}>
                {copied ? <Check /> : <Copy />}
                {copied ? "Tersalin" : "Salin kode"}
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 rounded-full">
                <Link to="/cek" search={{ kode: code }}>
                  Cek status sekarang
                </Link>
              </Button>
            </div>
            <button
              type="button"
              className="mt-6 cursor-pointer text-sm font-semibold text-primary underline-offset-4 hover:underline"
              onClick={() => {
                setCode(null);
                setCopied(false);
              }}
            >
              Buat pengajuan lain
            </button>
          </div>
        </div>
      </SiteShell>
    );
  }

  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-3xl font-semibold sm:text-4xl">Form pengajuan kunjungan</h1>
        <p className="mt-2 text-muted-foreground">
          Isi data berikut. Setelah terkirim, Anda mendapat kode untuk memantau status pengajuan.
          Kolom bertanda * wajib diisi.
        </p>

        <form
          onSubmit={onSubmit}
          noValidate
          className="mt-8 grid gap-5 rounded-3xl border border-border bg-card p-5 shadow-paper sm:p-8"
        >
          <Field id="name" label="Nama lengkap *" error={errors.name}>
            <Input
              id="name"
              autoComplete="name"
              placeholder="Nama Anda"
              value={form.name}
              onChange={(event) => set("name", event.target.value)}
              aria-invalid={!!errors.name}
              className="h-11"
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="institution" label="Asal instansi / alamat" error={errors.institution}>
              <Input
                id="institution"
                autoComplete="organization"
                placeholder="Contoh: Universitas, dinas, atau alamat rumah"
                value={form.institution}
                onChange={(event) => set("institution", event.target.value)}
                className="h-11"
              />
            </Field>
            <Field
              id="phone"
              label="No. HP *"
              error={errors.phone}
              hint="Dipakai untuk mengecek status pengajuan."
            >
              <Input
                id="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="08xxxxxxxxxx"
                value={form.phone}
                onChange={(event) => set("phone", event.target.value)}
                aria-invalid={!!errors.phone}
                className="h-11"
              />
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="purpose" label="Keperluan *" error={errors.purpose}>
              <Select
                value={form.purpose}
                onValueChange={(value) => {
                  const match = PURPOSES.find((purpose) => purpose === value);
                  if (match) set("purpose", match);
                }}
              >
                <SelectTrigger id="purpose" className="h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PURPOSES.map((purpose) => (
                    <SelectItem key={purpose} value={purpose}>
                      {purpose}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field id="meetWith" label="Bertemu dengan *" error={errors.meetWith}>
              <Input
                id="meetWith"
                placeholder="Contoh: Kepala Sekolah"
                value={form.meetWith}
                onChange={(event) => set("meetWith", event.target.value)}
                aria-invalid={!!errors.meetWith}
                className="h-11"
              />
            </Field>
          </div>

          <Field id="plannedDate" label="Rencana tanggal kunjungan *" error={errors.plannedDate}>
            <Input
              id="plannedDate"
              type="date"
              min={today || undefined}
              value={form.plannedDate}
              onChange={(event) => set("plannedDate", event.target.value)}
              aria-invalid={!!errors.plannedDate}
              className="h-11 sm:max-w-xs"
            />
          </Field>

          <Field id="notes" label="Keterangan tambahan" error={errors.notes}>
            <Textarea
              id="notes"
              rows={3}
              maxLength={500}
              placeholder="Misalnya jumlah rombongan atau hal yang ingin dibahas"
              value={form.notes}
              onChange={(event) => set("notes", event.target.value)}
            />
          </Field>

          {/* Left empty by people; filled by bots. */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="website">Website</label>
            <input
              id="website"
              tabIndex={-1}
              autoComplete="off"
              value={form.trap ?? ""}
              onChange={(event) => set("trap", event.target.value)}
            />
          </div>

          {formError && (
            <p role="alert" className="rounded-xl bg-status-rejected-bg px-4 py-3 text-sm font-medium text-status-rejected">
              {formError}
            </p>
          )}

          <Button type="submit" size="lg" disabled={mutation.isPending} className="h-12 rounded-full text-base">
            {mutation.isPending ? "Mengirim…" : "Kirim pengajuan"}
          </Button>
        </form>
      </div>
    </SiteShell>
  );
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string | undefined;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p className="text-sm font-medium text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}
