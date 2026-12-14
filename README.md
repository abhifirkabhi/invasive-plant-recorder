# Invasive Plant Recorder (Uttarakhand pilot), v0.2.0

An offline-first web app (PWA) for collecting field records of the 12 pilot invasive species and their native look-alikes, following the roadmap's photo protocol (Step 2) and metadata schema (Step 3). It is the data-collection front end; species identification plugs in later through `model.js`.

## What it does
- **Guided photos** per observation: scale card, whole plant, habitat, leaf upper/under, leaf arrangement, stem, flower, fruit/seed, root. Photos are resized to 2560 px JPEG and given a blur check.
- **Observation ID** generated per record (e.g. `UK-AK-20261214-W9NR`) to write on the scale card.
- **Full Step 3 schema**: species and confidence, GPS (best fix within 25 s, or manual), plant, stem, leaf, flower (when flowering), fruit/seed (when fruiting), invasion, habitat and associated species, microclimate (with phone-compass aspect), disturbance, management, notes and an optional voice note.
- **Quick mode** (farmers, about 1 minute) and **Full mode** (ecologists, all traits).
- **Hindi and English**, switchable in Settings. Hindi text is a first draft and needs review by a native speaker.
- **Offline**: the app shell is cached by a service worker; records and photos are stored on the phone in IndexedDB and autosave on every change.
- **Export** to one .zip: `observations.csv` (Darwin Core column names), `observations.json`, `photos.csv` (one row per image with species label, organ slot, site and life stage: a ready training manifest), `media/` (files named `<observationID>_<slot>_<n>.jpg`), `data_dictionary.csv`, `species.csv`. On Android it opens the share sheet (Drive, WhatsApp, email); elsewhere it downloads.
- **Picture buttons** for leaf shape, leaf edge, arrangement, simple/compound, growth form, life stage, habitat and light, so collectors can tap a drawing instead of reading botanical terms.
- **Restore from export** (Settings): load an export .zip back onto a new or reset phone. Newer local edits are kept.
- **Expert review page** (`review.html`, for a computer): load one or more export zips, view every photo large, confirm or correct the species and life stage, flag bad photos, and export. A record counts as verified when two reviewers agree; disagreements show as disputed for a third opinion. Reviewers share work by exchanging `reviews_*.json`. The export holds `verifications.csv`, `training_manifest.csv` (verified photos only, with a train/test split by site so a patch never lands in both), the photos and `reviews.json`. Nothing is uploaded; it runs in the browser.
- **Species guide** for the 12 targets with local names, where found, why they matter and look-alikes.

## Adding the identification model later
`model.js` defines `IDModel.load()` and `IDModel.predict(photos)`. Once a model is trained from exported data, implement these (TensorFlow.js/LiteRT or ONNX Runtime Web), put model files in `model/`, and the species step will show the top 3 suggestions, a "not sure, add another organ photo" prompt under the threshold, and store `modelVersion` and `modelTop3` with each record for comparison against expert labels.

## Running it
It is plain HTML/JS with no build step.
- **On a computer**: in this folder run `python -m http.server 8000`, then open http://localhost:8000.
- **On phones**: it must be served over HTTPS (any static host: GitHub Pages, Netlify, Cloudflare Pages). Open the URL once with signal, then use "Add to home screen"; after that it works with no signal.
- When you change any file, bump `VERSION` in `sw.js` so installed phones update.

## Known limits of this prototype
- Data lives only on the phone until exported: export regularly. There is no server sync yet (roadmap Step 7); exports and reviews move as files.
- Photo EXIF is not kept (GPS and time are stored in the record instead).
- Local and Hindi names for species need confirming with farmers and the expert panel.
