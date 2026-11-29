const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

export interface MasterModel {
  model_id: number;
  kategori: "LAPTOP" | "SMARTPHONE";
  merek: string;
  nama_model: string;
  cpu_chipset: string;
  ram_gb: number;
  storage_gb: number;
  kapasitas_baterai_mah: number | null;
  ukuran_layar_inci: number | null;
  harga_pasar_dasar: number;
}
