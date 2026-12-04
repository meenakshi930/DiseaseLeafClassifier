# Disease Leaf Classifier

**AI-Based Crop Disease Detection using Image Classification and Edge AI**

![Python](https://img.shields.io/badge/Python-3-blue) ![TensorFlow](https://img.shields.io/badge/TensorFlow-Lite-orange) ![Flask](https://img.shields.io/badge/Flask-Web%20Interface-black) ![Raspberry Pi](https://img.shields.io/badge/Raspberry%20Pi-4-red)

A lightweight crop disease classification prototype that combines deep learning, embedded computing and local diagnosis logging. It identifies 15 healthy and diseased leaf classes across tomato, potato and bell pepper, provides rule-based treatment and prevention guidance, and is designed to run locally on a Raspberry Pi 4 without internet access during inference.

## Contents

- [Problem statement](#problem-statement)
- [Objectives and features](#objectives-and-features)
- [System architecture](#system-architecture)
- [Dataset and preprocessing](#dataset-and-preprocessing)
- [Model development](#model-development)
- [Results and optimization](#results-and-optimization)
- [Hardware implementation](#hardware-implementation)
- [Flask interface](#flask-interface)
- [Repository organization](#repository-organization)
- [Installation and usage](#installation-and-usage)
- [Testing and benchmarking](#testing-and-benchmarking)
- [Limitations and future scope](#limitations-and-future-scope)
- [Team contributions](#team-contributions)
- [References](#references)

## Problem statement

Manual identification of crop diseases requires expertise that may not be readily available in agricultural regions. Cloud-based inference can also depend on reliable connectivity. This project explores a compact, locally executable image classifier that combines disease identification with actionable guidance and location-aware scan records.

## Objectives and features

- Clean and prepare a reproducible PlantVillage dataset.
- Train and fine-tune a lightweight MobileNetV3-Small classifier.
- Evaluate TensorFlow Lite conversion and quantization trade-offs.
- Capture leaf images through a Pi camera or accept image uploads.
- Run inference locally and return a predicted class, confidence and top-three predictions.
- Provide disease-specific severity, treatment and prevention information using a JSON mapping.
- Flag predictions below 60% confidence and withhold treatment advice.
- Display scan status using one RGB LED and record available GPS coordinates.
- Serve diagnosis results and history through Flask on the local network.

## System architecture

```mermaid
flowchart TD
    A[PlantVillage dataset] --> B[Validation and duplicate removal]
    B --> C[Preprocessing and stratified split]
    C --> D[MobileNetV3-Small training and fine-tuning]
    D --> E[Evaluation and TFLite export]
    E --> F[FP32 model on Raspberry Pi]
    G[Flask capture or upload] --> H[RGB image resize]
    H --> F
    F --> I[Disease class and confidence]
    I --> J[Treatment mapper]
    J --> K[Flask result]
    J --> L[RGB status LED]
    J --> M[CSV diagnosis log]
    N[GPS fix if available] --> M
    M --> O[Flask history]
```

Training takes place outside the device; the Raspberry Pi runs the exported model. The runtime loads the model once and reuses it. A diagnosis lock serializes model access. Camera, GPS and GPIO abstractions allow simulated testing on a laptop.

## Dataset and preprocessing

**Source:** PlantVillage subset containing 15 classes of tomato, potato and bell pepper leaves.

| Cleaning stage | Images |
|---|---:|
| Original dataset | 20,639 |
| Invalid files excluded | 1 |
| Exact duplicates excluded | 14 |
| Clean dataset | 20,624 |

Image integrity is checked with Pillow and exact duplicates are identified using MD5 hashes. Excluded files are omitted from the clean manifest rather than deleted. Images are converted to RGB and resized to 224 × 224. Training-only augmentation includes flipping, rotation, zoom and shifting. Stratified splitting uses random seed 42.

| Split | Images | Share |
|---|---:|---:|
| Training | 16,499 | 80% |
| Validation | 2,062 | 10% |
| Test | 2,063 | 10% |
| Total | 20,624 | 100% |

MobileNetV3 includes rescaling internally: inference uses float32 pixel values in the 0–255 range, not an additional division by 255.

### Supported classes

| Crop | Classes |
|---|---|
| Bell pepper (2) | Bacterial spot, healthy |
| Potato (3) | Early blight, late blight, healthy |
| Tomato (10) | Bacterial spot, early blight, late blight, leaf mold, Septoria leaf spot, spider mites (two-spotted spider mite), target spot, yellow leaf curl virus, mosaic virus, healthy |

The exact output ordering is defined in `model/class_mapping.json` on the hardware branch and `src/model/class_mapping.json` on the model branch. Unsupported crops and non-leaf images are not separate classes.

## Model development

The classifier uses MobileNetV3-Small pretrained on ImageNet, followed by global average pooling, dropout (0.2) and a dense softmax layer with 15 outputs. The report documents 947,775 total parameters.

```text
224 × 224 × 3 RGB input
        ↓
MobileNetV3-Small backbone (ImageNet weights)
        ↓
Global average pooling → Dropout (0.2)
        ↓
Dense (15) → Softmax
```

| Training setting | Frozen backbone | Fine-tuning |
|---|---|---|
| Trainable layers | Classifier head | Final backbone portion and head |
| Learning rate | 0.001 | 0.00001 |
| Maximum epochs | 15 | 10 |
| Batch size | 32 | 32 |
| Class weights | Balanced | Balanced |
| Test accuracy | 90.89% | 93.21% |

Early stopping, learning-rate reduction and checkpointing are used. Batch normalization layers remain frozen during fine-tuning. Fine-tuning improved test accuracy by 2.32 percentage points.

## Results and optimization

### Original evaluation / packaged deployment configuration

Reported results from `results/model_results.csv` on 2,063 PlantVillage test images:

| Model | Accuracy | Precision | Recall | F1 | Size | Kaggle CPU latency |
|---|---:|---:|---:|---:|---:|---:|
| Frozen MobileNetV3-Small | 90.89% | 91.35% | 90.89% | 90.93% | — | — |
| Fine-tuned MobileNetV3-Small | 93.21% | 93.43% | 93.21% | 93.23% | — | — |
| TFLite FP32 | 93.21% | 93.43% | 93.21% | 93.23% | 3.60 MB | 5.720 ms |
| TFLite INT8 | 59.04% | 79.75% | 59.04% | 61.48% | 1.18 MB | 13.531 ms |

[Accuracy comparison](https://github.com/meenakshi930/DiseaseLeafClassifier/blob/priyanshi-model-dev/results/model_accuracy_comparison.png) · [Latency comparison](https://github.com/meenakshi930/DiseaseLeafClassifier/blob/priyanshi-model-dev/results/model_latency_comparison.png)

INT8 reduced size by about 67%, but accuracy deteriorated. A second calibration attempt did not resolve the problem; quantization-aware training encountered TensorFlow/Keras/TFMOT compatibility issues. FP32 remains the documented deployment configuration, and the latest hardware archive contains a 3,775,268-byte TFLite file consistent with the reported 3.60 MiB size.

### Subsequent optimization experiment

The model branch also contains `results_int16model/model_evaluation_results.json`. These are separate experimental results, not replacements for the original benchmark:

| Variant | Accuracy | Size | Reported Kaggle latency |
|---|---:|---:|---:|
| FP32 | 93.1653% | 3.60 MB | 2.36 ms |
| FP16 | 93.2138% | 1.84 MB | 2.43 ms |
| INT8 | 69.6074% | 1.18 MB | — |
| INT8 calibrated | 57.4891% | 1.18 MB | — |

FP16 is recommended by the experimental metadata, but Raspberry Pi testing is marked pending. The FP16 TFLite binary is not included in the supplied model archive. Do not replace the packaged model without exporting and validating the candidate and its class mapping.

**Benchmark caveat:** Kaggle CPU latency is not Raspberry Pi latency. Dataset test accuracy is not a measurement of field accuracy.

## Hardware implementation

| Component | Purpose |
|---|---|
| Raspberry Pi 4 Model B (4 GB) | Local inference and Flask server |
| Pi camera and CSI ribbon | Leaf image capture |
| NEO-6M GPS | Latitude and longitude when a fix is available |
| RGB LED and three 330 Ω resistors | Visual scan status |
| Breadboard and jumper wires | Circuit connections |
| 16 GB microSD and 5 V / 3 A supply | OS storage and power |

The current implementation uses Flask-triggered scans. **The physical push button is not connected or used**, although legacy button-related code remains in the repository. The latest pin-map documentation reports that RGB channels and GPIO wiring were physically tested; complete on-device validation is not established by the archives.

### GPIO wiring

BCM numbering is used. Power off the Pi before wiring.

| Component | Connection | Physical pin |
|---|---|---|
| RGB red | GPIO22 via 330 Ω | 15 |
| RGB green | GPIO27 via 330 Ω | 13 |
| RGB blue | GPIO23 via 330 Ω | 16 |
| RGB common cathode | GND | 14 |
| RGB common anode (alternative) | 3.3 V | 17 |
| GPS VCC | 3.3 V (documented wiring) | 1 |
| GPS GND | GND | 6 |
| GPS TX | Pi RX / GPIO15 | 10 |
| GPS RX | Pi TX / GPIO14 | 8 |
| Pi camera | CSI ribbon connector | CSI |

Use the common connection appropriate to the actual LED type, not both. Verify the GPS breakout voltage requirements before powering it. TX and RX are crossed. Blue is wired but unused in status colours. For common-anode LEDs set `LEAF_RGB=anode`.

### RGB status logic

| Status | Colour |
|---|---|
| Confident healthy prediction | Green |
| Confident medium-severity disease | Yellow |
| Other confident disease prediction | Red |
| Low confidence or scan in progress | Yellow |
| Runtime error handled by LED controller | Yellow, three blinks |

The current `hardware/io/leds.py` implementation takes precedence over older descriptions of LED behaviour. Yellow is produced by mixing red and green channels.

### Why Raspberry Pi and Edge AI?

Raspberry Pi provides Linux, Python, camera, serial and GPIO support with sufficient resources for the FP32 model. ESP32-CAM was considered but the original INT8 accuracy trade-off and constrained resources made it unsuitable for this configuration. Local inference avoids remote inference requests and works without internet after installation. Access from another device still requires local network connectivity.

## Flask interface

The supported application is the Flask server in `hardware/web/`, using HTML templates, CSS and JavaScript. No separate frontend is required to run the project.

- **Home:** capture using the configured camera or upload a leaf photo; display hardware status.
- **Result:** show the image, disease, confidence, severity, top predictions, treatment and prevention guidance. Low-confidence predictions request a retake.
- **History:** display the latest 30 scans, newest first, with aggregate counts.

### Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | Home page |
| POST | `/capture` | Capture and diagnose |
| POST | `/diagnose` | Upload image (`image` form field) and diagnose |
| GET | `/latest` | Latest diagnosis page |
| GET | `/api/latest` | Latest scan summary JSON |
| GET | `/api/status` | Camera, GPS and scan status JSON |
| GET | `/history` | Scan history |
| GET | `/uploads/<name>` | Serve saved image |

Uploads accept JPG, JPEG, PNG, BMP and WEBP, with a 10 MiB request limit, Pillow verification and randomized filenames. The Flask server is intended for a trusted local network; it has no authentication and is not production-hardened.

### Treatment mapping and storage

The treatment mapper reads `treatment_mapping.json` and returns disease-specific severity, treatment and prevention. Severity is a class-level guide, not measured lesion area. Recommendations are informational and should be validated by agricultural experts before use.

Images are saved in `data_logs/uploads/`; scan records are stored in `data_logs/diagnosis_log.csv`:

```text
timestamp,image_path,disease,confidence,is_confident,severity,latitude,longitude
```

GPS fields remain empty without a valid fix. No external database is required.

## Repository organization

The project is organized across three development branches. The following is a **logical combined layout**, not a claim that all branches have been merged into `main`.

```text
DiseaseLeafClassifier/
├── Anshika/notebooks/
│   ├── 01_data_exploration.ipynb
│   ├── 02_data_cleaning.ipynb
│   ├── 03_preprocessing.ipynb
│   └── 04_data_split.ipynb
├── data/                         # Clean manifest and train/validation/test CSVs
├── notebooks/
│   ├── 05_model_development.ipynb
│   └── 06-quantization-optimization-raspberry-pi.ipynb
├── src/
│   ├── preprocessing.py
│   ├── model/                    # Model development and inference
│   └── treatment/                # Treatment mapping
├── results/                      # Original model evaluation
├── results_int16model/            # Subsequent optimization artifacts
├── hardware/
│   ├── ai/                       # Runtime classifier and diagnosis
│   ├── camera/                   # Real and mock camera
│   ├── gps/                      # NMEA parser and GPS reader
│   ├── io/                       # RGB LED and simulated I/O
│   ├── storage/                  # CSV logger
│   ├── web/                      # Flask application, templates and static assets
│   ├── device.py
│   └── state.py
├── model/                        # Packaged TFLite model and mappings
├── sample_images/                # Demo inputs
├── scripts/                      # Setup, latency and power tools
├── docs/                         # Wiring, inventory and demo guides
├── tests/                        # Branch-specific automated tests
├── main.py
├── requirements.txt
├── requirements-pi.txt
├── requirements-dev.txt
└── README.md
```

| Branch | Contents |
|---|---|
| [anshika-data](https://github.com/meenakshi930/DiseaseLeafClassifier/tree/anshika-data) | Data notebooks, manifests and preprocessing |
| [priyanshi-model-dev](https://github.com/meenakshi930/DiseaseLeafClassifier/tree/priyanshi-model-dev) | Training, evaluation, optimization and treatment mapping |
| [meenakshi-hardware-dev](https://github.com/meenakshi930/DiseaseLeafClassifier/tree/meenakshi-hardware-dev) | Packaged model, device runtime, Flask, GPS, RGB and logging |

## Installation and usage

### Laptop demo (Windows PowerShell)

Clone the hardware branch because it contains the runnable Flask application and packaged model:

```powershell
git clone -b meenakshi-hardware-dev https://github.com/meenakshi930/DiseaseLeafClassifier.git
cd DiseaseLeafClassifier
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
python main.py --camera mock --gps none
```

Open **http://localhost:5000**. Mock camera mode cycles through bundled sample images; image upload is also available. To simulate RGB status without physical GPIO:

```powershell
python main.py --camera mock --device --io fake --gps none
```

On Linux/macOS use `source venv/bin/activate` instead of the PowerShell activation command. A compatible Python version and TensorFlow Lite runtime are required.

### Raspberry Pi setup

1. Install Raspberry Pi OS 64-bit Lite (Bookworm-compatible), configure SSH and Wi-Fi, and set the hostname (for example `leafpi`).
2. Connect camera and GPIO components with power disconnected.
3. Boot the Pi and connect via SSH using your configured username.
4. Install the runtime:

```bash
git clone -b meenakshi-hardware-dev https://github.com/meenakshi930/DiseaseLeafClassifier.git
cd DiseaseLeafClassifier
bash scripts/setup_pi.sh
sudo reboot
```

The setup script installs system packages, creates a virtual environment with system packages, installs Python dependencies and enables serial hardware. It is documented as not fully validated on a physical Pi; inspect any errors before continuing. For GPS, disable the serial login shell and enable serial hardware in `raspi-config`; the reader uses `/dev/serial0` at 9600 baud.

After reconnecting:

```bash
cd ~/DiseaseLeafClassifier
source venv/bin/activate
rpicam-hello --list-cameras
rpicam-still -o test.jpg
python main.py --device --camera pi --io real --gps real
```

For a common-anode RGB LED:

```bash
LEAF_RGB=anode python main.py --device --camera pi --io real --gps real
```

Open `http://leafpi.local:5000` or `http://<pi-ip>:5000` from a device on the same network. Internet is needed for initial package installation, not local inference. GPS may take several minutes outdoors to acquire a fix.

### Command reference

| Command | Purpose |
|---|---|
| `python main.py` | Start Flask with automatic camera/GPS selection |
| `python main.py --camera mock` | Use sample images |
| `python main.py --once` | Capture one image, print and log diagnosis, exit |
| `python main.py --device` | Enable RGB LED for web-triggered scans |
| `python main.py --gps none` | Disable GPS |
| `python main.py --port 5001` | Use another port |

### Reproduce data and model work

Use the data or model branch and execute notebooks 01–04 in order, followed by notebooks 05 and 06 on the model branch. Configure the dataset location and notebook environment as required. CSV files contain image manifests, not the complete original image dataset; obtain PlantVillage using the notebook's dataset setup. Keep the model and both mapping files synchronized when exporting a new deployment artifact.

## Technology stack

| Layer | Technologies |
|---|---|
| Programming | Python |
| Data | NumPy, pandas, Pillow, scikit-learn, Matplotlib |
| Deep learning | TensorFlow, Keras, MobileNetV3-Small |
| Edge runtime | TensorFlow Lite / LiteRT |
| Embedded | Raspberry Pi OS, gpiozero, lgpio, pyserial, rpicam-still |
| Application | Flask, HTML, CSS, JavaScript |
| Storage | CSV, JSON |
| Development | Git, GitHub, Kaggle, Colab, pytest |

## Testing and benchmarking

Run from the hardware branch after installing development dependencies:

```bash
python -m pytest tests -v
```

Tests cover camera abstractions, preprocessing, inference, treatment mapping, GPS parsing, I/O, device logic, logging, scripts and Flask endpoints. The model branch has separate preprocessing and treatment tests. Some tests use fake components and do not establish physical hardware performance. No fresh test pass count is asserted here; older button-related tests and documentation may need updating for the current web-triggered workflow.

### Device benchmarking

```bash
python scripts/benchmark_latency.py --runs 30
python scripts/benchmark_latency.py --runs 30 --camera pi
python scripts/measure_power.py
```

The latency script separates capture from diagnosis (preprocessing, inference and treatment lookup), excludes the warm-up run and writes machine-specific JSON under `docs/benchmarks/`. Power measurement requires suitable external measurement equipment. Verified Pi latency, power and real-field accuracy are not established by the supplied branch archives.

### Demonstration checklist

- Start Flask and show the actual camera mode.
- Capture or upload a supported healthy leaf, then a supported diseased leaf.
- Show predicted class, confidence, treatment guidance and RGB status where connected.
- Show scan history and GPS coordinates if a fix exists.
- Verify local inference without internet while maintaining the local network.

## Limitations and future scope

- Only 15 classes across three crops; unsupported inputs can receive confident incorrect predictions.
- PlantVillage uses largely controlled backgrounds; random splits may contain near-identical images across sets even after exact duplicate removal.
- The 60% threshold is a heuristic, not a guarantee of correctness.
- Severity and advice are rule-based, not measured disease progression or expert diagnosis.
- GPS requires satellite visibility; no fix is handled with empty coordinates.
- Flask lacks authentication; use a trusted private network only.
- Further work: real-field validation, broader crop coverage, unknown-input detection, FP16 deployment validation, quantization-aware training, segmentation-based severity estimation, expert review of advice, and portable enclosure and power benchmarking.

## Team contributions

| Contributor | Responsibility |
|---|---|
| Anshika Garg | Dataset exploration, cleaning, preprocessing and splitting |
| Priyanshi Agarwal | Model architecture, training, fine-tuning, evaluation, optimization and treatment mapper |
| Meenakshi Gupta | Raspberry Pi integration, camera, GPS, RGB LED, edge inference, Flask and logging |

## References

- [PlantVillage dataset](https://github.com/spMohanty/PlantVillage-Dataset)
- [Howard et al., Searching for MobileNetV3 (2019)](https://arxiv.org/abs/1905.02244)
- [TensorFlow Lite / LiteRT](https://ai.google.dev/edge/litert)
- [TensorFlow](https://www.tensorflow.org/)
- [Raspberry Pi documentation](https://www.raspberrypi.com/documentation/)
- [Flask documentation](https://flask.palletsprojects.com/)
- [gpiozero documentation](https://gpiozero.readthedocs.io/)
- [Project repository](https://github.com/meenakshi930/DiseaseLeafClassifier)


