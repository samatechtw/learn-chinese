#!/bin/sh

# Print each command and exit on error
set -e

echo "[INFO] Bulding local docker images..."

# Include env set in pr-commit.yaml
docker build -t learn-api.prod -f backend/learn-api/Dockerfile --target=prod .
docker build -t api-test-helper.prod -f backend/api-test-helper/Dockerfile --target=prod .
docker build -t db-app.prod -f backend/db-app/Dockerfile --target=prod .
