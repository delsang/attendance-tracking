#!/bin/bash
set -e

echo "==> Deploying to STAGING"

echo "--> Pushing attendance-loader..."
cp attendance-loader/.clasp.staging.json attendance-loader/.clasp.json
cd attendance-loader
clasp push
rm .clasp.json
cd ..

echo "--> Pushing weekly-tracker..."
cp weekly-tracker/.clasp.staging.json weekly-tracker/.clasp.json
cd weekly-tracker
clasp push
rm .clasp.json
cd ..

echo "--> Pushing attendance-viewer..."
cp attendance-viewer/.clasp.staging.json attendance-viewer/.clasp.json
cd attendance-viewer
clasp push
rm .clasp.json
cd ..

echo "✅ Staging deploy complete."
