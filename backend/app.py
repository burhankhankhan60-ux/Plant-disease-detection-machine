"""PlantGuard AI — Flask Backend API.

Provides:
- Accurate plant species & disease classification (fixes baked-in preprocessing bug)
- Optional Test-Time Augmentation (TTA) for improved robustness
- True multi-scale Grad-CAM++ + adaptive lesion segmentation & bounding-box localization
- Full 10-field clinical disease knowledge base & crop taxonomy
- Persistent SQLite detection history & dashboard analytics
- Safe static serving for frontend assets & sample test images
"""

from __future__ import annotations

import base64
import io
import json
import os
import sys
import time
from typing import Any, Dict, List, Optional, Tuple

# Keep TensorFlow single-threaded on small free-tier cloud instances.
os.environ.setdefault("TF_ENABLE_ONEDNN_OPTS", "0")
os.environ.setdefault("TF_NUM_INTRAOP_THREADS", "1")
os.environ.setdefault("TF_NUM_INTEROP_THREADS", "1")
os.environ.setdefault("OMP_NUM_THREADS", "1")

import numpy as np
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from PIL import Image, ImageOps, UnidentifiedImageError

# Ensure sibling imports work whether run from project root or backend/
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(BASE_DIR)
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

# Guard against read-only ~/.keras inside restricted environments
if "KERAS_HOME" not in os.environ:
    local_keras = os.path.join(PROJECT_DIR, ".keras_cache")
    try:
        os.makedirs(local_keras, exist_ok=True)
    except OSError:
        pass

from database import HistoryDB
from disease_info import all_diseases, get_info, parse_class_label
from localization import DiseaseLocalizer

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024  # 10 MB max upload
CORS(app)

FRONTEND_DIR = os.path.join(PROJECT_DIR, "frontend")
SAMPLE_DIR = os.path.join(PROJECT_DIR, "sample_images")
MODEL_PATH = os.path.join(PROJECT_DIR, "model", "plant_model.keras")
TFLITE_MODEL_PATH = os.path.join(PROJECT_DIR, "model", "plant_model.tflite")
CLASS_PATH = os.path.join(PROJECT_DIR, "model", "class_names.json")
METRICS_PATH = os.path.join(PROJECT_DIR, "model", "metrics.json")
DB_PATH = os.path.join(BASE_DIR, "history.db")
HISTORY_UPLOAD_DIR = os.path.join(BASE_DIR, "uploads", "history")
if os.environ.get("VERCEL"):
    DB_PATH = os.path.join("/tmp", "plantguard_history.db")
    HISTORY_UPLOAD_DIR = os.path.join("/tmp", "plantguard_history")
CONFIDENCE_THRESHOLD = 0.60

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}

history_db = HistoryDB(DB_PATH, HISTORY_UPLOAD_DIR)

model = None
localizer: Optional[DiseaseLocalizer] = None
class_names: List[str] = []
model_error: Optional[str] = None
model_meta: Dict[str, Any] = {}


class LiteKerasModel:
    """Small TensorFlow Lite inference adapter matching the Keras .predict contract."""

    def __init__(self, model_path: str) -> None:
        try:
            from tflite_runtime.interpreter import Interpreter
        except ImportError as exc:
            raise RuntimeError("tflite-runtime is required for lightweight inference.") from exc

        self.interpreter = Interpreter(model_path=model_path)
        self.interpreter.allocate_tensors()
        self.input_details = self.interpreter.get_input_details()
        self.output_details = self.interpreter.get_output_details()
        self.input_shape = tuple(self.input_details[0]["shape"])
        self.output_shape = tuple(self.output_details[0]["shape"])

    def predict(self, batch: np.ndarray, verbose: int = 0) -> np.ndarray:
        del verbose
        input_data = np.asarray(batch, dtype=self.input_details[0]["dtype"])
        self.interpreter.set_tensor(self.input_details[0]["index"], input_data)
        self.interpreter.invoke()
        return np.asarray(self.interpreter.get_tensor(self.output_details[0]["index"]))


def load_ai_model() -> None:
    global model, localizer, class_names, model_error, model_meta
    try:
        if not os.path.isfile(CLASS_PATH):
            raise FileNotFoundError(f"Class label file not found at {CLASS_PATH}")

        lite_error = None
        if os.path.isfile(TFLITE_MODEL_PATH):
            try:
                model = LiteKerasModel(TFLITE_MODEL_PATH)
            except RuntimeError as exc:
                lite_error = exc

        if model is None:
            if not os.path.isfile(MODEL_PATH):
                raise FileNotFoundError(
                    f"Trained model not found at {MODEL_PATH}"
                    + (f" ({lite_error})" if lite_error else "")
                )
            from tensorflow.keras.models import load_model
            model = load_model(MODEL_PATH)
        with open(CLASS_PATH, "r", encoding="utf-8") as f:
            class_names = json.load(f)

        if int(model.output_shape[-1]) != len(class_names):
            raise ValueError(
                f"Model output count ({model.output_shape[-1]}) does not match class_names ({len(class_names)})."
            )

        input_h = int(model.input_shape[1] or 224)
        input_w = int(model.input_shape[2] or 224)
        localizer = DiseaseLocalizer(model, input_size=(input_h, input_w), model_path=TFLITE_MODEL_PATH)

        crops = sorted({parse_class_label(c)[0] for c in class_names})
        model_meta = {
            "architecture": "MobileNetV2 (TensorFlow Lite)" if isinstance(model, LiteKerasModel) else "MobileNetV2 (Transfer Learning)",
            "input_size": [input_h, input_w],
            "classes": len(class_names),
            "crops": crops,
            "internal_preprocessing": localizer.has_internal_prep,
            "gradcam_ready": localizer.grad_model is not None,
            "localization_engine": "Multi-scale Grad-CAM++ + Adaptive Lesion Segmentation",
        }
        model_error = None
        print(f"Model loaded! Classes: {len(class_names)} | Internal prep: {localizer.has_internal_prep} | Grad-CAM: {localizer.grad_model is not None}")
    except Exception as e:
        model = None
        localizer = None
        model_error = str(e)
        print("Model loading error:", e)


load_ai_model()


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _load_image_from_request() -> Tuple[Optional[Image.Image], str, Optional[str]]:
    """Extract and validate PIL image from multipart upload or base64 JSON payload."""
    source = "upload"

    if request.files and "image" in request.files:
        file = request.files["image"]
        if not file or not file.filename:
            return None, source, "Please select an image file."
        ext = os.path.splitext(file.filename.lower())[1]
        if ext and ext not in ALLOWED_EXTENSIONS:
            return None, source, "Unsupported file format. Upload a JPG, PNG, WEBP, or BMP image."
        raw_bytes = file.read()
        source = request.form.get("source", "upload")
    else:
        payload = request.get_json(silent=True) or {}
        b64_data = payload.get("image_base64")
        if not b64_data:
            return None, source, "Please upload a leaf image or capture one from the camera."
        source = payload.get("source", "camera")
        try:
            if "," in b64_data:
                b64_data = b64_data.split(",", 1)[1]
            raw_bytes = base64.b64decode(b64_data)
        except Exception:
            return None, source, "Invalid camera image data. Please capture again."

    if len(raw_bytes) == 0:
        return None, source, "The uploaded file is empty."
    if len(raw_bytes) > 10 * 1024 * 1024:
        return None, source, "Image is larger than 10 MB. Please upload a smaller image."

    try:
        img = Image.open(io.BytesIO(raw_bytes))
        img = ImageOps.exif_transpose(img).convert("RGB")
    except (UnidentifiedImageError, OSError):
        return None, source, "Could not read this file as a valid image. Please try another JPG or PNG photo."

    if img.width < 32 or img.height < 32:
        return None, source, "Image resolution is too small. Please upload a clearer close-up photo."

    if source not in ("upload", "camera", "sample"):
        source = "upload"
    return img, source, None


def _assess_image_quality(img: Image.Image) -> Optional[str]:
    """Quick brightness/sharpness check to warn users about poor photos."""
    small = img.resize((160, 160), Image.Resampling.BILINEAR)
    arr = np.array(small, dtype=np.float32)
    gray = 0.299 * arr[..., 0] + 0.587 * arr[..., 1] + 0.114 * arr[..., 2]
    mean_b = float(np.mean(gray))
    std_b = float(np.std(gray))
    if mean_b < 28:
        return "Image looks very dark. Retake in bright natural daylight for better accuracy."
    if mean_b > 240:
        return "Image looks overexposed. Avoid harsh flash or direct glare on the leaf."
    if std_b < 14:
        return "Image has very low contrast. Focus closely on a single leaf against a simple background."
    return None


def _predict_with_optional_tta(img: Image.Image, use_tta: bool = True) -> np.ndarray:
    """Run model inference on properly preprocessed image, optionally averaging 3 TTA views."""
    assert localizer is not None and model is not None
    size = localizer.input_size

    views: List[Image.Image] = [img.resize(size, Image.Resampling.BILINEAR)]
    if use_tta:
        # Horizontal flip
        views.append(ImageOps.mirror(views[0]))
        # Gentle 88% center crop to handle slightly zoomed-out leaves
        w, h = img.size
        dx = int(w * 0.06)
        dy = int(h * 0.06)
        if w - 2 * dx > 40 and h - 2 * dy > 40:
            crop = img.crop((dx, dy, w - dx, h - dy)).resize(size, Image.Resampling.BILINEAR)
            views.append(crop)

    batch = np.stack([localizer.preprocess_for_model(np.array(v, dtype=np.float32)) for v in views], axis=0)
    preds = model.predict(batch, verbose=0)
    if len(views) == 1:
        return preds[0]
    # Weight original view highest for faithful consistency with exact framing
    weights = np.array([0.50, 0.25, 0.25][: len(views)], dtype=np.float32)
    weights /= weights.sum()
    return np.sum(preds * weights[:, None], axis=0)


# ---------------------------------------------------------------------------
# Error Handlers
# ---------------------------------------------------------------------------

@app.errorhandler(413)
def too_large(_err):
    return jsonify({"success": False, "error": "Image is larger than 10 MB. Please upload a smaller image."}), 413


# ---------------------------------------------------------------------------
# Frontend & Sample Static Routes
# ---------------------------------------------------------------------------

@app.route("/")
def home():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.route("/css/<path:filename>")
def serve_css(filename):
    return send_from_directory(os.path.join(FRONTEND_DIR, "css"), filename)


@app.route("/js/<path:filename>")
def serve_js(filename):
    return send_from_directory(os.path.join(FRONTEND_DIR, "js"), filename)


@app.route("/sample_images/<path:filename>")
def serve_sample_image(filename):
    return send_from_directory(SAMPLE_DIR, filename)


# ---------------------------------------------------------------------------
# Core AI API Routes
# ---------------------------------------------------------------------------

@app.route("/api/health")
def health():
    return jsonify({
        "status": "ok",
        "model_loaded": model is not None,
        "classes": len(class_names),
        "error": model_error,
        **model_meta,
    })


@app.route("/api/metrics")
def metrics():
    try:
        with open(METRICS_PATH, "r", encoding="utf-8") as f:
            data = json.load(f)
        # Enrich with dataset distribution counts if present
        data.setdefault("architecture", model_meta.get("architecture", "MobileNetV2"))
        data.setdefault("localization_engine", model_meta.get("localization_engine"))
        data.setdefault("internal_preprocessing", model_meta.get("internal_preprocessing", True))
        return jsonify(data)
    except FileNotFoundError:
        return jsonify({"success": False, "error": "Training metrics are not available yet."}), 404


@app.route("/api/diseases")
def diseases():
    return jsonify(all_diseases(class_names))


@app.route("/api/taxonomy")
def taxonomy():
    if not class_names:
        return jsonify({}), 200
    result: Dict[str, List[Dict[str, Any]]] = {}
    for label in class_names:
        plant, disease, is_healthy = parse_class_label(label)
        result.setdefault(plant, []).append({
            "label": label,
            "disease": disease,
            "is_healthy": is_healthy,
            "info": get_info(label),
        })
    # Sort diseases neatly (Healthy last within each crop)
    for plant in result:
        result[plant].sort(key=lambda x: (x["is_healthy"], x["disease"]))
    return jsonify(result)


@app.route("/api/samples")
def samples():
    if not os.path.isdir(SAMPLE_DIR):
        return jsonify([])
    items = []
    for fn in sorted(os.listdir(SAMPLE_DIR)):
        if not fn.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
            continue
        raw_label = os.path.splitext(fn)[0]
        plant, disease, is_healthy = parse_class_label(raw_label)
        items.append({
            "filename": fn,
            "url": f"/sample_images/{fn}",
            "label": raw_label,
            "plant": plant,
            "disease": disease,
            "is_healthy": is_healthy,
        })
    return jsonify(items)


@app.route("/api/predict", methods=["POST"])
def predict():
    if model is None or localizer is None:
        return jsonify({
            "success": False,
            "error": model_error or "Model is not loaded yet. Train or place plant_model.keras in model/.",
        }), 500

    img, source, err = _load_image_from_request()
    if err or img is None:
        return jsonify({"success": False, "error": err or "Invalid image."}), 400

    t0 = time.perf_counter()

    # Optional request flags
    if request.is_json:
        payload = request.get_json(silent=True) or {}
        use_tta = bool(payload.get("tta", True))
        save_history = bool(payload.get("save_history", True))
    else:
        use_tta = request.form.get("tta", "true").lower() not in ("false", "0", "no")
        save_history = request.form.get("save_history", "true").lower() not in ("false", "0", "no")

    quality_warning = _assess_image_quality(img)

    try:
        predictions = _predict_with_optional_tta(img, use_tta=use_tta)
        predicted_index = int(np.argmax(predictions))
        confidence = float(predictions[predicted_index])
        label = class_names[predicted_index]
        plant, disease, is_healthy = parse_class_label(label)
        is_uncertain = confidence < CONFIDENCE_THRESHOLD or quality_warning is not None

        if is_uncertain:
            plant = "Unknown"
            disease = "Unable to identify"
            is_healthy = False
            info = {
                "name": "Uncertain prediction",
                "description": "The model confidence is too low to identify this image reliably.",
                "category": "Unknown",
                "symptoms": [],
                "causes": [],
                "prevention": [],
                "treatment": [],
                "care": [],
            }
        else:
            info = get_info(label)
            if is_healthy:
                disease = "No disease detected"

        # Top-3 differential predictions (with clean parsed names!)
        top_indices = np.argsort(predictions)[::-1][:3]
        top3 = []
        secondary_alerts = []
        for rank_i, idx_np in enumerate(top_indices):
            idx = int(idx_np)
            lbl = class_names[idx]
            p_name, d_name, p_healthy = parse_class_label(lbl)
            prob_pct = round(float(predictions[idx]) * 100.0, 2)
            entry = {
                "label": lbl,
                "plant": p_name,
                "disease": d_name,
                "is_healthy": p_healthy,
                "confidence": prob_pct,
            }
            top3.append(entry)
            if not is_uncertain and rank_i > 0 and not p_healthy and prob_pct >= 12.0:
                secondary_alerts.append(entry)

        # Real AI localization & lesion segmentation (Grad-CAM++ + CV)
        if is_uncertain:
            localization = {
                "regions": [],
                "region_count": 0,
                "leaf_area_pct": 0.0,
                "infected_area_pct": 0.0,
                "severity_level": "Unknown",
                "severity_score": 0,
                "localization_method": "No localization performed for uncertain predictions",
                "heatmap_overlay": None,
                "segmentation_overlay": None,
                "annotated_image": None,
                "image_width": img.width,
                "image_height": img.height,
            }
        else:
            localization = localizer.analyze_image(
                original_img=img,
                class_idx=predicted_index,
                disease_name=disease,
                confidence_pct=round(confidence * 100.0, 2),
                is_healthy=is_healthy,
            )

        # Dynamic clinical severity text incorporating measured leaf infection area
        if is_uncertain:
            severity_summary = "Unknown — confidence is below the reliability threshold"
        elif is_healthy:
            severity_summary = "None — leaf appears healthy"
        else:
            severity_summary = (
                f"{localization['severity_level']} "
                f"({localization['infected_area_pct']}% of visible leaf area affected, "
                f"clinical baseline: {info.get('default_severity', 'Moderate')})"
            )

        elapsed_ms = int(round((time.perf_counter() - t0) * 1000))

        response_data: Dict[str, Any] = {
            "success": True,
            "source": source,
            "plant": plant,
            "disease": disease,
            "label": label,
            "category": info.get("category", "Unknown"),
            "is_healthy": is_healthy,
            "is_uncertain": is_uncertain,
            "display_status": (
                "UNCERTAIN"
                if is_uncertain
                else ("HEALTHY LEAF" if is_healthy else "DISEASE DETECTED")
            ),
            "confidence": round(confidence * 100.0, 2),
            "low_confidence": confidence < CONFIDENCE_THRESHOLD,
            "quality_warning": quality_warning,
            "tta_used": use_tta,
            "inference_ms": elapsed_ms,
            "top3": top3,
            "secondary_alerts": secondary_alerts,
            "info": info,
            "severity_summary": severity_summary,
            **localization,
        }

        # Persist to SQLite detection history
        if save_history:
            saved_rec = history_db.save_detection(
                original_img=img,
                annotated_data_url=localization.get("annotated_image"),
                result=response_data,
                source=source,
            )
            response_data["history_id"] = saved_rec.get("id")
            response_data["created_at"] = saved_rec.get("created_at")

        return jsonify(response_data)

    except Exception as e:
        print("Prediction error:", e)
        return jsonify({"success": False, "error": f"Analysis failed: {str(e)}"}), 500


# ---------------------------------------------------------------------------
# History & Dashboard Analytics API Routes
# ---------------------------------------------------------------------------

@app.route("/api/history", methods=["GET"])
def list_history():
    items = history_db.list_detections(
        search=request.args.get("q", ""),
        plant=request.args.get("plant", ""),
        status=request.args.get("status", ""),
        severity=request.args.get("severity", ""),
        limit=int(request.args.get("limit", 100)),
    )
    return jsonify({"success": True, "items": items, "count": len(items)})


@app.route("/api/history/<rec_id>", methods=["GET"])
def get_history_item(rec_id: str):
    item = history_db.get_detection(rec_id)
    if not item:
        return jsonify({"success": False, "error": "Detection record not found."}), 404
    return jsonify({"success": True, "item": item})


@app.route("/api/history/<rec_id>/notes", methods=["PATCH", "POST"])
def update_history_notes(rec_id: str):
    payload = request.get_json(silent=True) or {}
    notes = str(payload.get("notes", ""))
    if not history_db.update_notes(rec_id, notes):
        return jsonify({"success": False, "error": "Detection record not found."}), 404
    return jsonify({"success": True})


@app.route("/api/history/<rec_id>", methods=["DELETE"])
def delete_history_item(rec_id: str):
    if not history_db.delete_detection(rec_id):
        return jsonify({"success": False, "error": "Detection record not found."}), 404
    return jsonify({"success": True})


@app.route("/api/history", methods=["DELETE"])
def clear_history():
    deleted = history_db.clear_all()
    return jsonify({"success": True, "deleted": deleted})


@app.route("/api/history/image/<path:filename>")
def serve_history_image(filename):
    return send_from_directory(HISTORY_UPLOAD_DIR, filename)


@app.route("/api/analytics")
def analytics():
    data = history_db.analytics()
    data["model_loaded"] = model is not None
    data["model_classes"] = len(class_names)
    data["crops_supported"] = model_meta.get("crops", [])
    return jsonify(data)


if __name__ == "__main__":
    app.run(
        debug=os.environ.get("FLASK_DEBUG", "0") == "1",
        host="0.0.0.0",
        port=int(os.environ.get("PORT", "5000")),
        threaded=True,
    )
