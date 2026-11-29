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

  const statusClass = (status: string) =>
    status === "FINAL" ? "bg-emerald-50 text-emerald-700 ring-emerald-600/10"
      : status === "DRAFT" ? "bg-amber-50 text-amber-700 ring-amber-600/10"
      : "bg-slate-100 text-slate-600 ring-slate-500/10";

  return (
    <div className="min-h-screen bg-[#f4f7fc] text-slate-800">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        {/* Sidebar */}
        <aside className="hidden w-[248px] shrink-0 flex-col border-r border-slate-200/80 bg-white px-5 py-6 lg:flex">
          <div className="flex items-center gap-3 px-1">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-700 text-white shadow-lg shadow-blue-600/25">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[17px] font-extrabold tracking-tight text-slate-900">ElectroCheck</p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-400">Trust every device</p>
            </div>
          </div>

          <div className="mt-10">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Workspace</p>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setTab(item.id);
                      setNotice(null);
                      if (item.id === "audit") loadAudit();
                      if (item.id === "dashboard") loadDashboard();
                    }}
                    className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-semibold transition ${
                      active ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20" : "text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                    {item.label}
                    {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white" />}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="mt-auto">
            <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#10265a] via-[#1746a2] to-[#2676e8] p-4 text-white">
              <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-xl bg-white/15">
                <Sparkles className="h-4 w-4" />
              </div>
              <p className="text-sm font-bold">Device confidence</p>
              <p className="mt-1 text-[11px] leading-relaxed text-blue-100">Pemeriksaan terstruktur untuk keputusan perangkat yang lebih yakin.</p>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/20">
                <div className="h-full w-3/4 rounded-full bg-cyan-300" />
              </div>
              <p className="mt-2 text-[9px] font-semibold uppercase tracking-widest text-blue-100">Inspection workspace</p>
            </div>
            <p className="mt-5 px-1 text-[10px] text-slate-400">ElectroCheck · Oracle 21c XE</p>
          </div>
        </aside>

        {/* Main */}
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 px-5 py-4 backdrop-blur-xl sm:px-8">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 lg:hidden">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white"><ShieldCheck className="h-5 w-5" /></div>
                <span className="font-extrabold text-slate-900">ElectroCheck</span>
              </div>
              <div className="hidden lg:block">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Workspace / {navItems.find((x) => x.id === tab)?.label}</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-800">Good work starts with reliable data.</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`flex items-center gap-2 rounded-full border px-3 py-2 text-[11px] font-bold ${
                  dbOnline === null ? "border-amber-200 bg-amber-50 text-amber-700"
                    : dbOnline ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-rose-200 bg-rose-50 text-rose-700"
                }`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${dbOnline === null ? "bg-amber-500" : dbOnline ? "bg-emerald-500" : "bg-rose-500"}`} />
                  {dbOnline === null ? "Checking connection" : dbOnline ? "Database connected" : "Database disconnected"}
                </span>
                <div className="hidden h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 sm:flex"><Activity className="h-4 w-4" /></div>
              </div>
            </div>
            <nav className="mt-4 flex gap-1 overflow-x-auto lg:hidden">
              {navItems.map((item) => {
                const Icon = item.icon;
                return <button key={item.id} onClick={() => {
                  setTab(item.id); setNotice(null);
                  if (item.id === "audit") loadAudit();
                  if (item.id === "dashboard") loadDashboard();
                }} className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${tab === item.id ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500"}`}>
                  <Icon className="h-3.5 w-3.5" />{item.short}
                </button>;
              })}
            </nav>
          </header>

          <main className="mx-auto max-w-[1320px] px-5 py-7 sm:px-8 sm:py-9">
            <div className="mb-7">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.22em] text-blue-600">ELECTRONICS INSPECTION PLATFORM</p>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-[30px]">{pageInfo[tab].title}</h1>
              <p className="mt-1.5 text-sm text-slate-500">{pageInfo[tab].description}</p>
            </div>

            {notice && (
              <div className={`mb-6 flex items-start gap-3 rounded-xl border px-4 py-3.5 text-sm ${
                notice.type === "ok" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-800"
              }`}>
                {notice.type === "ok" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />}
                <span>{notice.text}</span>
              </div>
            )}
            
            {/* Dashboard */}
            {tab === "dashboard" && (
              <div className="space-y-6">
                <section className="relative overflow-hidden rounded-[26px] bg-[#0b1d46] px-6 py-7 text-white shadow-[0_20px_55px_rgba(18,49,112,0.18)] sm:px-8">
                  <div className="absolute -right-20 -top-28 h-72 w-72 rounded-full border border-blue-300/10" />
                  <div className="absolute -right-5 -top-16 h-56 w-56 rounded-full border border-blue-300/10" />
                  <div className="absolute bottom-[-110px] left-[38%] h-64 w-64 rounded-full bg-blue-500/20 blur-3xl" />
                  <div className="relative grid items-center gap-3 md:grid-cols-[1fr_0.9fr]">
                    <div className="z-10 max-w-lg">
                      <span className="inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-blue-300/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-blue-100">
                        <Sparkles className="h-3 w-3 text-cyan-300" /> Smart inspection workspace
                      </span>
                      <h2 className="mt-4 text-[26px] font-extrabold leading-tight tracking-tight sm:text-[34px]">
                        Know your device.<br /><span className="text-cyan-300">Trust your decision.</span>
                      </h2>
                      <p className="mt-3 max-w-md text-sm leading-relaxed text-blue-100/75">
                        Satu tempat untuk memeriksa kondisi, mencatat hasil, dan memverifikasi perangkat elektronik bekas.
                      </p>
                      <button onClick={() => { setTab("inspeksi"); setNotice(null); }} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-blue-800 shadow-lg transition hover:-translate-y-0.5">
                        Mulai inspeksi <ArrowUpRight className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="relative -my-3 md:-my-7"><DeviceArtwork /></div>
                  </div>
                </section>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    { label: "Total inspeksi", value: total, icon: ClipboardCheck, tone: "blue", note: "Data sesuai filter aktif" },
                    { label: "Sertifikat final", value: finalCount, icon: ShieldCheck, tone: "green", note: "Laporan berstatus FINAL" },
                    { label: "Menunggu finalisasi", value: draftCount, icon: Activity, tone: "amber", note: "Laporan masih DRAFT" },
                    { label: "Dibatalkan", value: cancelledCount, icon: ShieldAlert, tone: "rose", note: "Laporan dibatalkan" },
                  ].map((item) => {
                    const Icon = item.icon;
                    const tones: Record<string, string> = {
                      blue: "bg-blue-50 text-blue-600 ring-blue-100",
                      green: "bg-emerald-50 text-emerald-600 ring-emerald-100",
                      amber: "bg-amber-50 text-amber-600 ring-amber-100",
                      rose: "bg-rose-50 text-rose-600 ring-rose-100",
                    };
                    return (
                      <Panel key={item.label} className="p-5 transition hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-200/60">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-xs font-semibold text-slate-500">{item.label}</p>
                            <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">{item.value}</p>
                          </div>
                          <div className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${tones[item.tone]}`}><Icon className="h-5 w-5" /></div>
                        </div>
                        <p className="mt-3 text-[10px] text-slate-400">{item.note}</p>
                      </Panel>
                    );
                  })}
                </div>

                <Panel className="overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
                    <div>
                      <h2 className="font-bold text-slate-900">Inspection records</h2>
                      <p className="mt-1 text-xs text-slate-500">Ringkasan inspeksi perangkat dari database.</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); loadDashboard(e.target.value); }} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-600 outline-none focus:border-blue-400">
                        <option value="">Semua status</option><option value="FINAL">FINAL</option><option value="DRAFT">DRAFT</option><option value="DIBATALKAN">DIBATALKAN</option>
                      </select>
                      <button onClick={() => loadDashboard()} className={secondaryButton}><RotateCcw className="h-3.5 w-3.5" /><span className="hidden sm:inline">Refresh</span></button>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[830px] text-left text-sm">
                      <thead className="bg-slate-50/80 text-[10px] uppercase tracking-wider text-slate-400">
                        <tr>{["ID", "Perangkat", "Serial number", "Skor", "Estimasi harga", "Status", "Aksi"].map((h) => <th key={h} className="px-5 py-3.5 font-bold">{h}</th>)}</tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {inspeksiList.map((row) => (
                          <tr key={row.inspeksi_id} className="transition hover:bg-blue-50/40">
                            <td className="px-5 py-4 font-mono text-xs text-slate-400">#{row.inspeksi_id}</td>
                            <td className="px-5 py-4"><p className="font-bold text-slate-800">{row.merek} {row.nama_model}</p><p className="mt-1 text-[10px] text-slate-400">{row.kategori}</p></td>
                            <td className="px-5 py-4 font-mono text-xs text-slate-500">{row.serial_number}</td>
                            <td className="px-5 py-4 font-bold text-slate-700">{row.skor_kesehatan ?? "—"}{row.skor_kesehatan != null ? "/100" : ""}</td>
                            <td className="px-5 py-4 text-xs font-semibold text-slate-600">{formatIdr(row.estimasi_harga_wajar)}</td>
                            <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ${statusClass(row.status_laporan)}`}>{row.status_laporan}</span></td>
                            <td className="px-5 py-4">{row.status_laporan === "DRAFT" && row.skor_kesehatan != null && <button onClick={async () => { try { const res = await api.issueCertificate(row.inspeksi_id); setKodeSertifikat(res.kode_sertifikat); setNotice({ type: "ok", text: `Sertifikat diterbitkan: ${res.kode_sertifikat}` }); loadDashboard(); } catch (err) { setNotice({ type: "err", text: (err as Error).message }); } }} className="rounded-lg bg-blue-50 px-3 py-2 text-[10px] font-bold text-blue-700 transition hover:bg-blue-100">Terbitkan QR</button>}</td>
                          </tr>
                        ))}
                        {inspeksiList.length === 0 && <tr><td colSpan={7} className="px-5 py-14 text-center"><div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400"><ClipboardCheck className="h-5 w-5" /></div><p className="mt-3 text-sm font-semibold text-slate-600">Belum ada data inspeksi</p><p className="mt-1 text-xs text-slate-400">Data akan tampil setelah pemeriksaan tersimpan.</p></td></tr>}
                      </tbody>
                    </table>
                  </div>
                </Panel>
              </div>
            )}
