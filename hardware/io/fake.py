"""Fake button and RGB LED for the laptop and for tests (no GPIO needed)."""


class FakeRgbLed:
    """Stands in for gpiozero.RGBLED. .color is (r, g, b), each 0..1."""

    def __init__(self):
        self.color = (0, 0, 0)

    def off(self):
        self.color = (0, 0, 0)

    @property
    def is_lit(self):
        return any(self.color)


class FakeButton:
    """Call .press() to simulate someone pressing the physical button."""

    def __init__(self):
        self.when_pressed = None

    def press(self):
        if self.when_pressed is not None:
            self.when_pressed()
