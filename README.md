# 🌿 Disease Leaf Classifier

An image-based crop leaf disease classification project built around the **PlantVillage** dataset. This repository currently contains the data exploration, cleaning, preprocessing, and train/validation/test split workflow that prepares leaf images for a future machine-learning classifier.

> **Repository scope:** The supplied project archive contains the data-preparation notebooks, CSV manifests, and a reusable image-preprocessing function. It does not contain a trained model, model-training script, prediction API, or a deployed application.

## ✨ Project workflow

```text
PlantVillage dataset
        │
        ▼
01 · Data exploration
   Inspect classes, image counts, formats, dimensions
        │
        ▼
02 · Data cleaning
   Validate images and identify exact duplicates
        │
        ▼
03 · Image preprocessing
   RGB conversion → resize → normalize
        │
        ▼
04 · Dataset splitting
   Stratified 80% / 10% / 10% split
        │
        ▼
CSV manifests ready for model development
```

## 📊 Dataset at a glance

The notebooks document the use of the **PlantVillage** crop-leaf image dataset, downloaded in the workflow through KaggleHub (`emmarex/plantdisease`).

| Dataset detail | Value |
|---|---:|
| Classes | 15 |
| Original files reported during exploration | 20,639 |
| Valid images after file validation | 20,638 |
| Exact duplicates identified | 14 |
| Final clean image list | **20,624** |
| Original image dimensions reported | 256 × 256 |
| Preprocessed image dimensions | **224 × 224 × 3** |

### Crop and leaf-condition classes

The 15 labels represented in the clean image manifest are:

- **Pepper:** Bacterial spot, healthy
- **Potato:** Early blight, late blight, healthy
- **Tomato:** Bacterial spot, early blight, late blight, leaf mold, Septoria leaf spot, spider mites (two-spotted spider mite), target spot, tomato yellow leaf curl virus, tomato mosaic virus, healthy

### Cleaning notes

- Images were checked for readability/validity.
- Exact duplicate files were identified using MD5 hashes.
- The notebook reports one invalid/non-image file and 14 exact duplicates.
- The clean manifest retains 20,624 unique, valid image entries.
- The notebooks state that original dataset files were not deleted.

## 🗂️ Repository structure

```text
DiseaseLeafClassifier/
├── Anshika/
│   └── notebooks/
│       ├── 01_data_exploration.ipynb
│       ├── 02_data_cleaning.ipynb
│       ├── 03_preprocessing.ipynb
│       └── 04_data_split.ipynb
├── data/
│   ├── clean_image_list.csv
│   ├── train.csv
│   ├── validation.csv
│   └── test.csv
├── src/
│   ├── __init__.py
│   └── preprocessing.py
├── tests/
│   ├── test_camera.py
│   ├── test_device.py
│   ├── test_diagnosis.py
│   ├── test_disease_classifier.py
│   ├── test_gps.py
│   ├── test_io.py
│   ├── test_logger.py
│   ├── test_preprocessing.py
│   ├── test_scripts.py
│   ├── test_treatment.py
│   └── test_web.py
└── README.md
```

## 🔬 Data preparation details

### 1. Exploration

`01_data_exploration.ipynb` examines the PlantVillage directory, class labels, class counts, image dimensions and formats, sample images, and invalid files. The notebook reports an imbalanced class distribution.

### 2. Cleaning

`02_data_cleaning.ipynb` validates image files and uses MD5 hashes to find exact duplicates. It writes `clean_image_list.csv`, with two columns:

| Column | Description |
|---|---|
| `class_name` | Disease/healthy class label |
| `image_name` | Image filename within that class directory |

### 3. Preprocessing

`03_preprocessing.ipynb` documents this image transformation:

1. Open the image and convert it to RGB.
2. Resize it to **224 × 224** pixels.
3. Convert pixel values to `float32`.
4. Divide pixel values by `255.0`, scaling them to the range **0–1**.

The notebook also demonstrates training-time augmentation with TensorFlow: random horizontal flip, rotation, and zoom.

The reusable function is in `src/preprocessing.py`:

```python
from src.preprocessing import preprocess_image

image = preprocess_image("path/to/leaf_image.jpg")

print(image.shape)  # (224, 224, 3)
print(image.min(), image.max())  # values in the 0–1 range
```

### 4. Dataset split

`04_data_split.ipynb` uses stratified sampling on `class_name`, with `random_state=42`, to preserve class proportions across the subsets.

| Split | Proportion | Images |
|---|---:|---:|
| Training | 80% | 16,499 |
| Validation | 10% | 2,062 |
| Testing | 10% | 2,063 |
| **Total** | **100%** | **20,624** |

The generated CSV files contain the same `class_name` and `image_name` columns as the clean manifest.

## 🚀 Getting started

### Requirements

The supplied preprocessing module requires Python, Pillow, and NumPy. The notebooks additionally use packages such as Pandas, Matplotlib, scikit-learn, KaggleHub, and TensorFlow.

Install the common dependencies:

```bash
pip install pillow numpy pandas matplotlib scikit-learn kagglehub
```

For the augmentation cells in the preprocessing notebook, install TensorFlow as well:

```bash
pip install tensorflow
```

### Obtain the image dataset

The CSV files are **manifests**: they store class names and filenames, not the image bytes themselves. To run the notebooks against the full dataset, download PlantVillage using KaggleHub:

```python
import kagglehub

dataset_path = kagglehub.dataset_download("emmarex/plantdisease")
print(dataset_path)
```

Make sure the downloaded directory contains the `PlantVillage/` class folders. The notebooks use that directory structure when resolving image paths. If your local path differs, update the dataset path variable in the notebook.

### Run the notebooks

Open the notebooks in Jupyter or Google Colab, in this order:

1. `Anshika/notebooks/01_data_exploration.ipynb`
2. `Anshika/notebooks/02_data_cleaning.ipynb`
3. `Anshika/notebooks/03_preprocessing.ipynb`
4. `Anshika/notebooks/04_data_split.ipynb`

The notebooks include Colab links in their opening cells. Some cells are written for the Colab environment (for example, `google.colab.files.upload` and `files.download`); adapt those cells if running locally.

## 🧾 Data files

| File | Purpose |
|---|---|
| `data/clean_image_list.csv` | Manifest of 20,624 cleaned image entries |
| `data/train.csv` | Training manifest (16,499 entries) |
| `data/validation.csv` | Validation manifest (2,062 entries) |
| `data/test.csv` | Test manifest (2,063 entries) |

Each CSV has the columns `class_name` and `image_name`. Image paths can be reconstructed by joining the PlantVillage root directory, the `class_name` folder, and the `image_name`.

## ⚠️ Current limitations

- The archive does not include the PlantVillage image files; download the dataset separately.
- The archive does not include a trained classifier or evaluation metrics.
- The CSV manifests refer to filenames in the expected PlantVillage class-folder structure.
- The tests directory is included, but the supplied archive does not include all of the application modules suggested by some test filenames. The full test suite may therefore require additional project files.

## 🛣️ Possible next steps

- Build and train a CNN or transfer-learning classifier using the prepared manifests.
- Track validation accuracy and per-class precision/recall.
- Evaluate the final model on the held-out test split.
- Add inference utilities and a user-facing interface once a model is available.

## 👩‍💻 Author

**Anshika**

---
