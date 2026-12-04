# Hardware & Deployment — Disease Leaf Classifier (Raspberry Pi 4)

The edge device of the project: a Raspberry Pi 4 (4 GB) takes a photo of a leaf,
runs the **MobileNetV3-Small** model on the Pi itself, and shows the result on a
status light and on a results page. Every scan is saved with the time and the GPS
location. **No internet is needed while the device is running.**

Owner of this part: **Meenakshi Gupta** (Hardware & Deployment).

## How it works

```
 press button ──► Pi camera takes a photo ──► MobileNetV3-Small (TFLite, on the Pi)
                                                   │
        RGB LED colour  ◄── result + treatment ◄───┤
        CSV log (time, GPS) ◄──────────────────────┘
        results page (served by the Pi) shows the same result
```

| Result | RGB LED |
|---|---|
| Healthy leaf (model is confident) | **Green** |
| Disease found (model is confident) | **Red** |
| Model is not sure (confidence below 60 %), or an error | **Yellow** |

When the model is not sure, treatment advice is hidden on purpose and the user is
asked to retake the photo.

## Hardware

| Part | Used for |
|---|---|
| Raspberry Pi 4 Model B (4 GB), 5 V / 3 A supply | Computer that runs the model |
| Pi camera module (CSI ribbon cable) | Takes the leaf photo |
| NEO-6M GPS module (GY-GPS6MV2) with antenna | Location of every scan |
| Push button | Starts one scan |
| RGB LED + 3 × 330 ohm resistors | Status colour |
| Breadboard and jumper wires | Connections |

### Pin connections (BCM numbers, physical pin in brackets)

| Part | Connection | Pi pin |
|---|---|---|
| Push button | one leg | GPIO17 (pin 11) |
| Push button | other leg | GND (pin 25) |
| RGB LED, red leg | via 330 ohm resistor | GPIO22 (pin 15) |
| RGB LED, green leg | via 330 ohm resistor | GPIO27 (pin 13) |
| RGB LED, blue leg | via 330 ohm resistor (wired, not used for status) | GPIO23 (pin 16) |
| RGB LED, longest leg (common cathode) | to GND | GND (pin 14) |
| GPS VCC | | 3.3 V (pin 1) |
| GPS GND | | GND (pin 6) |
| GPS TX | to Pi RX | GPIO15 / RXD (pin 10) |
| GPS RX | to Pi TX | GPIO14 / TXD (pin 8) |
| Camera | ribbon cable | CSI camera port |

TX and RX are crossed: the TX of one device goes to the RX of the other.
Details and notes: [`docs/pin_map.md`](docs/pin_map.md).

## Software layout

| Folder / file | What it does |
|---|---|
| `hardware/ai/` | Image preprocessing, TFLite inference, treatment lookup, `Diagnosis` |
| `hardware/camera/` | `PiCamera` (rpicam-still) and `MockCamera` (sample photos, for the laptop) |
| `hardware/io/` | Button and RGB LED (gpiozero), plus fake versions for tests |
| `hardware/gps/` | NMEA parser (with checksum), background GPS reader |
| `hardware/device.py` | One button press: photo → diagnosis → GPS → log → LED |
| `hardware/storage/logger.py` | CSV log `data_logs/diagnosis_log.csv` |
| `hardware/web/` | Results page served by the Pi (Flask) |
| `model/` | `model.tflite`, class mapping, labels, treatment mapping |
| `sample_images/` | Demo photos, all from the **unseen test split** (see Limitations) |
| `scripts/` | `setup_pi.sh`, `benchmark_latency.py`, `measure_power.py`, `pick_test_samples.py` |
| `tests/` | Automated tests (hardware is simulated, so they run on a laptop) |

## Set up the Pi (once, needs internet)

1. Flash **Raspberry Pi OS (Legacy, 64-bit) Lite** with Raspberry Pi Imager
   (hostname `leafpi`, SSH on).
2. Connect the camera (Pi powered off), then power on and `ssh <user>@leafpi.local`.
3. Get the code and install everything:

```bash
git clone -b meenakshi-hardware-dev https://github.com/meenakshi930/DiseaseLeafClassifier.git
cd DiseaseLeafClassifier
bash scripts/setup_pi.sh      # packages, virtual environment, serial port for GPS
sudo reboot
```

Full checklist: [`docs/pi_setup_guide.md`](docs/pi_setup_guide.md).

## Run

```bash
cd ~/DiseaseLeafClassifier
source venv/bin/activate
python main.py --device       # button + RGB LED + GPS + camera + results page
```

Then open `http://leafpi.local:5000` on a laptop or phone that is connected to the Pi
(Ethernet cable or the same local network).

| Command | What it does |
|---|---|
| `python main.py --device` | Full device: press the button to scan a leaf |
| `python main.py --once` | Take one photo, print the diagnosis, exit |
| `python main.py --camera mock` | Use `sample_images/` instead of the Pi camera (laptop) |
| `python main.py --gps none` | Run without GPS |
| `python main.py --io fake` | Simulated button and LED (laptop) |
| `python -m pytest -q` | Run the tests |

## Works without internet

Everything needed at run time is already on the Pi: the model file, the Python
packages and the results page (no online fonts or libraries). Internet was only
needed for the one-time setup. The Pi has no battery clock, so without internet set
the time before a demo: `sudo date -s "YYYY-MM-DD HH:MM:SS"`. Google Maps links
for the GPS location need internet on the device that opens them.

## What is saved

`data_logs/diagnosis_log.csv`, one row per scan:
`timestamp, image_path, disease, confidence, is_confident, severity, latitude, longitude`.
Latitude and longitude are empty when there is no GPS fix.

## Model facts

| | |
|---|---|
| Model | MobileNetV3-Small, FP32 TFLite, 3.60 MB |
| Data | PlantVillage subset, 15 classes (tomato, potato, bell pepper), 20,624 images (80/10/10 split) |
| Test accuracy | 93.21 % (test split of the same dataset) |
| INT8 version | Only 59.04 % accuracy, so it was not used (this is also why ESP32-CAM was rejected) |

## Measured on the Raspberry Pi

Fill these from your own runs, then delete this line.

| Measurement | Result | How |
|---|---|---|
| Time from button press to result (average of 30 runs) | TBD ms | `python scripts/benchmark_latency.py --runs 30 --camera pi` |
| Model inference alone (Pi) | TBD ms | same script |
| Power while scanning | TBD W | `python scripts/measure_power.py` (USB power meter) |
| Real-leaf check (own photos, tomato/potato/pepper only) | TBD / TBD correct | by hand |

The 5.7 ms inference time that was measured on a Kaggle CPU is **not** a Raspberry Pi number.

## Limitations (please read)

- **Lab photos vs real fields.** PlantVillage photos are taken on plain backgrounds.
  Accuracy on real field photos is expected to be lower. This is why the real-leaf
  check above is done with our own photos.
- **Optimistic test accuracy.** The split is random and PlantVillage photos are taken
  in sequence, so near-identical photos can fall in both train and test. The 93.21 %
  may be higher than what we would see on truly new leaves. High confidence on a
  dataset photo does not mean the model is right (one of our 30 test-split samples
  was wrong with about 89 % confidence).
- **Only 15 classes.** There is no "not a leaf" or "other plant" class. A leaf from
  another plant still gets a tomato/potato/pepper answer, sometimes with high confidence.
- **Low-confidence rule.** Below 60 % confidence the device says "not sure" and hides
  treatment advice.
- **GPS** needs a clear view of the sky and can take minutes for the first fix.
- **No security.** The results page has no password (fine for a demo on a private link).
- **Demo photos.** `sample_images/` holds photos from the test split, picked at random
  (not hand-picked), plus our own leaf photos. Test-split photos were not used for training.
