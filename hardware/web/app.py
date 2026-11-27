"""Flask web page: upload / capture a leaf photo and see the diagnosis.

Run from the project root:
    python -m hardware.web.app
then open  http://localhost:5000  (on the Pi: http://leafpi.local:5000
from any phone/laptop on the same Wi-Fi / hotspot).
"""

import uuid
from pathlib import Path

from flask import (Flask, jsonify, redirect, render_template, request,
                   send_from_directory, url_for)
from PIL import Image, UnidentifiedImageError

from hardware.camera import CameraError, get_camera
from hardware.io.leds import is_healthy
from hardware.state import LatestScan
from hardware.storage.logger import DiagnosisLogger

PROJECT_ROOT = Path(__file__).resolve().parents[2]
UPLOAD_DIR = PROJECT_ROOT / "data_logs" / "uploads"
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}

# model class name -> readable name for the page
DISPLAY_NAMES = {
    "Pepper__bell___Bacterial_spot": "Pepper (bell) - Bacterial spot",
    "Pepper__bell___healthy": "Pepper (bell) - Healthy",
    "Potato___Early_blight": "Potato - Early blight",
    "Potato___Late_blight": "Potato - Late blight",
    "Potato___healthy": "Potato - Healthy",
    "Tomato_Bacterial_spot": "Tomato - Bacterial spot",
    "Tomato_Early_blight": "Tomato - Early blight",
    "Tomato_Late_blight": "Tomato - Late blight",
    "Tomato_Leaf_Mold": "Tomato - Leaf mold",
    "Tomato_Septoria_leaf_spot": "Tomato - Septoria leaf spot",
    "Tomato_Spider_mites_Two_spotted_spider_mite": "Tomato - Spider mites",
    "Tomato__Target_Spot": "Tomato - Target spot",
    "Tomato__Tomato_YellowLeaf__Curl_Virus": "Tomato - Yellow leaf curl virus",
    "Tomato__Tomato_mosaic_virus": "Tomato - Mosaic virus",
    "Tomato_healthy": "Tomato - Healthy",
}


def pretty_name(class_name):
    """Readable disease name; falls back to the raw name if unknown."""
    return DISPLAY_NAMES.get(class_name, class_name.replace("_", " ").strip())


def scan_state(result):
    """'healthy', 'disease' or 'uncertain' - decides the colour of the result page."""
    if not result.get("is_confident", False):
        return "uncertain"
    return "healthy" if is_healthy(result["disease"]) else "disease"


def create_app(diagnosis=None, logger=None, upload_dir=UPLOAD_DIR, camera=None, gps=None,
               latest=None, leds=None):
    """App factory. Tests pass fake `diagnosis` / `logger` / `upload_dir` / `camera`.

    `latest` is shared with the physical button, so a button press shows up
    on the web page by itself.
    """
    app = Flask(__name__)
    app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024      # 10 MB uploads

    upload_dir = Path(upload_dir)
    upload_dir.mkdir(parents=True, exist_ok=True)

    # The model is loaded ONCE here (the slow part), not on every request.
    if diagnosis is None:
        from hardware.ai.diagnosis import Diagnosis
        diagnosis = Diagnosis()
    if logger is None:
        logger = DiagnosisLogger()
    if camera is None:
        camera = get_camera()          # Pi camera on the Pi, mock camera elsewhere

    if latest is None:
        latest = LatestScan()

    app.jinja_env.filters["pretty"] = pretty_name
    app.jinja_env.filters["state"] = scan_state

    def gps_status():
        """('fix', lat, lon) / ('searching', None, None) / ('off', None, None)."""
        if gps is None or gps.name == "no GPS":
            return "off", None, None
        fix = gps.get_fix()
        if fix:
            return "fix", fix[0], fix[1]
        return "searching", None, None

    def show_result(image_path):
        """Diagnose a photo, log it, update the LED and render the result."""
        try:
            result = diagnosis.diagnose(str(image_path))
            fix = gps.get_fix() if gps is not None else None
            latitude, longitude = fix if fix else (None, None)

            logger.log(
                result,
                image_path=Path(image_path).name,
                latitude=latitude,
                longitude=longitude,
            )

            latest.set(result, Path(image_path).name, latitude, longitude)

            if leds is not None:
                leds.show_result(result)

            return render_scan(latest.get())

        except Exception:
            if leds is not None:
                leds.error()
            raise

    def render_scan(scan):
        return render_template("result.html", r=scan["result"], scan=scan,
                               image_name=scan["image_name"])

    def home(error=None, status=200):
        return render_template("index.html", error=error, camera_name=camera.name,
                               last_id=latest.last_id), status


    @app.route("/")
    def index():
        return home()

    @app.route("/capture", methods=["POST"])
    def capture():
        """Capture a photo and diagnose it."""
        try:
            if leds is not None:
                leds.busy()

            image_path = camera.capture(upload_dir)
            return show_result(image_path)

        except CameraError as error:
            if leds is not None:
                leds.error()
            return home(error=str(error), status=503)

        except Exception:
            if leds is not None:
                leds.error()
            raise

    @app.route("/diagnose", methods=["POST"])
    def diagnose():
        """Diagnose an uploaded leaf image."""
        file = request.files.get("image")

        if file is None or file.filename == "":
            return home("Please choose a photo first.", 400)

        extension = Path(file.filename).suffix.lower()
        if extension not in ALLOWED_EXTENSIONS:
            return home("Unsupported file type. Use JPG or PNG.", 400)

        saved = upload_dir / f"{uuid.uuid4().hex}{extension}"

        try:
            if leds is not None:
                leds.busy()

            file.save(saved)
            Image.open(saved).verify()

            return show_result(saved)

        except (UnidentifiedImageError, OSError):
            saved.unlink(missing_ok=True)
            if leds is not None:
                leds.error()
            return home("That is not a valid image.", 400)

        except Exception:
            if leds is not None:
                leds.error()
            raise

    @app.route("/uploads/<name>")
    def uploads(name):
        return send_from_directory(upload_dir, name)

    @app.route("/latest")
    def latest_scan():
        """The newest scan (also the ones made with the physical button)."""
        scan = latest.get()
        if scan is None:
            return redirect(url_for("index"))
        return render_scan(scan)

    @app.route("/api/latest")
    def api_latest():
        """Tiny JSON the home page polls to notice a button press."""
        scan = latest.get()
        if scan is None:
            return jsonify(id=0)
        result = scan["result"]
        return jsonify(id=scan["id"], disease=pretty_name(result["disease"]),
                       confidence=round(float(result["confidence"]), 4),
                       state=scan_state(result), time=scan["time"])

    @app.route("/api/status")
    def api_status():
        """Live hardware status for the chips at the top of the page."""
        state, lat, lon = gps_status()
        return jsonify(camera=camera.name, gps=state, latitude=lat, longitude=lon,
                       gps_name="" if gps is None else gps.name,
                       scans=len(logger.read_all()), last_id=latest.last_id)

    @app.route("/history")
    def history():
        everything = logger.read_all()
        rows = list(reversed(everything))[:30]               # newest first
        stats = {"total": len(everything), "healthy": 0, "disease": 0, "uncertain": 0}
        for row in everything:
            confident = str(row.get("is_confident", "")).lower() == "true"
            if not confident:
                stats["uncertain"] += 1
            elif is_healthy(row["disease"]):
                stats["healthy"] += 1
            else:
                stats["disease"] += 1
        return render_template("history.html", rows=rows, stats=stats)

    return app


if __name__ == "__main__":
    # host 0.0.0.0 = reachable from other devices (phone) on the same network
    create_app().run(host="0.0.0.0", port=5000, debug=False)
