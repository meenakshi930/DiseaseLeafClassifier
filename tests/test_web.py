import io
from pathlib import Path

import pytest
from PIL import Image

from hardware.camera import CameraError
from hardware.storage.logger import DiagnosisLogger
from hardware.web.app import create_app, pretty_name

FAKE_RESULT = {
    "disease": "Tomato_Late_blight",
    "confidence": 0.93,
    "is_confident": True,
    "severity": "High",
    "treatment": ["Remove infected leaves."],
    "prevention": ["Avoid overhead watering."],
    "top_k": [{"class": "Tomato_Late_blight", "confidence": 0.93},
              {"class": "Tomato_Early_blight", "confidence": 0.04}],
}


class FakeDiagnosis:
    def __init__(self, result=FAKE_RESULT):
        self.result = result

    def diagnose(self, image):
        return self.result


class FakeCamera:
    name = "fake camera"

    def __init__(self, fail=False):
        self.fail = fail

    def capture(self, save_dir):
        if self.fail:
            raise CameraError("Camera not connected")
        path = Path(save_dir) / "captured.png"
        Image.new("RGB", (64, 64), (40, 120, 40)).save(path)
        return path


@pytest.fixture
def client(tmp_path):
    app = create_app(
        diagnosis=FakeDiagnosis(),
        logger=DiagnosisLogger(log_path=tmp_path / "log.csv"),
        upload_dir=tmp_path / "uploads",
        camera=FakeCamera(),
    )
    return app.test_client()


def png_bytes():
    buffer = io.BytesIO()
    Image.new("RGB", (64, 64), (40, 120, 40)).save(buffer, format="PNG")
    buffer.seek(0)
    return buffer


def test_home_page_loads(client):
    response = client.get("/")
    assert response.status_code == 200
    assert b"Scan a leaf" in response.data


def test_diagnose_shows_result(client):
    response = client.post("/diagnose", data={"image": (png_bytes(), "leaf.png")},
                           content_type="multipart/form-data")
    assert response.status_code == 200
    assert b"Tomato - Late blight" in response.data
    assert b"93.0%" in response.data
    assert b"Remove infected leaves." in response.data
    assert b"Low confidence" not in response.data


def test_low_confidence_warning(tmp_path):
    low = dict(FAKE_RESULT, confidence=0.4, is_confident=False)
    app = create_app(diagnosis=FakeDiagnosis(low),
                     logger=DiagnosisLogger(log_path=tmp_path / "log.csv"),
                     upload_dir=tmp_path / "uploads", camera=FakeCamera())
    response = app.test_client().post(
        "/diagnose", data={"image": (png_bytes(), "leaf.png")},
        content_type="multipart/form-data")
    assert b"Low confidence" in response.data
    # advice for an uncertain prediction must not be shown
    assert b"Remove infected leaves." not in response.data
    assert b"hidden because the model is not sure" in response.data


def test_no_file_is_rejected(client):
    response = client.post("/diagnose", data={}, content_type="multipart/form-data")
    assert response.status_code == 400
    assert b"choose a photo" in response.data


def test_wrong_extension_is_rejected(client):
    response = client.post("/diagnose", data={"image": (io.BytesIO(b"hi"), "notes.txt")},
                           content_type="multipart/form-data")
    assert response.status_code == 400


def test_fake_image_content_is_rejected(client):
    response = client.post("/diagnose", data={"image": (io.BytesIO(b"not an image"), "x.jpg")},
                           content_type="multipart/form-data")
    assert response.status_code == 400
    assert b"not a valid image" in response.data


def test_scan_is_logged_and_shown_in_history(client):
    client.post("/diagnose", data={"image": (png_bytes(), "leaf.png")},
                content_type="multipart/form-data")
    response = client.get("/history")
    assert response.status_code == 200
    assert b"Tomato - Late blight" in response.data


def test_pretty_name_known_and_unknown():
    assert pretty_name("Tomato_healthy") == "Tomato - Healthy"
    assert pretty_name("Some_new_class") == "Some new class"

def test_capture_button_takes_photo_and_shows_result(client):
    response = client.post("/capture")
    assert response.status_code == 200
    assert b"Tomato - Late blight" in response.data
    assert b"Remove infected leaves." in response.data


def test_capture_is_logged(client):
    client.post("/capture")
    assert b"Tomato - Late blight" in client.get("/history").data


def test_capture_camera_error_is_shown(tmp_path):
    app = create_app(diagnosis=FakeDiagnosis(),
                     logger=DiagnosisLogger(log_path=tmp_path / "log.csv"),
                     upload_dir=tmp_path / "uploads", camera=FakeCamera(fail=True))
    response = app.test_client().post("/capture")
    assert response.status_code == 503
    assert b"Camera not connected" in response.data


def test_home_page_has_capture_button_and_camera_name(client):
    page = client.get("/").data
    assert b"Capture and diagnose" in page
    assert b"fake camera" in page


def test_scan_logs_gps_position_when_available(tmp_path):
    from hardware.gps import FakeGps
    logger = DiagnosisLogger(tmp_path / "log.csv")
    app = create_app(diagnosis=FakeDiagnosis(), logger=logger, camera=FakeCamera(),
                     upload_dir=tmp_path, gps=FakeGps(27.5, 77.5))
    app.test_client().post("/capture")
    row = logger.read_all()[0]
    assert (row["latitude"], row["longitude"]) == ("27.5", "77.5")


# ---------- UI v3: live button press, status chips, history stats ----------

def test_api_latest_is_empty_before_first_scan(client):
    assert client.get("/api/latest").get_json() == {"id": 0}


def test_api_latest_after_scan(client):
    client.post("/capture")
    data = client.get("/api/latest").get_json()
    assert data["id"] == 1
    assert data["disease"] == "Tomato - Late blight"
    assert data["state"] == "disease"
    assert data["confidence"] == 0.93


def test_latest_redirects_home_when_nothing_scanned(client):
    response = client.get("/latest")
    assert response.status_code == 302 and response.headers["Location"].endswith("/")


def test_latest_page_shows_result_of_button_press(tmp_path):
    """The physical button writes into the shared LatestScan; the page shows it."""
    from hardware.state import LatestScan
    latest = LatestScan()
    app = create_app(diagnosis=FakeDiagnosis(),
                     logger=DiagnosisLogger(log_path=tmp_path / "log.csv"),
                     upload_dir=tmp_path / "uploads", camera=FakeCamera(), latest=latest)
    client = app.test_client()
    page = client.get("/").data
    assert b'data-last-id="0"' in page

    Image.new("RGB", (8, 8)).save(tmp_path / "uploads" / "btn.png")
    latest.set(FAKE_RESULT, "btn.png", 27.6, 77.6)                 # what DeviceRunner does
    assert client.get("/api/latest").get_json()["id"] == 1
    shown = client.get("/latest")
    assert shown.status_code == 200
    assert b"Tomato - Late blight" in shown.data
    assert b"google.com/maps?q=27.6,77.6" in shown.data


def test_api_status_reports_camera_and_gps(tmp_path):
    from hardware.gps import FakeGps, NoGps
    for gps, expected in ((FakeGps(27.5, 77.5), "fix"), (NoGps(), "off")):
        app = create_app(diagnosis=FakeDiagnosis(),
                         logger=DiagnosisLogger(log_path=tmp_path / "log.csv"),
                         upload_dir=tmp_path / "uploads", camera=FakeCamera(), gps=gps)
        data = app.test_client().get("/api/status").get_json()
        assert data["camera"] == "fake camera"
        assert data["gps"] == expected


def test_result_page_colour_follows_state(tmp_path):
    cases = [(FAKE_RESULT, "result disease"),
             (dict(FAKE_RESULT, disease="Tomato_healthy"), "result healthy"),
             (dict(FAKE_RESULT, confidence=0.3, is_confident=False), "result uncertain")]
    for result, css in cases:
        app = create_app(diagnosis=FakeDiagnosis(result),
                         logger=DiagnosisLogger(log_path=tmp_path / "log.csv"),
                         upload_dir=tmp_path / "uploads", camera=FakeCamera())
        assert css.encode() in app.test_client().post("/capture").data


def test_history_counts_healthy_disease_and_uncertain(tmp_path):
    logger = DiagnosisLogger(log_path=tmp_path / "log.csv")
    logger.log(FAKE_RESULT)
    logger.log(dict(FAKE_RESULT, disease="Potato___healthy"))
    logger.log(dict(FAKE_RESULT, confidence=0.3, is_confident=False))
    app = create_app(diagnosis=FakeDiagnosis(), logger=logger,
                     upload_dir=tmp_path / "uploads", camera=FakeCamera())
    page = app.test_client().get("/history").data.decode()
    for label, number in (("Total scans", 3), ("Healthy", 1), ("Disease", 1), ("Not sure", 1)):
        assert f"<strong>{number}</strong><span>{label}</span>" in page
