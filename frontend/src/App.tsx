import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Activity,
  ArrowUpRight,
  Battery,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  FileSearch,
  History,
  Laptop,
  QrCode,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
  Wifi,
} from "lucide-react";
import {
  api,
  AuditLogItem,
  InspeksiRingkasan,
  KomponenInput,
  MasterModel,
  SertifikatLaporan,
} from "./api";

type Tab = "dashboard" | "perangkat" | "inspeksi" | "verifikasi" | "audit";

const DEFAULT_KOMPONEN: KomponenInput[] = [
  { nama_komponen: "LAYAR", kondisi: "BAIK", skor_komponen: 95, bobot_persen: 25, catatan_teknis: "Tidak ada dead pixel" },
  { nama_komponen: "BATERAI", kondisi: "MINOR", skor_komponen: 84, bobot_persen: 25, catatan_teknis: "Battery health 84%" },
  { nama_komponen: "PORT", kondisi: "BAIK", skor_komponen: 100, bobot_persen: 15, catatan_teknis: "Semua port responsif" },
  { nama_komponen: "SENSOR", kondisi: "BAIK", skor_komponen: 96, bobot_persen: 15, catatan_teknis: "Kamera & biometrik normal" },
  { nama_komponen: "STRESS_TEST", kondisi: "BAIK", skor_komponen: 90, bobot_persen: 20, catatan_teknis: "Suhu CPU stabil" },
];

const formatIdr = (val: number | null | undefined) =>
  val == null
    ? "-"
    : new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
      }).format(val);

const navItems: { id: Tab; label: string; short: string; icon: typeof ClipboardCheck }[] = [
  { id: "dashboard", label: "Overview", short: "Overview", icon: ClipboardCheck },
  { id: "perangkat", label: "Perangkat", short: "Perangkat", icon: Cpu },
  { id: "inspeksi", label: "Inspeksi baru", short: "Inspeksi", icon: FileSearch },
  { id: "verifikasi", label: "Verifikasi QR", short: "Verifikasi", icon: QrCode },
  { id: "audit", label: "Audit log", short: "Audit log", icon: History },
];

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100";
const labelClass = "mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500";
const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700";

function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_30px_rgba(15,35,75,0.045)] ${className}`}>{children}</div>;
}

function SectionTitle({ eyebrow, title, description, action }: {
  eyebrow?: string; title: string; description?: string; action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-600">{eyebrow}</p>}
        <h2 className="text-lg font-bold tracking-tight text-slate-900">{title}</h2>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

