import { describe, expect, it } from "vitest";

import {
  generateCode,
  isPastDate,
  isValidPhone,
  normalizeCode,
  normalizePhone,
  submitVisitSchema,
  todayInJakarta,
  updateVisitSchema,
} from "@/lib/visits";

const validSubmission = {
  name: "Budi Santoso",
  institution: "",
  phone: "081234567890",
  purpose: "Wali murid",
  meetWith: "Kepala Sekolah",
  plannedDate: "2027-01-10",
  notes: "",
};

describe("nomor HP", () => {
  it("menyamakan 0812…, +62812… dan 62 812… supaya cek status tetap cocok", () => {
    expect(normalizePhone("0812-3456-7890")).toBe("081234567890");
    expect(normalizePhone("+62 812 3456 7890")).toBe("081234567890");
    expect(normalizePhone("6281234567890")).toBe("081234567890");
  });

  it("menolak nomor di bawah 8 angka", () => {
    expect(isValidPhone("0812345")).toBe(false);
    expect(isValidPhone("08123456")).toBe(true);
  });
});

describe("kode pengajuan", () => {
  it("berformat BT- diikuti 6 karakter tanpa huruf/angka yang mirip", () => {
    for (let i = 0; i < 50; i++) expect(generateCode()).toMatch(/^BT-[A-HJ-NP-Z2-9]{6}$/);
  });

  it("menerima kode yang diketik tanpa awalan, huruf kecil, atau dengan spasi", () => {
    expect(normalizeCode("bt-abc234")).toBe("BT-ABC234");
    expect(normalizeCode(" BT ABC234 ")).toBe("BT-ABC234");
    expect(normalizeCode("abc234")).toBe("BT-ABC234");
  });
});

describe("form pengajuan", () => {
  it("menerima pengajuan yang lengkap", () => {
    expect(submitVisitSchema.safeParse(validSubmission).success).toBe(true);
  });

  it("mewajibkan nama, nomor HP, dan tujuan bertemu", () => {
    expect(submitVisitSchema.safeParse({ ...validSubmission, name: " " }).success).toBe(false);
    expect(submitVisitSchema.safeParse({ ...validSubmission, phone: "123" }).success).toBe(false);
    expect(submitVisitSchema.safeParse({ ...validSubmission, meetWith: "" }).success).toBe(false);
  });

  it("menolak rencana tanggal yang sudah lewat, menerima hari ini", () => {
    expect(isPastDate("2026-12-19", "2026-12-20")).toBe(true);
    expect(isPastDate("2026-12-20", "2026-12-20")).toBe(false);
  });

  it("memakai tanggal WIB, bukan UTC", () => {
    expect(todayInJakarta(new Date("2026-12-20T18:30:00Z"))).toBe("2026-12-21");
  });
});

describe("proses pengajuan oleh petugas", () => {
  const base = { id: "3f0c8a52-6c1e-4b7a-9d55-0c1f2a3b4c5d", reply: "" };

  it("mewajibkan tanggal hadir saat menyetujui", () => {
    expect(updateVisitSchema.safeParse({ ...base, status: "Disetujui", approvedDate: null }).success).toBe(false);
    expect(
      updateVisitSchema.safeParse({ ...base, status: "Disetujui", approvedDate: "2027-01-10" }).success,
    ).toBe(true);
  });

  it("tidak mewajibkan tanggal hadir untuk status lain", () => {
    expect(updateVisitSchema.safeParse({ ...base, status: "Ditolak", approvedDate: null }).success).toBe(true);
    expect(updateVisitSchema.safeParse({ ...base, status: "Diproses", approvedDate: null }).success).toBe(true);
  });
});
