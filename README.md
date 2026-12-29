# Plant Disease Detection

A Flask and TensorFlow/Keras application for identifying healthy and diseased plant leaves, showing disease guidance and providing visual localization results.

## Overview

Plant Disease Detection lets a user upload or capture a leaf image, sends the image to a local Flask API and returns a plant/disease classification using a trained MobileNetV2 model. The application is designed for 15 supported PlantVillage classes and presents healthy/diseased status, confidence, top predictions, disease information and AI-assisted infected-region visualization.

## Problem statement

Manual plant disease diagnosis requires expertise and is not always available when growers need it. This project provides a fast local first opinion for leaf photos, while clearly stating that predictions are advisory and should be confirmed by an agricultural expert for serious outbreaks.

## Objectives

- Accept JPG, PNG, WEBP or BMP leaf images.
- Classify supported healthy and diseased leaves.
- Return plant name, disease name, status and model confidence.
- Display symptoms, causes, prevention and management guidance.
- Provide visual infected-region localization for diseased predictions.
- Support upload, sample images, live camera capture and detection history.
- Keep model inference and image preprocessing consistent.

## Technologies

- Python 3.11
- Flask and Flask-CORS
- TensorFlow/Keras
- MobileNetV2 transfer learning
- Pillow and NumPy
- HTML, CSS and JavaScript
- SQLite for detection history

## Project structure

```text
plant-disease-detection/
├── backend/
│   ├── app.py
│   ├── database.py
│   ├── disease_info.py
│   └── localization.py
├── frontend/
│   ├── css/
│   ├── js/
│   ├── index.html
│   └── classic.html
├── model/
│   ├── class_names.json
│   ├── metrics.json
│   ├── plant_model.keras
│   └── train.py
├── sample_images/
├── .gitignore
├── requirements.txt
└── README.md
```

The `PlantVillage/` dataset and Python virtual environment are intentionally excluded from Git. The trained model is included directly because it is approximately 21 MB and is below GitHub's normal 100 MB file limit.

## Installation on Windows

Requirements:

- Python 3.10 or 3.11
- pip
- Git
- Optional: VS Code

Clone or download the repository, open a terminal in the project root and run:

```powershell
python -m venv venv
venv\Scripts\activate
python -m pip install --upgrade pip
pip install -r requirements.txt
```

## Run locally

From the activated environment:

```powershell
python backend/app.py
```

Open:

```text
http://127.0.0.1:5000
```

## Upload and analyze an image

1. Open the application.
2. Select **Detect**.
3. Choose or drag-and-drop a clear leaf photograph.
4. Select **Analyze image**.
5. Review the plant, disease/healthy status, confidence, top predictions and disease guidance.

Use a close-up image with good lighting and a simple background. A healthy result means the model's highest-supported class is a healthy class; it does not replace professional diagnosis.

## Dataset

The model uses PlantVillage-style labelled folders. The current model has 15 classes covering:

- Bell Pepper
- Potato
- Tomato

The dataset is not stored in this repository because it is large. To retrain:

1. Download a PlantVillage dataset from an authorized source.
2. Ensure the selected folder contains one immediate subfolder per class.
3. Run:

```powershell
python model/train.py --data "C:/path/to/PlantVillage/color" --epochs 8 --finetune_epochs 3 --batch 16
```

The trainer saves:

- `model/plant_model.keras`
- `model/class_names.json`
- `model/metrics.json`
- Sample images under `sample_images/`

The class order used by training is saved in `class_names.json`. The model and labels must be kept together and regenerated as a pair.

## API

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/predict` | Multipart image field named `image` |
| GET | `/api/health` | Model and server status |
| GET | `/api/diseases` | Disease knowledge base |
| GET | `/api/taxonomy` | Crop/disease taxonomy |
| GET | `/api/metrics` | Stored training metrics |
| GET | `/api/history` | Detection history |

## Limitations

- Predictions apply only to the model's trained crops and disease classes.
- The model can make incorrect predictions on field images or unsupported crops.
- Confidence is not certainty.
- The application is advisory; consult a qualified agricultural expert for serious outbreaks.

## Security

Do not commit passwords, API keys, private tokens or `.env` files. The included `.gitignore` excludes common virtual environments, caches, runtime databases, local datasets and secret files.
