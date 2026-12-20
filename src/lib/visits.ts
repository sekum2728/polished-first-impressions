import { z } from "zod";

export const SCHOOL_NAME = "SMA Cahaya Bangsa";

export const STATUSES = ["Diterima", "Diproses", "Disetujui", "Ditolak"] as const;
export type VisitStatus = (typeof STATUSES)[number];

export const PURPOSES = [
  "Observasi / penelitian",
  "Kunjungan dinas / instansi",
  "Wali murid",
  "Bertemu guru / staf",
  "Pengantaran barang",
  "Lainnya",
] as const;

// Without look-alike characters (0/O, 1/I) so a code read aloud or copied by hand stays unambiguous.
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 6;

export function generateCode(): string {
  const bytes = new Uint8Array(CODE_LENGTH);
  crypto.getRandomValues(bytes);
  let code = "BT-";
  for (const byte of bytes) code += CODE_ALPHABET.charAt(byte % CODE_ALPHABET.length);
  return code;
}

/** Accepts "bt-abc234", "BT ABC234" or "abc234" and returns "BT-ABC234". */
export function normalizeCode(raw: string): string {
  const compact = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = compact.startsWith("BT") && compact.length > CODE_LENGTH ? compact.slice(2) : compact;
  return `BT-${body}`;
}

/** Digits only, with the +62 / 62 country prefix folded to a leading 0, so 0812… and +62812… match. */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  return digits.startsWith("62") ? `0${digits.slice(2)}` : digits;
}

export function isValidPhone(raw: string): boolean {
  const digits = normalizePhone(raw);
  return digits.length >= 8 && digits.length <= 15;
}

/** Today's calendar date (YYYY-MM-DD) at the school, which runs on WIB. */
export function todayInJakarta(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now);
}

export function isPastDate(date: string, today: string): boolean {
  return date < today;
}

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid.");

export const submitVisitSchema = z.object({
  name: z.string().trim().min(2, "Isi nama lengkap Anda.").max(100, "Nama terlalu panjang."),
  institution: z.string().trim().max(150, "Maksimal 150 karakter."),
  phone: z
    .string()
    .trim()
    .max(30, "Nomor HP tidak valid.")
    .refine(isValidPhone, "Isi nomor HP yang benar (minimal 8 angka)."),
  purpose: z.enum(PURPOSES, "Pilih keperluan."),
  meetWith: z.string().trim().min(1, "Isi siapa yang ingin ditemui.").max(100, "Terlalu panjang."),
  plannedDate: dateString,
  notes: z.string().trim().max(500, "Maksimal 500 karakter."),
  // Hidden field a person leaves empty; bots fill it.
  trap: z.string().max(200).optional(),
});
export type SubmitVisitInput = z.infer<typeof submitVisitSchema>;

export const checkVisitSchema = z.object({
  code: z.string().trim().min(1).max(20),
  phone: z.string().trim().min(1).max(30),
});

export const updateVisitSchema = z
  .object({
    id: z.uuid(),
    status: z.enum(STATUSES),
    approvedDate: dateString.nullable(),
    reply: z.string().trim().max(1000, "Maksimal 1000 karakter."),
  })
  .refine((value) => value.status !== "Disetujui" || value.approvedDate !== null, {
    message: "Isi tanggal hadir untuk pengajuan yang disetujui.",
    path: ["approvedDate"],
  });
export type UpdateVisitInput = z.infer<typeof updateVisitSchema>;

/** The message a guest sees when staff have not written a reply yet. */
export function defaultReply(status: VisitStatus): string {
  switch (status) {
    case "Diterima":
      return "Pengajuan Anda sudah kami terima dan menunggu diproses.";
    case "Diproses":
      return "Pengajuan Anda sedang diproses oleh pihak sekolah.";
    case "Disetujui":
      return "Pengajuan Anda disetujui. Silakan hadir pada tanggal yang tertera.";
    case "Ditolak":
      return "Mohon maaf, pengajuan Anda belum dapat kami terima.";
  }
}

export function formatDate(date: string | null): string {
  if (!date) return "-";
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("id-ID", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatDateTime(timestamp: string | null): string {
  if (!timestamp) return "-";
  return new Date(timestamp).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
