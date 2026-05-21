#!/bin/bash
set -e

echo "⚠️  Deploying to PRODUCTION — ensure staging has been tested first."
read -p "Continue? (y/N) " confirm
if [[ "$confirm" != "y" && "$confirm" != "Y" ]]; then
  echo "Aborted."
  exit 1
fi

echo "==> Deploying to PROD"

echo "--> Pushing attendance-loader..."
cp attendance-loader/.clasp.prod.json attendance-loader/.clasp.json
cd attendance-loader
clasp push
rm .clasp.json
cd ..

echo "--> Pushing weekly-tracker..."
cp weekly-tracker/.clasp.prod.json weekly-tracker/.clasp.json
cd weekly-tracker
clasp push
rm .clasp.json
cd ..

echo "--> Pushing attendance-viewer..."
cp attendance-viewer/.clasp.prod.json attendance-viewer/.clasp.json
cd attendance-viewer
clasp push
rm .clasp.json
cd ..

echo "✅ Prod deploy complete."
