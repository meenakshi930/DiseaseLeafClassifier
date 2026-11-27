
"""Start the Leaf Disease Detector.

    python main.py                    # Web page on port 5000
    python main.py --camera mock      # Use sample photos
    python main.py --once             # Take one photo and exit
    python main.py --device           # RGB LED + GPS + web page

Open http://localhost:5000 on the Pi.
"""

import argparse
import socket

from hardware.camera import CameraError, get_camera
from hardware.gps import get_gps
from hardware.web.app import UPLOAD_DIR, create_app


def local_ip():
    """Best guess of this computer's network address."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("10.255.255.255", 1))
            return s.getsockname()[0]
    except OSError:
        return "localhost"


def run_once(camera):
    from hardware.ai.diagnosis import Diagnosis
    from hardware.storage.logger import DiagnosisLogger

    photo = camera.capture(UPLOAD_DIR)
    result = Diagnosis().diagnose(str(photo))
    DiagnosisLogger().log(result, image_path=photo.name)

    print(f"Photo      : {photo}")
    print(f"Disease    : {result['disease']}")
    print(f"Confidence : {result['confidence'] * 100:.1f}%")
    print(f"Severity   : {result['severity']}")

    if not result["is_confident"]:
        print("Note       : low confidence, retake the photo")


def main():
    parser = argparse.ArgumentParser(description="Leaf Disease Detector")

    parser.add_argument(
        "--camera",
        default=None,
        choices=["auto", "mock", "pi"],
        help="Camera selection (default: auto)",
    )
    parser.add_argument("--port", type=int, default=5000)
    parser.add_argument(
        "--once",
        action="store_true",
        help="Take one photo, print the result and exit",
    )
    parser.add_argument(
        "--device",
        action="store_true",
        help="Enable RGB LED hardware with web scanning",
    )
    parser.add_argument(
        "--io",
        default=None,
        choices=["auto", "real", "fake"],
        help="RGB LED: real GPIO or fake (default: auto)",
    )
    parser.add_argument(
        "--gps",
        default="auto",
        choices=["auto", "real", "fake", "none"],
        help="GPS selection",
    )

    args = parser.parse_args()

    camera = get_camera(args.camera)
    print(f"Camera: {camera.name}")

    if args.once:
        try:
            run_once(camera)
        except CameraError as error:
            raise SystemExit(f"Camera error: {error}")
        return

    gps = get_gps(args.gps)
    print(f"GPS   : {gps.name}")

    from hardware.ai.diagnosis import Diagnosis
    from hardware.device import LockedDiagnosis
    from hardware.io import create_io
    from hardware.storage.logger import DiagnosisLogger
    from hardware.state import LatestScan

    diagnosis = LockedDiagnosis(Diagnosis())
    logger = DiagnosisLogger()
    latest = LatestScan()

    leds = None

    if args.device:
        _, leds = create_io(args.io)
        leds.self_test()
        print("RGB LED ready: web scanning controls the status colours.")

    app = create_app(
        diagnosis=diagnosis,
        logger=logger,
        camera=camera,
        gps=gps,
        latest=latest,
        leds=leds,
    )

    print(f"Open on this computer : http://localhost:{args.port}")
    print(f"Open on your network   : http://{local_ip()}:{args.port}")

    app.run(host="0.0.0.0", port=args.port, debug=False)


if __name__ == "__main__":
    main()
