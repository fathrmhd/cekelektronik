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

function DeviceArtwork() {
  return (
    <div className="relative mx-auto h-[230px] w-full max-w-[390px] select-none" aria-hidden="true">
      <div className="absolute left-1/2 top-1/2 h-44 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-400/20 blur-3xl" />
      <div className="absolute left-[8%] top-[22%] h-24 w-24 rounded-full border border-white/20 bg-white/10 blur-[1px]" />
      <div className="absolute right-[8%] top-[13%] h-3 w-3 rounded-full bg-cyan-300 shadow-[0_0_22px_7px_rgba(103,232,249,0.4)]" />
      <div className="absolute bottom-[9%] left-[16%] h-2 w-2 rounded-full bg-blue-200 shadow-[0_0_18px_5px_rgba(191,219,254,0.5)]" />
      <div className="absolute left-[16%] top-[18%] h-[145px] w-[103px] -rotate-[13deg] rounded-[22px] border border-white/60 bg-gradient-to-br from-slate-100 via-white to-blue-100 p-[5px] shadow-[14px_22px_35px_rgba(0,0,0,0.35)]">
        <div className="relative h-full overflow-hidden rounded-[17px] bg-gradient-to-br from-blue-500 via-blue-700 to-indigo-950">
          <div className="absolute -right-8 top-4 h-24 w-24 rounded-full border-[12px] border-cyan-200/30" />
          <div className="absolute -bottom-9 -left-5 h-24 w-24 rounded-full bg-cyan-300/30 blur-md" />
          <div className="absolute left-3 top-4 h-1 w-8 rounded-full bg-white/50" />
          <div className="absolute bottom-4 left-3 right-3 space-y-1">
            <div className="h-1.5 w-10 rounded bg-white/70" />
            <div className="h-1 w-14 rounded bg-white/30" />
          </div>
        </div>
      </div>
      <div className="absolute right-[9%] top-[25%] h-[126px] w-[196px] rotate-[8deg] rounded-[13px] border border-slate-300 bg-gradient-to-br from-white to-slate-300 p-[5px] shadow-[18px_25px_35px_rgba(0,0,0,0.35)]">
        <div className="relative h-full overflow-hidden rounded-[8px] bg-gradient-to-br from-slate-900 via-blue-950 to-blue-700">
          <div className="absolute inset-0 opacity-60" style={{ backgroundImage: "radial-gradient(circle at 75% 25%, rgba(103,232,249,.8), transparent 28%), linear-gradient(135deg, transparent 45%, rgba(59,130,246,.55))" }} />
          <div className="absolute left-3 top-3 flex gap-1">
            <span className="h-1 w-1 rounded-full bg-rose-300" />
            <span className="h-1 w-1 rounded-full bg-amber-200" />
            <span className="h-1 w-1 rounded-full bg-emerald-300" />
          </div>
          <div className="absolute bottom-3 left-3 right-3 flex items-end gap-1">
            {[34, 55, 42, 75, 62, 88, 68].map((h, i) => <span key={i} className="flex-1 rounded-t-sm bg-gradient-to-t from-cyan-400/30 to-cyan-200/90" style={{ height: `${h * 0.45}px` }} />)}
          </div>
        </div>
        <div className="absolute -bottom-[7px] left-[-9px] right-[-9px] h-2 rounded-b-lg bg-gradient-to-b from-slate-200 to-slate-500 shadow-lg" />
      </div>
      <div className="absolute bottom-[12%] right-[18%] flex h-11 w-11 items-center justify-center rounded-2xl border border-white/30 bg-white/15 text-cyan-100 shadow-xl backdrop-blur-md">
        <ShieldCheck className="h-6 w-6" />
      </div>
      <div className="absolute left-[5%] top-[8%] rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-[10px] font-semibold tracking-wide text-blue-100 shadow-lg backdrop-blur-md">
        DEVICE SCAN <span className="ml-1 text-cyan-300">● LIVE</span>
      </div>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState<Tab>("dashboard");
  const [dbOnline, setDbOnline] = useState<boolean | null>(null);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Dashboard
  const [inspeksiList, setInspeksiList] = useState<InspeksiRingkasan[]>([]);
  const [statusFilter, setStatusFilter] = useState("");

  // Perangkat
  const [models, setModels] = useState<MasterModel[]>([]);
  const [snQuery, setSnQuery] = useState("");
  // Tipe state mengikuti persis response API, sekaligus memperbaiki error TS2345.
  const [checkedUnit, setCheckedUnit] = useState<Awaited<ReturnType<typeof api.checkSerial>>["data"] | null>(null);
  const [regForm, setRegForm] = useState({
    model_id: 1,
    serial_number: "",
    imei: "",
    tahun_produksi: 2023,
  });

// Inspeksi
  const [inspForm, setInspForm] = useState({
    perangkat_id: 1,
    nama_pemeriksa: "",
    catatan_umum: "",
    terbitkan_sertifikat: true,
  });
  const [komponen, setKomponen] = useState<KomponenInput[]>(DEFAULT_KOMPONEN);
  const [buktiFile, setBuktiFile] = useState<File | null>(null);

  // Verifikasi
  const [kodeSertifikat, setKodeSertifikat] = useState("");
  const [sertifikatData, setSertifikatData] = useState<SertifikatLaporan | null>(null);

  // Audit
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);

  const loadDashboard = async (status = statusFilter) => {
    try {
      const [health, list] = await Promise.all([api.health(), api.listInspeksi(status)]);
      setDbOnline(health.database === "connected");
      setInspeksiList(list.data);
    } catch {
      setDbOnline(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    api.models().then((res) => {
      setModels(res.data);
      if (res.data.length > 0) setRegForm((prev) => ({ ...prev, model_id: res.data[0].model_id }));
    }).catch(() => {});
  }, []);

  const handleCheckSerial = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setCheckedUnit(null);
    try {
      const res = await api.checkSerial(snQuery);
      setCheckedUnit(res.data);
      setInspForm((prev) => ({ ...prev, perangkat_id: res.data.perangkat_id }));
      setNotice({ type: "ok", text: `Perangkat ditemukan: ${res.data.merek} ${res.data.nama_model}` });
    } catch (err) {
      setNotice({ type: "err", text: (err as Error).message });
    }
  };

const handleRegisterPerangkat = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    try {
      const res = await api.registerPerangkat(regForm);
      setInspForm((prev) => ({ ...prev, perangkat_id: res.perangkat_id }));
      setNotice({ type: "ok", text: `Perangkat berhasil didaftarkan dengan ID #${res.perangkat_id}` });
      setRegForm((prev) => ({ ...prev, serial_number: "", imei: "" }));
    } catch (err) {
      setNotice({ type: "err", text: (err as Error).message });
    }
  };

  const submitInspeksi = async (simulateRollback: boolean) => {
    setNotice(null);
    try {
      const res = await api.createInspeksi({
        ...inspForm,
        komponen,
        simulate_rollback: simulateRollback,
      });

      if (buktiFile && res.inspeksi_id) {
        const fd = new FormData();
        fd.append("inspeksi_id", String(res.inspeksi_id));
        fd.append("jenis_media", "FOTO");
        fd.append("file", buktiFile);
        await api.uploadBukti(fd);
      }

      setNotice({
        type: "ok",
        text: res.kode_sertifikat
          ? `Inspeksi #${res.inspeksi_id} berhasil di-COMMIT. Sertifikat: ${res.kode_sertifikat}`
          : `Inspeksi #${res.inspeksi_id} berhasil disimpan sebagai DRAFT.`,
      });
      if (res.kode_sertifikat) setKodeSertifikat(res.kode_sertifikat);
      loadDashboard();
    } catch (err) {
      setNotice({ type: "err", text: (err as Error).message });
    }
  };

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setSertifikatData(null);
    try {
      const res = await api.verifyCertificate(kodeSertifikat);
      setSertifikatData(res.data);
    } catch (err) {
      setNotice({ type: "err", text: (err as Error).message });
    }
  };

  const loadAudit = async () => {
    try {
      const res = await api.auditLogs();
      setAuditLogs(res.data);
    } catch (err) {
      setNotice({ type: "err", text: (err as Error).message });
    }
  };

  const total = inspeksiList.length;
  const finalCount = inspeksiList.filter((x) => x.status_laporan === "FINAL").length;
  const draftCount = inspeksiList.filter((x) => x.status_laporan === "DRAFT").length;
  const cancelledCount = inspeksiList.filter((x) => x.status_laporan === "DIBATALKAN").length;

  const pageInfo: Record<Tab, { title: string; description: string }> = {
    dashboard: { title: "Inspection overview", description: "Ringkasan kondisi dan aktivitas pemeriksaan perangkat." },
    perangkat: { title: "Device registry", description: "Kelola identitas perangkat dan validasi nomor seri." },
    inspeksi: { title: "New inspection", description: "Jalankan pemeriksaan komponen dan dokumentasikan hasilnya." },
    verifikasi: { title: "Certificate verification", description: "Pastikan laporan inspeksi dapat diverifikasi." },
    audit: { title: "System activity", description: "Pantau perubahan data dan aktivitas sistem." },
  };
