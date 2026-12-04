#!/usr/bin/env bash
# Uploads the control panel page (admin/control.html) to the admin Worker. The dashboard page is not touched.
#   bash admin/deploy-control.sh [path to .deploy-key]
set -euo pipefail
cd "$(dirname "$0")"
KEY="${1:-/mnt/project-files/admin-dashboard/.deploy-key}"
curl -sS --fail -X PUT --data-binary @control.html \
  -H "X-Deploy-Key: $(cat "$KEY")" -H "X-Name: control.html" -H "Content-Type: text/html; charset=utf-8" \
  https://qisas-admin.marketingspy2.workers.dev/__deploy
echo
echo "https://qisas-admin.marketingspy2.workers.dev/control"
