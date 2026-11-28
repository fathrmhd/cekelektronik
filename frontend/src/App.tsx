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
