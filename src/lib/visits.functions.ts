import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  STATUSES,
  checkVisitSchema,
  defaultReply,
  generateCode,
  isPastDate,
  normalizeCode,
  normalizePhone,
  submitVisitSchema,
  todayInJakarta,
  updateVisitSchema,
  type VisitStatus,
} from "@/lib/visits";

const ADMIN_COLUMNS =
  "id, code, name, institution, phone, purpose, meet_with, notes, planned_date, status, approved_date, reply, checked_out_at, created_at" as const;

function asStatus(value: string): VisitStatus {
  return (STATUSES as readonly string[]).includes(value) ? (value as VisitStatus) : "Diterima";
}

// ---------- Public: guests, no sign-in ----------

export const submitVisit = createServerFn({ method: "POST" })
  .inputValidator((data) => submitVisitSchema.parse(data))
  .handler(async ({ data }): Promise<{ ok: true; code: string } | { ok: false; error: string }> => {
    if (isPastDate(data.plannedDate, todayInJakarta())) {
      return { ok: false, error: "Rencana tanggal kunjungan tidak boleh sudah lewat." };
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // A code collision is rare (32^6 codes) but possible, so retry on the unique constraint.
    for (let attempt = 0; attempt < 5; attempt++) {
      const id = crypto.randomUUID();
      const code = generateCode();
      const { error } = await supabaseAdmin.from("visit_requests").insert({
        id,
        code,
        name: data.name,
        institution: data.institution,
        phone: data.phone,
        phone_digits: normalizePhone(data.phone),
        purpose: data.purpose,
        meet_with: data.meetWith,
        notes: data.notes,
        planned_date: data.plannedDate,
      });
      if (error) {
        if (error.code === "23505") continue;
        console.error("Could not store visit request", error);
        return { ok: false, error: "Pengajuan gagal dikirim. Coba lagi sebentar lagi." };
      }

      if (!data.trap) {
        const { notifyOwner } = await import("@lovable.dev/email-js");
        const result = await notifyOwner(
          {
            subject: "Pengajuan kunjungan baru di Buku Tamu",
            text: [
              `Kode: ${code}`,
              `Nama: ${data.name}`,
              `Instansi / alamat: ${data.institution || "-"}`,
              `No. HP: ${data.phone}`,
              `Keperluan: ${data.purpose}`,
              `Bertemu dengan: ${data.meetWith}`,
              `Rencana tanggal: ${data.plannedDate}`,
              `Keterangan: ${data.notes || "-"}`,
              "",
              "Buka dasbor petugas untuk memproses pengajuan ini.",
            ].join("\n"),
          },
          { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `visit-${id}` },
        );
        console.log("owner notification", JSON.stringify(result));
      }
      return { ok: true, code };
    }
    return { ok: false, error: "Pengajuan gagal dikirim. Coba lagi sebentar lagi." };
  });

export type VisitStatusResult =
  | {
      found: true;
      visit: {
        code: string;
        name: string;
        purpose: string;
        meetWith: string;
        plannedDate: string;
        status: VisitStatus;
        approvedDate: string | null;
        reply: string;
        createdAt: string;
      };
    }
  | { found: false };

export const checkVisit = createServerFn({ method: "POST" })
  .inputValidator((data) => checkVisitSchema.parse(data))
  .handler(async ({ data }): Promise<VisitStatusResult> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Both the code and the phone number must match: the code alone never reveals a request.
    const { data: row, error } = await supabaseAdmin
      .from("visit_requests")
      .select("code, name, purpose, meet_with, planned_date, status, approved_date, reply, created_at")
      .eq("code", normalizeCode(data.code))
      .eq("phone_digits", normalizePhone(data.phone))
      .maybeSingle();
    if (error) {
      console.error("Could not look up visit request", error);
      throw new Error("Status belum bisa dimuat.");
    }
    if (!row) return { found: false };
    const status = asStatus(row.status);
    return {
      found: true,
      visit: {
        code: row.code,
        name: row.name,
        purpose: row.purpose,
        meetWith: row.meet_with,
        plannedDate: row.planned_date,
        status,
        approvedDate: status === "Disetujui" ? row.approved_date : null,
        reply: row.reply || defaultReply(status),
        createdAt: row.created_at,
      },
    };
  });

// ---------- Staff: signed in ----------

const listSchema = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(STATUSES).optional(),
  limit: z.number().int().min(1).max(500),
});

export const listVisits = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => listSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabase } = context;

    let query = supabase
      .from("visit_requests")
      .select(ADMIN_COLUMNS, { count: "exact" })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(data.limit);
    if (data.status) query = query.eq("status", data.status);
    // Characters with a meaning in the filter syntax are dropped from the search text.
    const term = (data.q ?? "").replace(/[,()%*\\"]/g, " ").trim();
    if (term) {
      const like = `%${term}%`;
      query = query.or(
        `name.ilike.${like},code.ilike.${like},institution.ilike.${like},meet_with.ilike.${like},phone.ilike.${like}`,
      );
    }

    const countFor = async (status?: VisitStatus): Promise<number> => {
      let counter = supabase.from("visit_requests").select("id", { count: "exact", head: true });
      if (status) counter = counter.eq("status", status);
      const { count, error } = await counter;
      if (error) throw new Error("Data belum bisa dimuat.");
      return count ?? 0;
    };

    const [list, all, diterima, diproses, disetujui, ditolak] = await Promise.all([
      query,
      countFor(),
      countFor("Diterima"),
      countFor("Diproses"),
      countFor("Disetujui"),
      countFor("Ditolak"),
    ]);
    if (list.error) {
      console.error("Could not list visit requests", list.error);
      throw new Error("Data belum bisa dimuat.");
    }

    return {
      rows: list.data.map((row) => ({ ...row, status: asStatus(row.status) })),
      matching: list.count ?? list.data.length,
      counts: { all, Diterima: diterima, Diproses: diproses, Disetujui: disetujui, Ditolak: ditolak },
    };
  });

export type AdminVisit = Awaited<ReturnType<typeof listVisits>>["rows"][number];

export const updateVisit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => updateVisitSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("visit_requests")
      .update({ status: data.status, approved_date: data.approvedDate, reply: data.reply })
      .eq("id", data.id)
      .select("id");
    if (error || rows.length === 0) {
      if (error) console.error("Could not update visit request", error);
      throw new Error("Perubahan gagal disimpan.");
    }
    return { ok: true };
  });

const idSchema = z.object({ id: z.uuid() });

export const checkOutVisit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("visit_requests")
      .update({ checked_out_at: new Date().toISOString() })
      .eq("id", data.id)
      .select("id");
    if (error || rows.length === 0) {
      if (error) console.error("Could not check out visit request", error);
      throw new Error("Perubahan gagal disimpan.");
    }
    return { ok: true };
  });

export const deleteVisit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => idSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("visit_requests")
      .delete()
      .eq("id", data.id)
      .select("id");
    if (error || rows.length === 0) {
      if (error) console.error("Could not delete visit request", error);
      throw new Error("Pengajuan gagal dihapus.");
    }
    return { ok: true };
  });
