# Planned pin map (Raspberry Pi 4)

**Status: PLANNED, not tested yet.** Verify each connection on the real Pi
and update this file with what was actually tested.

Numbers are BCM GPIO numbers (physical pin in brackets).

| Part | Connection | Pi pin |
|---|---|---|
| Push button | one leg | GPIO17 (pin 11) |
| Push button | other leg | GND (pin 9) |
| RGB LED, RED leg | via 330 ohm resistor | GPIO22 (pin 15) |
| RGB LED, GREEN leg | via 330 ohm resistor | GPIO27 (pin 13) |
| RGB LED, BLUE leg | via 330 ohm resistor | GPIO23 (pin 16) |
| RGB LED, longest leg (common) | common cathode: to GND. common anode: to 3.3 V | GND (pin 14) / 3.3 V (pin 17) |
| GPS NEO-6M VCC | | 3.3 V (pin 1) |
| GPS NEO-6M GND | | GND (pin 6) |
| GPS NEO-6M TX | to Pi RX | GPIO15 / RXD (pin 10) |
| GPS NEO-6M RX | to Pi TX | GPIO14 / TXD (pin 8) |
| Camera module | ribbon cable | CSI camera port |

Status colours: GREEN = healthy, RED = disease found, YELLOW (red + green mixed)
= not sure / error / busy. Blue is wired but not used for the status colours.

Notes
- RGB LED: check the type of your LED. Common cathode (most common): common leg
  to GND, nothing to change. Common anode: common leg to 3.3 V and start with
  `LEAF_RGB=anode python main.py --device` (otherwise the colours are inverted).
- One resistor per colour leg (3 in total), never one shared resistor.
- If yellow looks too green or too orange, tune `COLOUR_VALUES["yellow"]` in
  `hardware/io/leds.py`.
- Button: use the Pi's internal pull-up, so the pin reads LOW when pressed.
- GPS: TX of one device goes to RX of the other (crossed). Enable the serial
  port with `sudo raspi-config` -> Interface Options -> Serial Port:
  login shell = No, serial hardware = Yes. The device is then `/dev/serial0`.
- The GPS gets a fix only with a clear view of the sky (outdoors, can take minutes).
