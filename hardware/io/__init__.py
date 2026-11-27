"""Button and one RGB status LED on Raspberry Pi GPIO."""

import os
from pathlib import Path

from hardware.io.fake import FakeButton, FakeRgbLed
from hardware.io.leds import COLOUR_VALUES, StatusLeds, colour_for_result, is_healthy

BUTTON_PIN = 17
RED_PIN = 22
GREEN_PIN = 27
BLUE_PIN = 23

__all__ = [
    "BUTTON_PIN", "RED_PIN", "GREEN_PIN", "BLUE_PIN",
    "COLOUR_VALUES", "StatusLeds", "FakeButton", "FakeRgbLed",
    "colour_for_result", "is_healthy", "on_raspberry_pi", "create_io",
]


def on_raspberry_pi():
    model = Path("/proc/device-tree/model")
    try:
        return "raspberry pi" in model.read_text(errors="ignore").lower()
    except OSError:
        return False


def _real_io():
    from gpiozero import RGBLED

    common_anode = os.environ.get("LEAF_RGB", "cathode").lower() == "anode"
    rgb = RGBLED(
        red=RED_PIN,
        green=GREEN_PIN,
        blue=BLUE_PIN,
        active_high=not common_anode,
        pwm=True,
    )
    return None, StatusLeds(rgb)


def _fake_io():
    return FakeButton(), StatusLeds(FakeRgbLed())

def create_io(kind=None):
    kind = (kind or os.environ.get("LEAF_IO", "auto")).lower()

    if kind == "fake":
        return _fake_io()
    if kind == "real":
        return _real_io()
    if kind == "auto":
        if on_raspberry_pi():
            try:
                return _real_io()
            except ImportError:
                pass
        return _fake_io()

    raise ValueError(f"Unknown io '{kind}'. Use 'auto', 'real' or 'fake'.")
