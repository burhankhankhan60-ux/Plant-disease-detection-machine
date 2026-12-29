"""Persistent SQLite storage for plant disease detection history & analytics."""

from __future__ import annotations

import json
import os
import sqlite3
import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional

from PIL import Image


class HistoryDB:
    def __init__(self, db_path: str, upload_dir: str):
        self.db_path = db_path
        self.upload_dir = upload_dir
        os.makedirs(os.path.dirname(db_path), exist_ok=True)
        os.makedirs(upload_dir, exist_ok=True)
        self._init_schema()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_schema(self) -> None:
        with self._connect() as conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS detections (
                    id TEXT PRIMARY KEY,
                    created_at TEXT NOT NULL,
                    source TEXT NOT NULL DEFAULT 'upload',
                    image_file TEXT,
                    annotated_file TEXT,
                    plant TEXT NOT NULL,
                    disease TEXT NOT NULL,
                    label TEXT NOT NULL,
                    category TEXT,
                    is_healthy INTEGER NOT NULL,
                    confidence REAL NOT NULL,
                    low_confidence INTEGER NOT NULL DEFAULT 0,
                    severity_level TEXT,
                    severity_score INTEGER DEFAULT 0,
                    leaf_area_pct REAL DEFAULT 0,
                    infected_area_pct REAL DEFAULT 0,
                    region_count INTEGER DEFAULT 0,
                    regions_json TEXT,
                    top3_json TEXT,
                    treatment_json TEXT,
                    info_json TEXT,
                    notes TEXT DEFAULT ''
                )
            """)
            conn.execute("CREATE INDEX IF NOT EXISTS idx_det_created ON detections(created_at DESC)")
            conn.execute("CREATE INDEX IF NOT EXISTS idx_det_plant ON detections(plant)")
            conn.commit()

    def save_detection(
        self,
        original_img: Image.Image,
        annotated_data_url: str | None,
        result: Dict[str, Any],
        source: str = "upload",
    ) -> Dict[str, Any]:
        rec_id = uuid.uuid4().hex[:12]
        created_at = datetime.now().isoformat(timespec="seconds")

        # Save compact JPEG thumbnail of original image
        img_name = f"{rec_id}_orig.jpg"
        img_path = os.path.join(self.upload_dir, img_name)
        thumb = original_img.convert("RGB").copy()
        thumb.thumbnail((720, 720), Image.Resampling.LANCZOS)
        thumb.save(img_path, format="JPEG", quality=85, optimize=True)

        # Save annotated overlay image alongside original
        ann_name = None
        if annotated_data_url and "," in annotated_data_url:
            import base64
            ann_name = f"{rec_id}_ann.jpg"
            ann_path = os.path.join(self.upload_dir, ann_name)
            try:
                raw_b64 = annotated_data_url.split(",", 1)[1]
                with open(ann_path, "wb") as f:
                    f.write(base64.b64decode(raw_b64))
            except Exception:
                ann_name = None

        info = result.get("info", {})
        treatment = info.get("treatment", [])

        with self._connect() as conn:
            conn.execute("""
                INSERT INTO detections (
                    id, created_at, source, image_file, annotated_file,
                    plant, disease, label, category, is_healthy,
                    confidence, low_confidence, severity_level, severity_score,
                    leaf_area_pct, infected_area_pct, region_count,
                    regions_json, top3_json, treatment_json, info_json, notes
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                rec_id,
                created_at,
                source,
                img_name,
                ann_name,
                result.get("plant", "Unknown"),
                result.get("disease", "Unknown"),
                result.get("label", "Unknown"),
                info.get("category", "Unknown"),
                1 if result.get("is_healthy") else 0,
                float(result.get("confidence", 0.0)),
                1 if result.get("low_confidence") else 0,
                result.get("severity_level", "None"),
                int(result.get("severity_score", 0)),
                float(result.get("leaf_area_pct", 0.0)),
                float(result.get("infected_area_pct", 0.0)),
                int(result.get("region_count", 0)),
                json.dumps(result.get("regions", [])),
                json.dumps(result.get("top3", [])),
                json.dumps(treatment),
                json.dumps(info),
                "",
            ))
            conn.commit()

        return self.get_detection(rec_id) or {"id": rec_id, "created_at": created_at}

    def _row_to_dict(self, row: sqlite3.Row, include_full_info: bool = True) -> Dict[str, Any]:
        d = {
            "id": row["id"],
            "created_at": row["created_at"],
            "source": row["source"],
            "image_url": f"/api/history/image/{row['image_file']}" if row["image_file"] else None,
            "annotated_url": f"/api/history/image/{row['annotated_file']}" if row["annotated_file"] else None,
            "plant": row["plant"],
            "disease": row["disease"],
            "label": row["label"],
            "category": row["category"] or "Unknown",
            "is_healthy": bool(row["is_healthy"]),
            "confidence": round(float(row["confidence"]), 2),
            "low_confidence": bool(row["low_confidence"]),
            "severity_level": row["severity_level"] or "None",
            "severity_score": int(row["severity_score"] or 0),
            "leaf_area_pct": round(float(row["leaf_area_pct"] or 0), 1),
            "infected_area_pct": round(float(row["infected_area_pct"] or 0), 1),
            "region_count": int(row["region_count"] or 0),
            "regions": json.loads(row["regions_json"] or "[]"),
            "top3": json.loads(row["top3_json"] or "[]"),
            "treatment": json.loads(row["treatment_json"] or "[]"),
            "notes": row["notes"] or "",
        }
        if include_full_info:
            d["info"] = json.loads(row["info_json"] or "{}")
        return d

    def list_detections(
        self,
        search: str = "",
        plant: str = "",
        status: str = "",
        severity: str = "",
        limit: int = 100,
    ) -> List[Dict[str, Any]]:
        clauses = []
        params: List[Any] = []
        if search:
            q = f"%{search.strip().lower()}%"
            clauses.append("(LOWER(plant) LIKE ? OR LOWER(disease) LIKE ? OR LOWER(category) LIKE ? OR LOWER(notes) LIKE ?)")
            params.extend([q, q, q, q])
        if plant:
            clauses.append("LOWER(plant) = ?")
            params.append(plant.strip().lower())
        if status == "healthy":
            clauses.append("is_healthy = 1")
        elif status == "diseased":
            clauses.append("is_healthy = 0")
        if severity:
            clauses.append("LOWER(severity_level) = ?")
            params.append(severity.strip().lower())

        where = ("WHERE " + " AND ".join(clauses)) if clauses else ""
        sql = f"SELECT * FROM detections {where} ORDER BY created_at DESC LIMIT ?"
        params.append(min(max(1, limit), 500))
        with self._connect() as conn:
            rows = conn.execute(sql, params).fetchall()
        return [self._row_to_dict(r, include_full_info=True) for r in rows]

    def get_detection(self, rec_id: str) -> Optional[Dict[str, Any]]:
        with self._connect() as conn:
            row = conn.execute("SELECT * FROM detections WHERE id = ?", (rec_id,)).fetchone()
        return self._row_to_dict(row, include_full_info=True) if row else None

    def update_notes(self, rec_id: str, notes: str) -> bool:
        with self._connect() as conn:
            cur = conn.execute("UPDATE detections SET notes = ? WHERE id = ?", (notes[:1000], rec_id))
            conn.commit()
            return cur.rowcount > 0

    def delete_detection(self, rec_id: str) -> bool:
        with self._connect() as conn:
            row = conn.execute("SELECT image_file, annotated_file FROM detections WHERE id = ?", (rec_id,)).fetchone()
            if not row:
                return False
            for fn in (row["image_file"], row["annotated_file"]):
                if fn:
                    p = os.path.join(self.upload_dir, fn)
                    if os.path.isfile(p):
                        try:
                            os.remove(p)
                        except OSError:
                            pass
            conn.execute("DELETE FROM detections WHERE id = ?", (rec_id,))
            conn.commit()
            return True

    def clear_all(self) -> int:
        with self._connect() as conn:
            rows = conn.execute("SELECT image_file, annotated_file FROM detections").fetchall()
            count = len(rows)
            for row in rows:
                for fn in (row["image_file"], row["annotated_file"]):
                    if fn:
                        p = os.path.join(self.upload_dir, fn)
                        if os.path.isfile(p):
                            try:
                                os.remove(p)
                            except OSError:
                                pass
            conn.execute("DELETE FROM detections")
            conn.commit()
            return count

    def analytics(self) -> Dict[str, Any]:
        with self._connect() as conn:
            rows = conn.execute("SELECT * FROM detections ORDER BY created_at DESC").fetchall()

        total = len(rows)
        healthy = sum(1 for r in rows if r["is_healthy"])
        diseased = total - healthy
        low_conf = sum(1 for r in rows if r["low_confidence"])
        camera_scans = sum(1 for r in rows if r["source"] == "camera")

        avg_conf = round(sum(float(r["confidence"]) for r in rows) / total, 1) if total else 0.0
        diseased_rows = [r for r in rows if not r["is_healthy"]]
        avg_infected_pct = (
            round(sum(float(r["infected_area_pct"] or 0) for r in diseased_rows) / len(diseased_rows), 1)
            if diseased_rows else 0.0
        )

        by_crop: Dict[str, int] = {}
        by_disease: Dict[str, int] = {}
        by_severity: Dict[str, int] = {"None": 0, "Minimal": 0, "Mild": 0, "Moderate": 0, "Severe": 0}
        by_category: Dict[str, int] = {}

        for r in rows:
            p = r["plant"]
            by_crop[p] = by_crop.get(p, 0) + 1
            if not r["is_healthy"]:
                key = f"{r['plant']} — {r['disease']}"
                by_disease[key] = by_disease.get(key, 0) + 1
            sev = r["severity_level"] or ("None" if r["is_healthy"] else "Mild")
            by_severity[sev] = by_severity.get(sev, 0) + 1
            cat = r["category"] or "Unknown"
            by_category[cat] = by_category.get(cat, 0) + 1

        health_score = round((healthy / total) * 100.0, 1) if total else 100.0

        return {
            "total_scans": total,
            "healthy_count": healthy,
            "diseased_count": diseased,
            "low_confidence_count": low_conf,
            "camera_scans": camera_scans,
            "avg_confidence": avg_conf,
            "avg_infected_area_pct": avg_infected_pct,
            "health_score": health_score,
            "by_crop": sorted([{"name": k, "count": v} for k, v in by_crop.items()], key=lambda x: x["count"], reverse=True),
            "top_diseases": sorted([{"name": k, "count": v} for k, v in by_disease.items()], key=lambda x: x["count"], reverse=True)[:6],
            "by_severity": by_severity,
            "by_category": sorted([{"name": k, "count": v} for k, v in by_category.items()], key=lambda x: x["count"], reverse=True),
            "recent": [self._row_to_dict(r, include_full_info=False) for r in rows[:6]],
        }
