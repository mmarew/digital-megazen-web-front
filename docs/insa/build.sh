#!/usr/bin/env bash
# Regenerates the INSA submission files for the MegaZen web console.
set -euo pipefail
cd "$(dirname "$0")"

CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
if [ ! -x "$CHROME" ]; then
  CHROME="$(command -v google-chrome || command -v chromium || true)"
fi
if [ -z "$CHROME" ]; then
  echo "ERROR: Chrome/Chromium not found" >&2
  exit 1
fi

render () {
  local html="$1" pdf="$2"
  echo "== Rendering $pdf =="
  "$CHROME" --headless --disable-gpu --no-pdf-header-footer \
    --print-to-pdf="$pdf" "$html" >/dev/null 2>&1
}

render SRS.html SRS.pdf
render SDD.html SDD.pdf
render TDD_LLD.html TDD_LLD.pdf
render UserGuide.html UserGuide.pdf
render INSA_Security_Submission.html INSA_Security_Submission.pdf

echo "== Building MegaZen-1.0.0-INSA.zip =="
rm -f MegaZen-1.0.0-INSA.zip
zip -q MegaZen-1.0.0-INSA.zip \
  SRS.pdf SDD.pdf TDD_LLD.pdf UserGuide.pdf INSA_Security_Submission.pdf

echo "== Done =="
ls -la SRS.pdf SDD.pdf TDD_LLD.pdf UserGuide.pdf INSA_Security_Submission.pdf \
  MegaZen-1.0.0-INSA.zip