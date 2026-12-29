"""Train an improved plant-leaf classifier (MobileNetV2 or EfficientNetB0).

Key improvements over the original trainer:
- Automatically detects and ignores nested duplicate dataset folders (e.g. PlantVillage/PlantVillage)
- Supports --arch mobilenetv2 (default) or --arch efficientnetb0
- Uses balanced class weights to handle heavy PlantVillage class imbalance
- Stronger field-friendly augmentation (flips, rotation, zoom, contrast, brightness)
- Consistent baked-in preprocessing (clearly recorded in metrics.json so app.py never double-preprocesses)
- Exports per-class validation accuracy and training history curves

Example:
    python model/train.py --data PlantVillage --arch mobilenetv2 --epochs 10 --finetune_epochs 5
"""

import argparse
import json
import os
import random
import shutil
import numpy as np
import tensorflow as tf
from tensorflow.keras import layers, models

parser = argparse.ArgumentParser()
parser.add_argument("--data", required=True, help="Folder containing one subfolder per plant/disease class")
parser.add_argument("--arch", choices=["mobilenetv2", "efficientnetb0"], default="mobilenetv2")
parser.add_argument("--epochs", type=int, default=10)
parser.add_argument("--finetune_epochs", type=int, default=5)
parser.add_argument("--batch", type=int, default=16)
parser.add_argument("--img_size", type=int, default=224)
args = parser.parse_args()

HERE = os.path.dirname(os.path.abspath(__file__))
SIZE = (args.img_size, args.img_size)
if not os.path.isdir(args.data):
    raise SystemExit(f"Dataset folder not found: {args.data}")

# Identify valid class folders (skip empty or nested duplicate container folders)
valid_classes = []
for name in sorted(os.listdir(args.data)):
    full = os.path.join(args.data, name)
    if not os.path.isdir(full):
        continue
    imgs = [
        f for f in os.listdir(full)
        if f.lower().endswith((".jpg", ".jpeg", ".png", ".bmp", ".webp"))
    ]
    if len(imgs) >= 5:
        valid_classes.append(name)
    else:
        print(f"Skipping non-class or tiny folder: {name} ({len(imgs)} images)")

if len(valid_classes) < 2:
    raise SystemExit("Dataset must contain at least two class folders with >=5 images each.")

common = dict(
    class_names=valid_classes,
    validation_split=0.2,
    seed=42,
    image_size=SIZE,
    batch_size=args.batch,
    label_mode="int",
)
train_ds = tf.keras.utils.image_dataset_from_directory(
    args.data, subset="training", shuffle=True, **common
)
val_ds = tf.keras.utils.image_dataset_from_directory(
    args.data, subset="validation", shuffle=False, **common
)

# Compute balanced class weights to prevent bias toward dominant classes
class_counts = {}
for idx, name in enumerate(valid_classes):
    folder = os.path.join(args.data, name)
    count = sum(
        1 for f in os.listdir(folder)
        if f.lower().endswith((".jpg", ".jpeg", ".png", ".bmp", ".webp"))
    )
    class_counts[name] = count

total_images = sum(class_counts.values())
num_classes = len(valid_classes)
class_weight = {
    i: float(min(4.0, total_images / (num_classes * max(1, class_counts[name]))))
    for i, name in enumerate(valid_classes)
}

AUTOTUNE = tf.data.AUTOTUNE
train_ds = train_ds.prefetch(AUTOTUNE)
val_ds = val_ds.prefetch(AUTOTUNE)

augment = tf.keras.Sequential([
    layers.RandomFlip("horizontal_and_vertical"),
    layers.RandomRotation(0.12),
    layers.RandomZoom(0.12),
    layers.RandomContrast(0.15),
    layers.RandomBrightness(0.12),
], name="augmentation")

inputs = layers.Input(shape=SIZE + (3,))
x = augment(inputs)

if args.arch == "efficientnetb0":
    base = tf.keras.applications.EfficientNetB0(
        input_shape=SIZE + (3,), include_top=False, weights="imagenet"
    )
    x = tf.keras.applications.efficientnet.preprocess_input(x)
    arch_label = "EfficientNetB0"
else:
    base = tf.keras.applications.MobileNetV2(
        input_shape=SIZE + (3,), include_top=False, weights="imagenet"
    )
    x = tf.keras.applications.mobilenet_v2.preprocess_input(x)
    arch_label = "MobileNetV2"

base.trainable = False
x = base(x, training=False)
x = layers.GlobalAveragePooling2D()(x)
x = layers.Dropout(0.35)(x)
outputs = layers.Dense(num_classes, activation="softmax")(x)
model = models.Model(inputs, outputs)


def compile_model(lr: float):
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=lr),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )


callbacks = [
    tf.keras.callbacks.EarlyStopping(monitor="val_loss", patience=4, restore_best_weights=True),
    tf.keras.callbacks.ReduceLROnPlateau(monitor="val_loss", factor=0.5, patience=2, min_lr=1e-6),
]

print(f"Training {arch_label} on {total_images} images across {num_classes} classes...")
compile_model(1e-3)
history = model.fit(
    train_ds, validation_data=val_ds, epochs=args.epochs,
    class_weight=class_weight, callbacks=callbacks,
)

if args.finetune_epochs > 0:
    base.trainable = True
    unfreeze = 40 if args.arch == "efficientnetb0" else 35
    for layer in base.layers[:-unfreeze]:
        layer.trainable = False
    for layer in base.layers:
        if isinstance(layer, tf.keras.layers.BatchNormalization):
            layer.trainable = False
    compile_model(1e-5)
    h2 = model.fit(
        train_ds, validation_data=val_ds, epochs=args.finetune_epochs,
        class_weight=class_weight, callbacks=callbacks,
    )
    for key in history.history:
        history.history[key].extend(h2.history.get(key, []))

loss, accuracy = model.evaluate(val_ds, verbose=0)
print(f"Validation accuracy: {accuracy:.2%} | loss: {loss:.4f}")

# Per-class validation accuracy
y_true = np.concatenate([y.numpy() for _, y in val_ds], axis=0)
y_pred = np.argmax(model.predict(val_ds, verbose=0), axis=1)
per_class_acc = {}
for idx, name in enumerate(valid_classes):
    mask = y_true == idx
    if np.any(mask):
        per_class_acc[name] = round(float(np.mean(y_pred[mask] == idx)) * 100.0, 2)

model_path = os.path.join(HERE, "plant_model.keras")
classes_path = os.path.join(HERE, "class_names.json")
metrics_path = os.path.join(HERE, "metrics.json")

model.save(model_path)
with open(classes_path, "w", encoding="utf-8") as f:
    json.dump(valid_classes, f, indent=2)
with open(metrics_path, "w", encoding="utf-8") as f:
    json.dump({
        "architecture": arch_label,
        "preprocessing_inside_model": True,
        "input_range": [0, 255],
        "img_size": args.img_size,
        "total_images": total_images,
        "val_accuracy": round(float(accuracy) * 100, 2),
        "val_loss": round(float(loss), 4),
        "classes": num_classes,
        "epochs": len(history.history["accuracy"]),
        "train_acc": [round(float(x) * 100, 2) for x in history.history["accuracy"]],
        "val_acc": [round(float(x) * 100, 2) for x in history.history["val_accuracy"]],
        "class_counts": class_counts,
        "per_class_accuracy": per_class_acc,
    }, f, indent=2)

# Refresh sample_images for quick testing
sample_dir = os.path.join(HERE, "..", "sample_images")
os.makedirs(sample_dir, exist_ok=True)
for old in os.listdir(sample_dir):
    old_path = os.path.join(sample_dir, old)
    if os.path.isfile(old_path):
        os.remove(old_path)
for class_name in valid_classes:
    folder = os.path.join(args.data, class_name)
    candidates = [
        f for f in os.listdir(folder)
        if f.lower().endswith((".jpg", ".jpeg", ".png", ".bmp", ".webp"))
    ]
    if candidates:
        chosen = random.choice(candidates)
        shutil.copy2(
            os.path.join(folder, chosen),
            os.path.join(sample_dir, class_name.replace("/", "_") + ".jpg"),
        )

print("Training complete! Saved model, class labels, and metrics.")
