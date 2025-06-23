#!/bin/bash

# Paths
SOURCE_DIR=./android
DEST_DIR=/mnt/c/Dev/guru/android

# Make sure source exists
if [ ! -d "$SOURCE_DIR" ]; then
  echo "❌ Source folder '$SOURCE_DIR' does not exist."
  exit 1
fi

# Sync folders (copies everything, overwrites, deletes removed files)
echo "📦 Copying Android project from $SOURCE_DIR to $DEST_DIR..."

# Create dest folder if it doesn't exist
mkdir -p "$DEST_DIR"

# Use rsync for smart syncing
rsync -a --delete "$SOURCE_DIR/" "$DEST_DIR/"

echo "✅ Android folder copied successfully to Windows!"
