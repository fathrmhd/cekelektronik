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


if __name__ == "__main__":
    host = os.getenv("FLASK_HOST", "0.0.0.0")
    port = int(os.getenv("FLASK_PORT", "5000"))
    debug = os.getenv("FLASK_DEBUG", "false").lower() == "true"
    app.run(host=host, port=port, debug=debug)