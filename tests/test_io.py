import pytest

from hardware.io import COLOUR_VALUES, FakeButton, FakeRgbLed, StatusLeds, create_io, colour_for_result, is_healthy


def make_leds():
    rgb = FakeRgbLed()
    leds = StatusLeds(rgb, sleep=lambda s: None)   # no real waiting
    return leds, rgb


def result(disease, confident=True):
    return {"disease": disease, "confidence": 0.9, "is_confident": confident}


def test_is_healthy():
    assert is_healthy("Tomato_healthy")
    assert is_healthy("Potato___healthy")
    assert is_healthy("Pepper__bell___healthy")
    assert not is_healthy("Tomato_Late_blight")


def test_colour_green_for_healthy():
    assert colour_for_result(result("Tomato_healthy")) == "green"


def test_colour_red_for_disease():
    assert colour_for_result(result("Tomato_Late_blight")) == "red"


def test_colour_yellow_when_not_confident_even_if_healthy():
    assert colour_for_result(result("Tomato_healthy", confident=False)) == "yellow"
    assert colour_for_result(result("Tomato_Late_blight", confident=False)) == "yellow"


def test_show_result_sets_exact_colour():
    leds, rgb = make_leds()
    assert leds.show_result(result("Tomato_Late_blight")) == "red"
    assert rgb.color == (1, 0, 0)
    assert leds.show_result(result("Tomato_healthy")) == "green"
    assert rgb.color == (0, 1, 0)
    assert leds.show_result(result("Tomato_healthy", confident=False)) == "yellow"
    assert rgb.color == COLOUR_VALUES["yellow"]


def test_blue_channel_is_unused_for_status_colours():
    assert all(value[2] == 0 for value in COLOUR_VALUES.values())


def test_all_off_and_unknown_colour():
    leds, rgb = make_leds()
    leds.show("green")
    assert rgb.is_lit
    leds.all_off()
    assert not rgb.is_lit
    with pytest.raises(ValueError):
        leds.show("blue")


def test_error_blinks_yellow_and_ends_off():
    colours = []

    class Recorder(FakeRgbLed):
        def __setattr__(self, name, value):
            if name == "color" and any(value):
                colours.append(value)
            super().__setattr__(name, value)

    rgb = Recorder()
    leds = StatusLeds(rgb, sleep=lambda s: None)
    leds.error(blinks=3)
    assert colours == [COLOUR_VALUES["yellow"]] * 3
    assert not rgb.is_lit


def test_self_test_shows_each_colour_and_ends_off():
    seen = []

    class Recorder(FakeRgbLed):
        def __setattr__(self, name, value):
            if name == "color" and any(value):
                seen.append(value)
            super().__setattr__(name, value)

    rgb = Recorder()
    StatusLeds(rgb, sleep=lambda s: None).self_test()
    assert seen == list(COLOUR_VALUES.values())
    assert not rgb.is_lit


def test_fake_button_calls_callback():
    button = FakeButton()
    pressed = []
    button.when_pressed = lambda: pressed.append(1)
    button.press()
    assert pressed == [1]
    FakeButton().press()                  # no callback set: must not crash


def test_create_io_fake_and_unknown():
    button, leds = create_io("fake")
    assert isinstance(button, FakeButton)
    with pytest.raises(ValueError):
        create_io("banana")
