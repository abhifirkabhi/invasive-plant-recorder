// Identification model slot.
// No model ships yet: there is no training data. When one is trained (roadmap Step 6),
// implement load() and predict() here, e.g. with TensorFlow.js / LiteRT or ONNX Runtime Web,
// and put the model files in /model/ so the service worker caches them for offline use.
//
// predict(photos) receives [{ slot: 'leaf_upper', blob: Blob }, ...] for one observation
// and must resolve to a ranked list: [{ id: 'lantana_camara', score: 0.91 }, ...]
// where id matches an entry in species.js. The app shows the top 3 as suggestions,
// keeps the collector's own choice as the label, and stores the suggestions with the
// record (modelVersion, modelTop3) so model and human answers can be compared later.
window.IDModel = {
  version: null,          // e.g. 'uk-pilot-v1'; null means no model installed
  threshold: 0.6,         // below this, show "not sure" and ask for another organ photo
  ready: false,
  async load() {
    // Example later:
    // this.session = await ort.InferenceSession.create('model/uk-pilot-v1.onnx');
    // this.version = 'uk-pilot-v1'; this.ready = true;
    this.ready = false;
    return this.ready;
  },
  async predict(photos) {
    if (!this.ready) return [];
    // 1. score each organ photo, 2. average or weight scores per species (multi-photo fusion),
    // 3. optionally adjust with the context model (habitat, elevation, life stage).
    return [];
  }
};
