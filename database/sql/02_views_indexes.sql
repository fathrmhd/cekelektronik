-- ============================================================================
-- CekElektronik (ElectroCheck) - Tahap 2: Non-Unique Indexes & Views
-- DBeaver-Compatible: Jalankan seluruh script dengan Execute Script (Alt+X)
-- ============================================================================

-- 1. Non-Unique Indexes untuk Optimasi Pencarian & Join
-- Catatan: Kolom serial_number, imei, kode_sertifikat sudah memiliki UNIQUE index
-- otomatis dari constraint UNIQUE. Index di bawah mempercepat FK join & filter.
CREATE INDEX idx_perangkat_model_id    ON perangkat(model_id);
CREATE INDEX idx_inspeksi_perangkat_id ON inspeksi(perangkat_id);
CREATE INDEX idx_inspeksi_tanggal      ON inspeksi(tanggal_inspeksi);
CREATE INDEX idx_inspeksi_status       ON inspeksi(status_laporan);

-- 2. View Publik Sertifikat (Tanpa Kolom Sensitif seperti nama_pemeriksa / file_path)
CREATE OR REPLACE VIEW v_laporan_sertifikat AS
SELECT
    s.kode_sertifikat,
    s.status_sertifikat,
    s.diterbitkan_pada,
    s.qr_payload_hash,
    i.inspeksi_id,
    i.tanggal_inspeksi,
    i.skor_kesehatan,
    i.estimasi_harga_wajar,
    i.status_laporan,
    p.serial_number,
    p.imei,
    p.tahun_produksi,
    p.status_registrasi,
    m.kategori,
    m.merek,
    m.nama_model,
    m.cpu_chipset,
    m.ram_gb,
    m.storage_gb,
    m.harga_pasar_dasar
FROM sertifikat s
JOIN inspeksi i     ON s.inspeksi_id = i.inspeksi_id
JOIN perangkat p    ON i.perangkat_id = p.perangkat_id
JOIN master_model m ON p.model_id = m.model_id;

-- 3. View Ringkasan Sesi Inspeksi untuk Dashboard Backend
CREATE OR REPLACE VIEW v_ringkasan_inspeksi AS
SELECT
    i.inspeksi_id,
    i.tanggal_inspeksi,
    i.status_laporan,
    i.skor_kesehatan,
    i.estimasi_harga_wajar,
    p.perangkat_id,
    p.serial_number,
    m.kategori,
    m.merek,
    m.nama_model,
    COUNT(dk.detail_id) AS jumlah_komponen_diuji
FROM inspeksi i
JOIN perangkat p          ON i.perangkat_id = p.perangkat_id
JOIN master_model m       ON p.model_id = m.model_id
LEFT JOIN detail_komponen dk ON dk.inspeksi_id = i.inspeksi_id
GROUP BY
    i.inspeksi_id,
    i.tanggal_inspeksi,
    i.status_laporan,
    i.skor_kesehatan,
    i.estimasi_harga_wajar,
    p.perangkat_id,
    p.serial_number,
    m.kategori,
    m.merek,
    m.nama_model;
