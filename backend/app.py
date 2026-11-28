"""CekElektronik (ElectroCheck) Flask REST API connected to Oracle 21c XE."""

import hashlib
import os
from pathlib import Path

import oracledb
from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.utils import secure_filename

from db import get_connection, rows_to_dicts

app = Flask(__name__)
CORS(app)

UPLOAD_DIR = Path(os.getenv("UPLOAD_FOLDER", "uploads"))
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


@app.get("/api/health")
def health_check():
    """Verify API and Oracle Database connectivity."""
    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT 1 AS ok FROM dual")
                row = cur.fetchone()
        return jsonify({"status": "ok", "database": "connected", "check": row[0]}), 200
    except Exception as exc:
        return jsonify({"status": "error", "database": "disconnected", "detail": str(exc)}), 500

@app.get("/api/models")
def list_models():
    """Return all factory reference models."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT model_id, kategori, merek, nama_model, cpu_chipset,
                       ram_gb, storage_gb, kapasitas_baterai_mah,
                       ukuran_layar_inci, harga_pasar_dasar
                FROM master_model
                ORDER BY merek, nama_model
                """
            )
            return jsonify({"data": rows_to_dicts(cur)}), 200


@app.get("/api/perangkat/cek")
def check_serial_number():
    """Validate device serial number or IMEI against registered units and factory model."""
    serial_number = (request.args.get("serial_number") or "").strip()
    if not serial_number:
        return jsonify({"error": "Parameter serial_number wajib diisi"}), 400

    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT p.perangkat_id, p.serial_number, p.imei, p.tahun_produksi,
                       p.status_registrasi, m.model_id, m.kategori, m.merek,
                       m.nama_model, m.cpu_chipset, m.ram_gb, m.storage_gb,
                       m.kapasitas_baterai_mah, m.ukuran_layar_inci, m.harga_pasar_dasar
                FROM perangkat p
                JOIN master_model m ON p.model_id = m.model_id
                WHERE p.serial_number = :sn OR p.imei = :sn
                """,
                {"sn": serial_number},
            )
            rows = rows_to_dicts(cur)

    if not rows:
        return jsonify({"found": False, "message": "Perangkat belum terdaftar"}), 404
    return jsonify({"found": True, "data": rows[0]}), 200


@app.post("/api/perangkat")
def register_perangkat():
    """Register a physical device unit linked to a factory model."""
    payload = request.get_json(silent=True) or {}
    model_id = payload.get("model_id")
    serial_number = (payload.get("serial_number") or "").strip()
    imei = (payload.get("imei") or "").strip() or None
    tahun_produksi = payload.get("tahun_produksi")
    status_registrasi = payload.get("status_registrasi", "TERVERIFIKASI")

    if not model_id or not serial_number:
        return jsonify({"error": "model_id dan serial_number wajib diisi"}), 400

    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                new_id = cur.var(oracledb.NUMBER)
                cur.execute(
                    """
                    INSERT INTO perangkat (
                        model_id, serial_number, imei, tahun_produksi, status_registrasi
                    ) VALUES (
                        :model_id, :serial_number, :imei, :tahun_produksi, :status_registrasi
                    )
                    RETURNING perangkat_id INTO :new_id
                    """,
                    {
                        "model_id": int(model_id),
                        "serial_number": serial_number,
                        "imei": imei,
                        "tahun_produksi": int(tahun_produksi) if tahun_produksi else None,
                        "status_registrasi": status_registrasi,
                        "new_id": new_id,
                    },
                )
            conn.commit()
            created_id = int(new_id.getvalue()[0])
        return jsonify({"message": "Perangkat berhasil didaftarkan", "perangkat_id": created_id}), 201
    except oracledb.IntegrityError as exc:
        return jsonify({"error": "Serial number atau IMEI sudah terdaftar", "detail": str(exc)}), 409
    except Exception as exc:
        return jsonify({"error": "Gagal mendaftarkan perangkat", "detail": str(exc)}), 400

if __name__ == "__main__":
    host = os.getenv("FLASK_HOST", "0.0.0.0")
    port = int(os.getenv("FLASK_PORT", "5000"))
    debug = os.getenv("FLASK_DEBUG", "false").lower() == "true"
    app.run(host=host, port=port, debug=debug)