-- ============================================================================
-- CekElektronik (ElectroCheck) - Tahap 3: PL/SQL Functions, Procedures & Triggers
-- ============================================================================

-- 1. Helper Autonomous Transaction untuk Audit Log
-- Penting: agar log tetap tersimpan meskipun trigger melakukan RAISE_APPLICATION_ERROR
CREATE OR REPLACE PROCEDURE sp_catat_audit (
    p_nama_tabel IN VARCHAR2,
    p_record_id  IN NUMBER,
    p_aksi       IN VARCHAR2,
    p_nilai_lama IN VARCHAR2 DEFAULT NULL,
    p_nilai_baru IN VARCHAR2 DEFAULT NULL,
    p_keterangan IN VARCHAR2 DEFAULT NULL
) AS
    PRAGMA AUTONOMOUS_TRANSACTION;
BEGIN
    INSERT INTO audit_log (
        nama_tabel,
        record_id,
        aksi,
        nilai_lama,
        nilai_baru,
        keterangan
    ) VALUES (
        p_nama_tabel,
        p_record_id,
        p_aksi,
        SUBSTR(p_nilai_lama, 1, 500),
        SUBSTR(p_nilai_baru, 1, 500),
        SUBSTR(p_keterangan, 1, 300)
    );
    COMMIT;
END sp_catat_audit;
/

-- 2. Function Estimasi Harga Wajar Pasar berdasarkan Skor Kesehatan
CREATE OR REPLACE FUNCTION fn_hitung_estimasi_harga (
    p_harga_dasar    IN NUMBER,
    p_skor_kesehatan IN NUMBER
) RETURN NUMBER AS
    v_faktor NUMBER(8,4);
BEGIN
    IF p_harga_dasar IS NULL OR p_skor_kesehatan IS NULL THEN
        RETURN NULL;
    END IF;
    -- Faktor depresiasi kondisi: 30% nilai dasar + 70% proporsional skor kesehatan
    v_faktor := 0.30 + (0.70 * (p_skor_kesehatan / 100));
    RETURN ROUND(p_harga_dasar * v_faktor, 2);
END fn_hitung_estimasi_harga;
/

-- 3. Stored Procedure Kalkulasi Skor Kesehatan & Estimasi Harga Inspeksi
CREATE OR REPLACE PROCEDURE sp_hitung_skor_inspeksi (
    p_inspeksi_id IN NUMBER
) AS
    v_total_bobot     NUMBER(10,2);
    v_skor_tertimbang NUMBER(10,2);
    v_harga_dasar     NUMBER(12,2);
    v_estimasi_harga  NUMBER(12,2);
    v_status_laporan  VARCHAR2(20);
BEGIN
    SELECT i.status_laporan, m.harga_pasar_dasar
    INTO v_status_laporan, v_harga_dasar
    FROM inspeksi i
    JOIN perangkat p    ON i.perangkat_id = p.perangkat_id
    JOIN master_model m ON p.model_id = m.model_id
    WHERE i.inspeksi_id = p_inspeksi_id;
    IF v_status_laporan = 'FINAL' THEN
        RAISE_APPLICATION_ERROR(-20001, 'Inspeksi berstatus FINAL tidak dapat dihitung ulang.');
    END IF;
    SELECT
        NVL(SUM(bobot_persen), 0),
        NVL(ROUND(SUM(skor_komponen * bobot_persen) / NULLIF(SUM(bobot_persen), 0), 2), 0)
    INTO v_total_bobot, v_skor_tertimbang
    FROM detail_komponen
    WHERE inspeksi_id = p_inspeksi_id;
    IF v_total_bobot <> 100 THEN
        RAISE_APPLICATION_ERROR(-20002, 'Total bobot komponen harus tepat 100%. Saat ini: ' || v_total_bobot || '%');
    END IF;
    v_estimasi_harga := fn_hitung_estimasi_harga(v_harga_dasar, v_skor_tertimbang);
    UPDATE inspeksi
    SET
        skor_kesehatan       = v_skor_tertimbang,
        estimasi_harga_wajar = v_estimasi_harga,
        updated_at           = SYSTIMESTAMP
    WHERE inspeksi_id = p_inspeksi_id;
END sp_hitung_skor_inspeksi;
/

-- 4. Stored Procedure Penerbitan Sertifikat Digital & QR Hash
CREATE OR REPLACE PROCEDURE sp_terbitkan_sertifikat (
    p_inspeksi_id     IN  NUMBER,
    p_kode_sertifikat OUT VARCHAR2
) AS
    v_skor            NUMBER(5,2);
    v_harga           NUMBER(12,2);
    v_status          VARCHAR2(20);
    v_serial_number   VARCHAR2(64);
    v_payload         VARCHAR2(500);
    v_hash            VARCHAR2(64);
BEGIN
    SELECT i.skor_kesehatan, i.estimasi_harga_wajar, i.status_laporan, p.serial_number
    INTO v_skor, v_harga, v_status, v_serial_number
    FROM inspeksi i
    JOIN perangkat p ON i.perangkat_id = p.perangkat_id
    WHERE i.inspeksi_id = p_inspeksi_id;
    IF v_status = 'DIBATALKAN' THEN
        RAISE_APPLICATION_ERROR(-20004, 'Tidak dapat menerbitkan sertifikat untuk inspeksi yang DIBATALKAN.');
    END IF;
    IF v_skor IS NULL OR v_harga IS NULL THEN
        RAISE_APPLICATION_ERROR(-20005, 'Jalankan sp_hitung_skor_inspeksi terlebih dahulu sebelum menerbitkan sertifikat.');
    END IF;
    p_kode_sertifikat := 'EC-' || TO_CHAR(SYSTIMESTAMP, 'YYYY') || '-' || LPAD(p_inspeksi_id, 6, '0');
    v_payload := p_kode_sertifikat || '|' || v_serial_number || '|' || TO_CHAR(v_skor) || '|' || TO_CHAR(v_harga);
    SELECT LOWER(RAWTOHEX(STANDARD_HASH(v_payload, 'SHA256')))
    INTO v_hash
    FROM dual;
    IF v_status = 'DRAFT' THEN
        UPDATE inspeksi
        SET status_laporan = 'FINAL',
            updated_at     = SYSTIMESTAMP
        WHERE inspeksi_id = p_inspeksi_id;
    END IF;
    INSERT INTO sertifikat (
        inspeksi_id,
        kode_sertifikat,
        qr_payload_hash,
        status_sertifikat
    ) VALUES (
        p_inspeksi_id,
        p_kode_sertifikat,
        v_hash,
        'AKTIF'
    );
END sp_terbitkan_sertifikat;
/

-- 5. Trigger Proteksi & Audit pada Tabel INSPEKSI
CREATE OR REPLACE TRIGGER trg_inspeksi_proteksi_final
BEFORE UPDATE OR DELETE ON inspeksi
FOR EACH ROW
BEGIN
    IF :OLD.status_laporan = 'FINAL' THEN
        IF DELETING THEN
            sp_catat_audit(
                p_nama_tabel => 'INSPEKSI',
                p_record_id  => :OLD.inspeksi_id,
                p_aksi       => 'BLOCKED_DELETE',
                p_nilai_lama => 'status=FINAL;skor=' || :OLD.skor_kesehatan,
                p_keterangan => 'Percobaan penghapusan laporan FINAL diblokir oleh trigger'
            );
            RAISE_APPLICATION_ERROR(-20001, 'Laporan inspeksi berstatus FINAL tidak boleh dihapus.');
        ELSIF UPDATING THEN
            sp_catat_audit(
                p_nama_tabel => 'INSPEKSI',
                p_record_id  => :OLD.inspeksi_id,
                p_aksi       => 'BLOCKED_UPDATE',
                p_nilai_lama => 'status=FINAL;skor=' || :OLD.skor_kesehatan || ';harga=' || :OLD.estimasi_harga_wajar,
                p_nilai_baru => 'status=' || :NEW.status_laporan || ';skor=' || :NEW.skor_kesehatan || ';harga=' || :NEW.estimasi_harga_wajar,
                p_keterangan => 'Percobaan modifikasi laporan FINAL diblokir oleh trigger'
            );
            RAISE_APPLICATION_ERROR(-20001, 'Laporan inspeksi berstatus FINAL sudah dikunci dan tidak boleh diubah.');
        END IF;
    END IF;
    IF UPDATING THEN
        :NEW.updated_at := SYSTIMESTAMP;
        IF NVL(:OLD.status_laporan, '-') <> NVL(:NEW.status_laporan, '-') THEN
            sp_catat_audit(
                p_nama_tabel => 'INSPEKSI',
                p_record_id  => :OLD.inspeksi_id,
                p_aksi       => 'UPDATE',
                p_nilai_lama => 'status=' || :OLD.status_laporan,
                p_nilai_baru => 'status=' || :NEW.status_laporan,
                p_keterangan => 'Perubahan status laporan inspeksi'
            );
        END IF;
    END IF;
END trg_inspeksi_proteksi_final;
/

-- 6. Trigger Proteksi Anti-Manipulasi pada Tabel SERTIFIKAT
CREATE OR REPLACE TRIGGER trg_sertifikat_proteksi
BEFORE UPDATE OR DELETE ON sertifikat
FOR EACH ROW
BEGIN
    IF DELETING THEN
        sp_catat_audit(
            p_nama_tabel => 'SERTIFIKAT',
            p_record_id  => :OLD.sertifikat_id,
            p_aksi       => 'BLOCKED_DELETE',
            p_nilai_lama => 'kode=' || :OLD.kode_sertifikat || ';status=' || :OLD.status_sertifikat,
            p_keterangan => 'Percobaan penghapusan sertifikat diblokir oleh trigger'
        );
        RAISE_APPLICATION_ERROR(-20003, 'Sertifikat digital tidak boleh dihapus.');
    ELSIF UPDATING THEN
        IF :NEW.kode_sertifikat <> :OLD.kode_sertifikat
           OR :NEW.qr_payload_hash <> :OLD.qr_payload_hash
           OR :NEW.inspeksi_id <> :OLD.inspeksi_id THEN
            sp_catat_audit(
                p_nama_tabel => 'SERTIFIKAT',
                p_record_id  => :OLD.sertifikat_id,
                p_aksi       => 'BLOCKED_UPDATE',
                p_nilai_lama => 'kode=' || :OLD.kode_sertifikat || ';hash=' || :OLD.qr_payload_hash,
                p_nilai_baru => 'kode=' || :NEW.kode_sertifikat || ';hash=' || :NEW.qr_payload_hash,
                p_keterangan => 'Percobaan manipulasi hash/kode sertifikat diblokir oleh trigger'
            );
            RAISE_APPLICATION_ERROR(-20003, 'Kode dan hash QR sertifikat bersifat permanen dan tidak boleh diubah.');
        ELSIF :OLD.status_sertifikat <> :NEW.status_sertifikat THEN
            sp_catat_audit(
                p_nama_tabel => 'SERTIFIKAT',
                p_record_id  => :OLD.sertifikat_id,
                p_aksi       => 'UPDATE',
                p_nilai_lama => 'status=' || :OLD.status_sertifikat,
                p_nilai_baru => 'status=' || :NEW.status_sertifikat,
                p_keterangan => 'Perubahan status sertifikat'
            );
        END IF;
    END IF;
END trg_sertifikat_proteksi;
/
