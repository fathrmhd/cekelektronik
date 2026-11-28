-- ============================================================================
-- CekElektronik (ElectroCheck) - Tahap 6: Demo Transaksi Atomik (COMMIT & ROLLBACK)
-- DBeaver-Compatible:
--   - Setiap blok PL/SQL bebas baris kosong di dalamnya dan diakhiri '/'.
-- ============================================================================

-- ============================================================================
-- SKENARIO A: TRANSAKSI SUKSES (COMMIT)
-- Menyimpan inspeksi + 5 komponen (total bobot 100%) + bukti + skor + sertifikat
-- ============================================================================
DECLARE
    v_perangkat_id    NUMBER;
    v_inspeksi_id     NUMBER;
    v_detail_layar_id NUMBER;
    v_kode_sertifikat VARCHAR2(40);
BEGIN
    SELECT MIN(perangkat_id) INTO v_perangkat_id FROM perangkat;
    INSERT INTO inspeksi (perangkat_id, nama_pemeriksa, catatan_umum)
    VALUES (v_perangkat_id, 'Teknisi Demo Commit', 'Pengecekan unit lengkap untuk demo COMMIT')
    RETURNING inspeksi_id INTO v_inspeksi_id;
    INSERT INTO detail_komponen (inspeksi_id, nama_komponen, kondisi, skor_komponen, bobot_persen, catatan_teknis)
    VALUES (v_inspeksi_id, 'LAYAR', 'BAIK', 95, 25, 'Tidak ada dead pixel')
    RETURNING detail_id INTO v_detail_layar_id;
    INSERT INTO detail_komponen (inspeksi_id, nama_komponen, kondisi, skor_komponen, bobot_persen, catatan_teknis)
    VALUES (v_inspeksi_id, 'BATERAI', 'MINOR', 82, 25, 'Battery health 82%');
    INSERT INTO detail_komponen (inspeksi_id, nama_komponen, kondisi, skor_komponen, bobot_persen, catatan_teknis)
    VALUES (v_inspeksi_id, 'PORT', 'BAIK', 100, 15, 'Semua port USB-C & audio normal');
    INSERT INTO detail_komponen (inspeksi_id, nama_komponen, kondisi, skor_komponen, bobot_persen, catatan_teknis)
    VALUES (v_inspeksi_id, 'SENSOR', 'BAIK', 96, 15, 'Kamera, mic, fingerprint normal');
    INSERT INTO detail_komponen (inspeksi_id, nama_komponen, kondisi, skor_komponen, bobot_persen, catatan_teknis)
    VALUES (v_inspeksi_id, 'STRESS_TEST', 'BAIK', 90, 20, 'Suhu stabil di bawah 78C');
    INSERT INTO bukti (inspeksi_id, detail_id, jenis_media, file_path, checksum_sha256)
    VALUES (v_inspeksi_id, v_detail_layar_id, 'FOTO', '/uploads/demo/layar_ok.jpg', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    sp_hitung_skor_inspeksi(v_inspeksi_id);
    sp_terbitkan_sertifikat(v_inspeksi_id, v_kode_sertifikat);
    COMMIT;
END;
/

-- Cek hasil Skenario A melalui View Publik
SELECT * FROM v_laporan_sertifikat ORDER BY diterbitkan_pada DESC FETCH FIRST 5 ROWS ONLY;


-- ============================================================================
-- SKENARIO B: TRANSAKSI GAGAL VALIDASI (ROLLBACK ATOMIK)
-- ============================================================================
DECLARE
    v_perangkat_id NUMBER;
    v_inspeksi_id  NUMBER;
BEGIN
    SELECT MIN(perangkat_id) INTO v_perangkat_id FROM perangkat;
    INSERT INTO inspeksi (perangkat_id, nama_pemeriksa, catatan_umum)
    VALUES (v_perangkat_id, 'Teknisi Demo Rollback', 'Seharusnya tidak tersimpan di DB')
    RETURNING inspeksi_id INTO v_inspeksi_id;
    INSERT INTO detail_komponen (inspeksi_id, nama_komponen, kondisi, skor_komponen, bobot_persen)
    VALUES (v_inspeksi_id, 'LAYAR', 'BAIK', 90, 30);
    INSERT INTO detail_komponen (inspeksi_id, nama_komponen, kondisi, skor_komponen, bobot_persen)
    VALUES (v_inspeksi_id, 'BATERAI', 'BAIK', 85, 30);
    -- Akan gagal dengan ORA-20002 karena total bobot = 60% (< 100%)
    sp_hitung_skor_inspeksi(v_inspeksi_id);
    COMMIT;
EXCEPTION
    WHEN OTHERS THEN
        ROLLBACK;
        sp_catat_audit(
            p_nama_tabel => 'INSPEKSI',
            p_record_id  => NVL(v_inspeksi_id, 0),
            p_aksi       => 'DELETE',
            p_keterangan => 'Demo ROLLBACK berhasil: ' || SQLERRM
        );
END;
/

-- Verifikasi Skenario B: Query di bawah HARUS mengembalikan 0 baris 
SELECT * FROM inspeksi WHERE nama_pemeriksa = 'Teknisi Demo Rollback';


-- ============================================================================
-- SKENARIO C: UJI TRIGGER PROTEKSI LAPORAN FINAL
-- Mencoba mengubah skor pada inspeksi yang sudah FINAL -> diblokir & dicatat di audit_log
-- ============================================================================
UPDATE inspeksi
SET skor_kesehatan = 99.99
WHERE status_laporan = 'FINAL'
  AND ROWNUM = 1;

-- Verifikasi hasil blokir trigger di tabel AUDIT_LOG 
SELECT audit_id, nama_tabel, record_id, aksi, nilai_lama, nilai_baru, keterangan, waktu_aksi
FROM audit_log
ORDER BY audit_id DESC
FETCH FIRST 10 ROWS ONLY;
