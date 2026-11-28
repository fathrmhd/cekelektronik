-- ============================================================================
-- CekElektronik (ElectroCheck) - Tahap 4: Seeder Data Uji (>= 1.000 Baris)
-- DBeaver-Compatible:
--   - Blok PL/SQL diakhiri '/' dan bebas baris kosong di dalamnya agar tidak terpecah.
--   - Jalankan seluruh file dengan Execute Script (Alt+X), atau jalankan per blok
--     dengan Ctrl+Enter (cursor di dalam DECLARE ... END;, lalu pada query SELECT).
-- Mengisi 5 master_model, 1.000 perangkat, dan 1.000 inspeksi untuk uji performa.
-- ============================================================================

DECLARE
    TYPE t_id_tab    IS TABLE OF NUMBER INDEX BY PLS_INTEGER;
    TYPE t_kat_tab   IS TABLE OF VARCHAR2(20) INDEX BY PLS_INTEGER;
    TYPE t_harga_tab IS TABLE OF NUMBER INDEX BY PLS_INTEGER;
    v_model_ids    t_id_tab;
    v_model_kat    t_kat_tab;
    v_model_harga  t_harga_tab;
    v_model_count  NUMBER;
    v_perangkat_id NUMBER;
    v_idx          PLS_INTEGER;
    v_sn           VARCHAR2(64);
    v_imei         VARCHAR2(20);
    v_skor         NUMBER(5,2);
    v_status       VARCHAR2(20);
BEGIN
    SELECT COUNT(*) INTO v_model_count FROM master_model;
    IF v_model_count = 0 THEN
        INSERT INTO master_model (kategori, merek, nama_model, cpu_chipset, ram_gb, storage_gb, kapasitas_baterai_mah, ukuran_layar_inci, harga_pasar_dasar)
        VALUES ('LAPTOP', 'Lenovo', 'ThinkPad X1 Carbon Gen 10', 'Intel Core i7-1260P', 16, 512, 5700, 14.00, 14500000);
        INSERT INTO master_model (kategori, merek, nama_model, cpu_chipset, ram_gb, storage_gb, kapasitas_baterai_mah, ukuran_layar_inci, harga_pasar_dasar)
        VALUES ('LAPTOP', 'Apple', 'MacBook Air M2', 'Apple M2', 8, 256, 5260, 13.60, 13800000);
        INSERT INTO master_model (kategori, merek, nama_model, cpu_chipset, ram_gb, storage_gb, kapasitas_baterai_mah, ukuran_layar_inci, harga_pasar_dasar)
        VALUES ('LAPTOP', 'ASUS', 'ROG Zephyrus G14', 'AMD Ryzen 9 7940HS', 16, 1024, 7600, 14.00, 19500000);
        INSERT INTO master_model (kategori, merek, nama_model, cpu_chipset, ram_gb, storage_gb, kapasitas_baterai_mah, ukuran_layar_inci, harga_pasar_dasar)
        VALUES ('SMARTPHONE', 'Apple', 'iPhone 14 Pro', 'Apple A16 Bionic', 6, 256, 3200, 6.10, 13200000);
        INSERT INTO master_model (kategori, merek, nama_model, cpu_chipset, ram_gb, storage_gb, kapasitas_baterai_mah, ukuran_layar_inci, harga_pasar_dasar)
        VALUES ('SMARTPHONE', 'Samsung', 'Galaxy S23 Ultra', 'Snapdragon 8 Gen 2', 12, 256, 5000, 6.80, 12900000);
    END IF;
    SELECT model_id, kategori, harga_pasar_dasar
    BULK COLLECT INTO v_model_ids, v_model_kat, v_model_harga
    FROM master_model
    ORDER BY model_id;
    FOR i IN 1..1000 LOOP
        v_idx := MOD(i - 1, v_model_ids.COUNT) + 1;
        v_sn  := 'SN-EC-' || TO_CHAR(SYSTIMESTAMP, 'YYYYMMDDHH24MISS') || '-' || LPAD(i, 4, '0');
        -- Beri IMEI hanya untuk unit smartphone (laptop tidak punya IMEI)
        IF v_model_kat(v_idx) = 'SMARTPHONE' AND MOD(i, 2) = 0 THEN
            v_imei := '35' || LPAD(TO_CHAR(1000000000000 + i), 13, '0');
        ELSE
            v_imei := NULL;
        END IF;
        INSERT INTO perangkat (
            model_id,
            serial_number,
            imei,
            tahun_produksi,
            status_registrasi
        ) VALUES (
            v_model_ids(v_idx),
            v_sn,
            v_imei,
            2021 + MOD(i, 5),
            CASE WHEN MOD(i, 20) = 0 THEN 'TIDAK_COCOK' ELSE 'TERVERIFIKASI' END
        )
        RETURNING perangkat_id INTO v_perangkat_id;
        v_skor := 60 + MOD(i * 7, 41);
        IF MOD(i, 10) = 0 THEN
            v_status := 'DIBATALKAN';
        ELSIF MOD(i, 3) = 0 THEN
            v_status := 'DRAFT';
        ELSE
            v_status := 'FINAL';
        END IF;
        INSERT INTO inspeksi (
            perangkat_id,
            nama_pemeriksa,
            tanggal_inspeksi,
            skor_kesehatan,
            estimasi_harga_wajar,
            status_laporan,
            catatan_umum
        ) VALUES (
            v_perangkat_id,
            'Teknisi-' || LPAD(MOD(i, 15) + 1, 2, '0'),
            SYSTIMESTAMP - NUMTODSINTERVAL(MOD(i, 90), 'DAY'),
            v_skor,
            ROUND(v_model_harga(v_idx) * (0.30 + 0.70 * (v_skor / 100)), 2),
            v_status,
            'Data uji otomatis #' || i
        );
    END LOOP;
    COMMIT;
END;
/

-- Verifikasi jumlah baris setelah seeding (Ctrl+Enter)
SELECT
    (SELECT COUNT(*) FROM master_model) AS total_model,
    (SELECT COUNT(*) FROM perangkat)    AS total_perangkat,
    (SELECT COUNT(*) FROM inspeksi)     AS total_inspeksi
FROM dual;
