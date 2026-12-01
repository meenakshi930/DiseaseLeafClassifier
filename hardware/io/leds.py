"""Status light: ONE RGB LED shows the result at a glance.

    green  = leaf is healthy
    red    = disease found (model is confident)
    yellow = model not sure / error -> retake the photo   (red + green mixed)

The RGB LED object is passed in (dependency injection), so the same code runs
on the Raspberry Pi (gpiozero.RGBLED), on the laptop (FakeRgbLed) and in tests.
The LED object only needs: .color = (r, g, b) with values 0..1, and .off().
"""

import time

# (red, green, blue) brightness 0..1. Yellow is red + a little green; if it
# looks too green or too orange on your LED, tune the middle number.
COLOUR_VALUES = {
    "green": (0, 1, 0),
    "red": (1, 0, 0),
    "yellow": (1, 0.5, 0),
}


def is_healthy(disease_name):
    """True for class names like 'Tomato_healthy' / 'Potato___healthy'."""
    return str(disease_name).lower().endswith("healthy")


def colour_for_result(result):
    """Which colour to show for a diagnosis dict: 'green', 'red' or 'yellow'."""
    if not result.get("is_confident", False):
        return "yellow"                      # not sure -> never say healthy/diseased
    return "green" if is_healthy(result["disease"]) else "red"


class StatusLeds:
    COLOURS = tuple(COLOUR_VALUES)

    def __init__(self, rgb, sleep=time.sleep):
        self._rgb = rgb
        self._sleep = sleep                  # replaced in tests so they run fast

    def all_off(self):
        self._rgb.off()

    def show(self, colour):
        """Show one colour (everything else goes off)."""
        if colour not in COLOUR_VALUES:
            raise ValueError(f"Unknown LED colour '{colour}'")
        self._rgb.color = COLOUR_VALUES[colour]

    def show_result(self, result):
        colour = colour_for_result(result)
        self.show(colour)
        return colour

    def busy(self):
        """Yellow on while the photo is being taken and analysed."""
        self.show("yellow")

    def error(self, blinks=3, delay=0.2):
        """Blink yellow: something went wrong (camera error etc.)."""
        self.all_off()
        for _ in range(blinks):
            self.show("yellow")
            self._sleep(delay)
            self.all_off()
            self._sleep(delay)

    def self_test(self, delay=0.3):
        """Show each colour in turn. Use it to check the wiring."""
        for colour in self.COLOURS:
            self.show(colour)
            self._sleep(delay)
        self.all_off()
