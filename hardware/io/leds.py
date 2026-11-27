"""Status light: one RGB LED indicates the leaf diagnosis."""

import time

COLOUR_VALUES = {
    "green": (0, 1, 0),
    "red": (1, 0, 0),
    "yellow": (1, 0.5, 0),
}


def is_healthy(disease_name):
    return str(disease_name).lower().endswith("healthy")


def colour_for_result(result):
    if not result.get("is_confident", False):
        return "yellow"

    disease = result.get("disease", "")

    if is_healthy(disease):
        return "green"

    if str(result.get("severity", "")).lower() == "medium":
        return "yellow"

    return "red"

class StatusLeds:
    COLOURS = tuple(COLOUR_VALUES)

    def __init__(self, rgb, sleep=time.sleep):
        self._rgb = rgb
        self._sleep = sleep

    def all_off(self):
        self._rgb.off()

    def show(self, colour):
        if colour not in COLOUR_VALUES:
            raise ValueError(f"Unknown LED colour '{colour}'")
        self._rgb.color = COLOUR_VALUES[colour]

    def show_result(self, result):
        colour = colour_for_result(result)
        self.show(colour)
        return colour

    def busy(self):
        self.show("yellow")

    def error(self, blinks=3, delay=0.2):
        self.all_off()
        for _ in range(blinks):
            self.show("yellow")
            self._sleep(delay)
            self.all_off()
            self._sleep(delay)

    def self_test(self, delay=0.3):
        for colour in self.COLOURS:
            self.show(colour)
            self._sleep(delay)
        self.all_off()
