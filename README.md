# Ægir product website

Public static product site for the free Ægir ecosystem. This repository contains only the marketing and documentation assets approved for public distribution. The application implementation and authoritative brand masters remain in the private Ægir source repository.

GitHub Pages publishes `main` / `docs`. `.nojekyll` enables static delivery. No package installation, remote fonts, cookies, data collection or custom deployment workflow is required. For local review, run `python3 -m http.server 8123 --directory docs` and open `http://127.0.0.1:8123/`.

The `scripts/import-rehearsal.py` importer generates `docs/assets/rehearsal.js` from the synthetic route observations in the application repository, commit `afdc2c7`, path `docs/evidence/2026-12-19-sitl-completion/route-observations.txt`. It imports only sampled fields and relative time. The public screenshot sources are the controlled Mac map appearance test, the Field N50 route gallery, physical Field TCP parameter read, and the recorded Mac QuikTune comparison. Actual screenshots are resized/cropped for presentation; observations are unchanged. Precise provenance and licensing are described on `docs/about-demo.html`. Copy new logo derivatives from `Brand/Generated` after updating the single authoritative vector master; do not modify the public copies manually.

Field 0.1.3 and View 0.1.2 were confirmed in the Norwegian and US stores on 27 December 2026. The Mac 0.1.0 submission is separate from the route preview. The preview uses the original Mac 140 screenshot with a centered CSS crop and links to the full capture. The latest route controls are shown as development features. Relay 0.7.0 is available for Linux.
