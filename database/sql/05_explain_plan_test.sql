-- ============================================================================
-- CekElektronik (ElectroCheck) - Tahap 5: Pengujian Index & EXPLAIN PLAN
-- DBeaver-Compatible:
--   - Jalankan per blok/per statement dengan Ctrl+Enter agar hasil LANGKAH 4
--     (sebelum index) dan LANGKAH 7 (sesudah index) bisa di-screenshot terpisah.
--   - Untuk blok PL/SQL LANGKAH 1, letakkan cursor di dalam BEGIN ... END;.
-- Prasyarat: Jalankan database/sql/04_seed_1000_rows.sql terlebih dahulu (>= 1.000 baris)
-- ============================================================================

-- LANGKAH 1: Pastikan statistik tabel terbaru agar optimizer akurat (Ctrl+Enter pada blok ini)
BEGIN
    DBMS_STATS.GATHER_TABLE_STATS(USER, 'MASTER_MODEL');
    DBMS_STATS.GATHER_TABLE_STATS(USER, 'PERANGKAT');
    DBMS_STATS.GATHER_TABLE_STATS(USER, 'INSPEKSI');
END;
/

-- ============================================================================
-- PENGUJIAN SEBELUM INDEX (TABLE ACCESS FULL)
-- ============================================================================

-- LANGKAH 2: Hapus seluruh index non-unique target sementara (Ctrl+Enter per baris)
-- Semua index ini dibuat kembali pada LANGKAH 5.
DROP INDEX idx_perangkat_model_id;
DROP INDEX idx_inspeksi_perangkat_id;
DROP INDEX idx_inspeksi_tanggal;
DROP INDEX idx_inspeksi_status;

-- LANGKAH 3: Tangkap EXPLAIN PLAN sebelum index dibuat (Ctrl+Enter)
-- Filter tanggal membuat query selektif (~1% baris) sehingga efek index terlihat.
EXPLAIN PLAN FOR
SELECT
    p.perangkat_id,
    p.serial_number,
    i.inspeksi_id,
    i.skor_kesehatan,
    i.status_laporan
FROM perangkat p
JOIN inspeksi i ON i.perangkat_id = p.perangkat_id
WHERE p.model_id = 1
  AND i.tanggal_inspeksi >= TRUNC(SYSTIMESTAMP) - 1
  AND i.tanggal_inspeksi <  TRUNC(SYSTIMESTAMP);

-- LANGKAH 4: Tampilkan hasil EXPLAIN PLAN SEBELUM index (Ctrl+Enter & screenshot hasilnya)
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY);

-- ============================================================================
-- PENGUJIAN SESUDAH INDEX (INDEX RANGE SCAN)
-- ============================================================================

-- LANGKAH 5: Buat kembali seluruh non-unique index pada kolom pencarian/join (Ctrl+Enter per baris)
CREATE INDEX idx_perangkat_model_id    ON perangkat(model_id);
CREATE INDEX idx_inspeksi_perangkat_id ON inspeksi(perangkat_id);
CREATE INDEX idx_inspeksi_tanggal      ON inspeksi(tanggal_inspeksi);
CREATE INDEX idx_inspeksi_status       ON inspeksi(status_laporan);

-- LANGKAH 6: Tangkap ulang EXPLAIN PLAN setelah index dibuat (Ctrl+Enter)
EXPLAIN PLAN FOR
SELECT
    p.perangkat_id,
    p.serial_number,
    i.inspeksi_id,
    i.skor_kesehatan,
    i.status_laporan
FROM perangkat p
JOIN inspeksi i ON i.perangkat_id = p.perangkat_id
WHERE p.model_id = 1
  AND i.tanggal_inspeksi >= TRUNC(SYSTIMESTAMP) - 1
  AND i.tanggal_inspeksi <  TRUNC(SYSTIMESTAMP);

-- LANGKAH 7: Tampilkan hasil EXPLAIN PLAN SESUDAH index (Ctrl+Enter & screenshot hasilnya)
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY);
