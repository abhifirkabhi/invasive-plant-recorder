{
const $ = (s, el = document) => el.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SP = Object.fromEntries(SPECIES.map(s => [s.id, s]));

// ---------- settings ----------
const settings = Object.assign({ lang: 'en', collector: '', mode: 'full' }, (() => { try { return JSON.parse(localStorage.getItem('settings')) || {}; } catch { return {}; } })());
const saveSettings = () => { try { localStorage.setItem('settings', JSON.stringify(settings)); } catch {} };
const t = k => (STRINGS[k] ? STRINGS[k][settings.lang] || STRINGS[k].en : k);
const L = obj => (obj ? obj[settings.lang] || obj.en : '');
const spName = id => { const s = SP[id]; return s ? (settings.lang === 'hi' ? `${s.hi} · ${s.en}` : `${s.en} · ${s.hi}`) : t('noName'); };

// ---------- helpers ----------
const pad = n => String(n).padStart(2, '0');
const localIso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}${(() => { const o = -d.getTimezoneOffset(); return (o >= 0 ? '+' : '-') + pad(Math.floor(Math.abs(o) / 60)) + ':' + pad(Math.abs(o) % 60); })()}`;
const newId = () => {
  const d = new Date();
  const ini = (settings.collector || 'XX').split(/\s+/).map(w => w[0] || '').join('').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3) || 'XX';
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `UK-${ini}-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${rnd}`;
};
let toastTimer;
const toast = msg => { const el = $('#toast'); el.textContent = msg; el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => (el.hidden = true), 2200); };
function dialog(msg, okLabel, cancelLabel) {
  return new Promise(res => {
    const d = $('#dialog');
    d.innerHTML = `<div class="sheet"><p>${esc(msg)}</p><div class="row end"><button class="btn ghost" data-v="0">${esc(cancelLabel)}</button><button class="btn danger" data-v="1">${esc(okLabel)}</button></div></div>`;
    d.hidden = false;
    d.onclick = e => { const b = e.target.closest('button'); if (!b) return; d.hidden = true; res(b.dataset.v === '1'); };
  });
}

// ---------- form logic ----------
function visibleGroups(rec) {
  return FIELD_GROUPS.filter(g => !g.showIf || g.showIf(rec))
    .map(g => ({ ...g, fields: g.fields.filter(f => settings.mode === 'full' || f.quick) }))
    .filter(g => g.fields.length);
}
function isEmpty(f, rec) {
  if (f.type === 'gps') return rec.decimalLatitude == null || rec.decimalLongitude == null;
  const v = rec[f.id];
  return v == null || v === '' || (Array.isArray(v) && !v.length);
}
function missing(rec, photos) {
  const m = [];
  PHOTO_SLOTS.filter(s => s.req && (settings.mode === 'full' || s.id === 'habit' || s.id === 'leaf_upper'))
    .forEach(s => { if (!photos.some(p => p.slot === s.id)) m.push(L(s)); });
  visibleGroups(rec).forEach(g => g.fields.forEach(f => { if (f.req && isEmpty(f, rec)) m.push(L(f)); }));
  return m;
}

// ---------- images ----------
async function processImage(file) {
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { bmp = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); }); }
  const W = bmp.width, H = bmp.height;
  const draw = max => { const s = Math.min(1, max / Math.max(W, H)); const c = document.createElement('canvas'); c.width = Math.round(W * s); c.height = Math.round(H * s); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); return c; };
  const big = draw(2560);
  const blob = await new Promise(r => big.toBlob(r, 'image/jpeg', 0.9));
  const small = draw(320);
  const thumb = small.toDataURL('image/jpeg', 0.7);
  // Blur estimate: variance of the Laplacian on a small grey copy.
  const { data, width: w, height: h } = small.getContext('2d').getImageData(0, 0, small.width, small.height);
  const g = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
  let sum = 0, sq = 0, n = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w];
    sum += l; sq += l * l; n++;
  }
  const blur = n ? sq / n - (sum / n) ** 2 : 0;
  return { blob, thumb, width: big.width, height: big.height, blurScore: Math.round(blur), originalName: file.name || '' };
}

async function analyseBlob(blob) { // thumbnail + blur score for an existing JPEG, without re-encoding it
  const p = await processImage(blob);
  return { thumb: p.thumb, blurScore: p.blurScore };
}

// ---------- restore ----------
async function restoreFromZip(file, msg) {
  const entries = await readZip(file);
  const json = entries.find(e => e.name === 'observations.json');
  if (!json) throw new Error('observations.json not found in this file');
  const list = JSON.parse(await json.data.text());
  const media = entries.filter(e => e.name.startsWith('media/'));
  let added = 0, skipped = 0, n = 0;
  for (const r of list) {
    n++; msg.textContent = `${t('restoring')}… ${n}/${list.length}`;
    if (!r || !r.observationID) continue;
    const local = await Store.getObs(r.observationID);
    if (local && (local.updatedAt || '') >= (r.updatedAt || '')) { skipped++; continue; }
    if (local) await Store.deleteObs(r.observationID);
    await Store.saveObs(r);
    for (const m of media.filter(e => e.name.startsWith(`media/${r.observationID}_`))) {
      const base = m.name.slice(6 + r.observationID.length + 1).replace(/\.[a-z0-9]+$/i, '');
      const slot = base.replace(/_\d+$/, '');
      const p = { id: `${r.observationID}_${slot}_r${Math.random().toString(36).slice(2, 7)}`, observationID: r.observationID, slot, restoredFrom: file.name };
      if (slot === 'voice_note') { p.blob = m.data; p.mime = 'audio/' + (m.name.split('.').pop() || 'webm'); }
      else { p.blob = new Blob([m.data], { type: 'image/jpeg' }); Object.assign(p, await analyseBlob(p.blob)); const im = await createImageBitmap(p.blob).catch(() => null); if (im) { p.width = im.width; p.height = im.height; } }
      await Store.savePhoto(p);
    }
    added++;
  }
  return { added, skipped };
}

// ---------- views ----------
const app = $('#app');
let current = null; // { rec, photos, step }

function setNav(active) {
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.dataset.v === active));
  $('#navRecords').textContent = t('records'); $('#navGuide').textContent = t('guide'); $('#navSettings').textContent = t('settings');
  document.documentElement.lang = settings.lang;
  $('#title').textContent = t('appName'); $('#sub').textContent = t('appSub');
}

let routeSeq = 0;
async function viewList() {
  const seq = routeSeq;
  setNav('records');
  const list = await Store.allObs();
  const drafts = list.filter(r => r.status !== 'complete').length;
  const notExp = list.filter(r => !r.exportedAt).length;
  const thumbs = {};
  for (const r of list.slice(0, 60)) { const ph = await Store.photosFor(r.observationID); const p = ph.find(x => x.slot === 'habit') || ph.find(x => x.thumb); thumbs[r.observationID] = p && p.thumb; }
  if (seq !== routeSeq) return;
  app.innerHTML = `
    <section class="hero">
      <button class="btn big" id="new">＋ ${esc(t('newObs'))}</button>
      <div class="stats"><span><b>${list.length}</b> ${esc(t('total'))}</span><span><b>${drafts}</b> ${esc(t('drafts'))}</span><span><b>${notExp}</b> ${esc(t('notExported'))}</span></div>
    </section>
    ${list.length ? '' : `<p class="empty">${esc(t('empty'))}</p>`}
    <ul class="cards">${list.map(r => `
      <li><a href="#obs-${encodeURIComponent(r.observationID)}" class="card">
        ${thumbs[r.observationID] ? `<img src="${thumbs[r.observationID]}" alt="">` : '<div class="noimg"></div>'}
        <div><b>${esc(spName(r.scientificName))}</b>
        <small>${esc(SP[r.scientificName]?.sci || '')}</small>
        <small>${esc((r.eventDate || '').slice(0, 16).replace('T', ' '))} · ${esc(r.locality || r.observationID)}</small>
        <span class="chips"><i class="${r.status === 'complete' ? 'ok' : 'warn'}">${esc(t(r.status === 'complete' ? 'complete' : 'incomplete'))}</i>${r.exportedAt ? `<i>${esc(t('exported'))}</i>` : ''}</span></div>
      </a></li>`).join('')}</ul>
    <section class="panel">
      <h2>${esc(t('export'))}</h2>
      <p class="muted">${esc(t('exportNote'))}</p>
      <div class="row"><button class="btn" id="expNew">${esc(t('exportNew'))}</button><button class="btn ghost" id="expAll">${esc(t('exportAll'))}</button></div>
      <p id="expMsg" class="muted"></p>
    </section>`;
  $('#new').onclick = startNew;
  $('#expNew').onclick = () => exportData(false);
  $('#expAll').onclick = () => exportData(true);
}

async function startNew() {
  const d = new Date();
  const rec = { observationID: newId(), recordedBy: settings.collector, eventDate: localIso(d), createdAt: d.toISOString(), status: 'draft', formMode: settings.mode, appVersion: APP_VERSION };
  await Store.saveObs(rec);
  location.hash = `#edit-${encodeURIComponent(rec.observationID)}`;
  getGps(rec, true);
}

async function viewEdit(id) {
  setNav('records');
  const rec = await Store.getObs(id);
  if (!rec) { location.hash = '#records'; return; }
  const photos = await Store.photosFor(id);
  if (!current || current.rec.observationID !== id) current = { rec, photos, step: 0 };
  else { current.rec = rec; current.photos = photos; }
  renderStep();
}

function steps() { return ['photos', ...visibleGroups(current.rec).map(g => g.id), 'review']; }

function renderStep() {
  const { rec, photos } = current;
  const st = steps();
  current.step = Math.min(current.step, st.length - 1);
  const key = st[current.step];
  const groups = visibleGroups(rec);
  const label = k => k === 'photos' ? t('photos') : k === 'review' ? t('review') : L(groups.find(g => g.id === k));
  let body = '';
  if (key === 'photos') body = photoStep();
  else if (key === 'review') body = reviewStep();
  else body = groups.find(g => g.id === key).fields.map(fieldHtml).join('');
  app.innerHTML = `
    <div class="obsid"><small>${esc(t('obsId'))}</small><b>${esc(rec.observationID)}</b></div>
    <ol class="steps scroll">${st.map((k, i) => `<li><button class="${i === current.step ? 'on' : ''} ${stepDone(k) ? 'done' : ''}" data-step="${i}">${esc(label(k))}</button></li>`).join('')}</ol>
    <section class="step"><h2>${esc(label(key))}</h2>${body}</section>
    <div class="bar">
      <button class="btn ghost" id="prev" ${current.step === 0 ? 'disabled' : ''}>${esc(t('back'))}</button>
      <small class="muted">${esc(t('autosave'))}</small>
      ${key === 'review' ? `<button class="btn" id="finish">${esc(missing(rec, photos).length ? t('saveDraft') : t('done'))}</button>` : `<button class="btn" id="nextb">${esc(t('next'))}</button>`}
    </div>`;
  app.querySelectorAll('[data-step]').forEach(b => (b.onclick = () => { current.step = +b.dataset.step; renderStep(); scrollTo(0, 0); }));
  $('#prev').onclick = () => { current.step--; renderStep(); scrollTo(0, 0); };
  if ($('#nextb')) $('#nextb').onclick = () => { current.step++; renderStep(); scrollTo(0, 0); };
  if ($('#finish')) $('#finish').onclick = finish;
  bindStep(key);
  const on = app.querySelector('.steps .on'); if (on) on.parentElement.parentElement.scrollLeft = on.parentElement.offsetLeft - 16;
}

function stepDone(k) {
  const { rec, photos } = current;
  if (k === 'photos') return photos.some(p => p.slot === 'habit');
  if (k === 'review') return rec.status === 'complete';
  const g = visibleGroups(rec).find(g => g.id === k);
  return g && g.fields.every(f => !f.req || !isEmpty(f, rec));
}

function photoStep() {
  const slots = settings.mode === 'full' ? PHOTO_SLOTS : PHOTO_SLOTS.filter(s => ['habit', 'habitat', 'leaf_upper', 'flower', 'fruit_seed'].includes(s.id));
  return `<div class="slots">${slots.map(s => {
    const ph = current.photos.filter(p => p.slot === s.id);
    return `<div class="slot ${ph.length ? 'has' : ''}">
      <div class="slothead"><b>${esc(L(s))}${s.req ? ` <em>${esc(t('required'))}</em>` : ''}</b><small>${esc(L(s.tip))}</small></div>
      <div class="thumbs">${ph.map(p => `<figure><img src="${p.thumb}" alt=""><button class="x" data-del="${esc(p.id)}" aria-label="remove">×</button>${p.blurScore < 60 ? `<figcaption>${esc(t('blurry'))}</figcaption>` : ''}</figure>`).join('')}</div>
      <div class="row">
        <label class="btn small">${esc(t('addPhoto'))}<input type="file" accept="image/*" capture="environment" data-slot="${s.id}" hidden></label>
        <label class="btn small ghost">${esc(t('fromGallery'))}<input type="file" accept="image/*" multiple data-slot="${s.id}" hidden></label>
      </div></div>`;
  }).join('')}</div>`;
}

function fieldHtml(f) {
  const rec = current.rec;
  const lab = `<span class="lab">${esc(L(f))}${f.unit ? ` (${esc(f.unit)})` : ''}${f.req ? ' <em>*</em>' : ''}</span>${f.hint ? `<small class="muted">${esc(L(f.hint))}</small>` : ''}`;
  const v = rec[f.id];
  switch (f.type) {
    case 'number':
      return `<label class="field">${lab}<input type="number" inputmode="decimal" step="any" min="${f.min ?? ''}" max="${f.max ?? ''}" data-f="${f.id}" value="${esc(v ?? '')}"></label>`;
    case 'text':
      return `<label class="field">${lab}<input type="text" data-f="${f.id}" value="${esc(v ?? '')}"></label>`;
    case 'textarea':
      return `<label class="field">${lab}<textarea rows="3" data-f="${f.id}">${esc(v ?? '')}</textarea></label>` +
        (f.id === 'occurrenceRemarks' ? voiceHtml() : '');
    case 'select': case 'compass':
      { const pics = !!ICONS[f.id];
      return `<div class="field">${lab}<div class="chipset ${f.swatches ? 'sw' : ''} ${pics ? 'pics' : ''}">${f.options.map(op => `<button type="button" class="chip ${pics ? 'pic' : ''} ${v === op.v ? 'on' : ''}" data-pick="${f.id}" data-v="${esc(op.v)}">${f.swatches ? `<span class="dot c-${op.v}"></span>` : ''}${pics ? iconSvg(f.id, op.v) : ''}<span>${esc(L(op))}</span></button>`).join('')}</div>
        ${f.type === 'compass' ? `<button type="button" class="btn small ghost" id="compass">${esc(t('compass'))}</button><small id="compassMsg" class="muted"></small>` : ''}</div>`; }
    case 'multi':
      return `<div class="field">${lab}<div class="chipset">${f.options.map(op => `<button type="button" class="chip ${(v || []).includes(op.v) ? 'on' : ''}" data-multi="${f.id}" data-v="${esc(op.v)}">${esc(L(op))}</button>`).join('')}</div></div>`;
    case 'gps':
      return `<div class="field">${lab}
        <button type="button" class="btn small" id="gpsBtn">${esc(t('getGps'))}</button> <small id="gpsMsg" class="muted"></small>
        <div class="grid2">
          <label>${esc(t('lat'))}<input type="number" step="any" inputmode="decimal" data-f="decimalLatitude" value="${esc(rec.decimalLatitude ?? '')}"></label>
          <label>${esc(t('lon'))}<input type="number" step="any" inputmode="decimal" data-f="decimalLongitude" value="${esc(rec.decimalLongitude ?? '')}"></label>
          <label>${esc(t('acc'))}<input type="number" step="any" inputmode="decimal" data-f="coordinateUncertaintyInMeters" value="${esc(rec.coordinateUncertaintyInMeters ?? '')}"></label>
          <label>${esc(t('elev'))}<input type="number" step="any" inputmode="decimal" data-f="elevationM" value="${esc(rec.elevationM ?? '')}"></label>
        </div></div>`;
    case 'species':
      return speciesHtml(v);
  }
  return '';
}

function voiceHtml() {
  const vn = current.photos.filter(p => p.slot === 'voice_note');
  return `<div class="field"><span class="lab">${esc(t('voiceNote'))}</span>
    ${vn.map(p => `<div class="row"><audio controls src="${URL.createObjectURL(p.blob)}"></audio><button class="x inline" data-del="${esc(p.id)}" aria-label="remove">×</button></div>`).join('')}
    <label class="btn small ghost">${esc(t('recordVoice'))}<input type="file" accept="audio/*" capture data-voice="1" hidden></label></div>`;
}

function speciesHtml(v) {
  const sug = current.suggestions || [];
  const modelBox = IDModel.ready
    ? `<div class="model"><b>${esc(t('modelSuggest'))}</b>${sug.length && sug[0].score >= IDModel.threshold ? sug.slice(0, 3).map(s => `<button type="button" class="chip" data-sp="${esc(s.id)}">${esc(spName(s.id))} ${Math.round(s.score * 100)}%</button>`).join('') : `<p>${esc(t('modelUnsure'))}</p>`}</div>`
    : `<div class="model off">${esc(t('modelNone'))}</div>`;
  const row = s => `<li><button type="button" class="sp ${v === s.id ? 'on' : ''}" data-sp="${s.id}" data-q="${esc((s.en + ' ' + s.hi + ' ' + s.sci + ' ' + (s.local || '')).toLowerCase())}">
      <b>${esc(settings.lang === 'hi' ? s.hi : s.en)}</b> <span>${esc(settings.lang === 'hi' ? s.en : s.hi)}</span><i>${esc(s.sci)}</i></button></li>`;
  return `${modelBox}
    <div class="field"><span class="lab">${esc(t('guide'))} <em>*</em></span>
    <input type="search" id="spq" placeholder="${esc(t('search'))}">
    <h3>${esc(t('targets'))}</h3><ul class="splist">${SPECIES.filter(s => s.role === 'target').map(row).join('')}</ul>
    <h3>${esc(t('lookalikes'))}</h3><ul class="splist">${SPECIES.filter(s => s.role === 'lookalike').map(row).join('')}</ul>
    <h3>${esc(t('other'))}</h3><ul class="splist">${SPECIES.filter(s => s.role === 'other').map(row).join('')}</ul></div>`;
}

function reviewStep() {
  const { rec, photos } = current;
  const m = missing(rec, photos);
  const rows = visibleGroups(rec).flatMap(g => g.fields.map(f => {
    let v;
    if (f.type === 'gps') v = rec.decimalLatitude != null ? `${rec.decimalLatitude}, ${rec.decimalLongitude} (±${rec.coordinateUncertaintyInMeters ?? '?'} m)` : '';
    else if (f.type === 'species') v = rec[f.id] ? spName(rec[f.id]) : '';
    else if (f.options) v = [].concat(rec[f.id] ?? []).map(x => L(f.options.find(o => o.v === x))).join(', ');
    else v = rec[f.id] ?? '';
    return `<tr><th>${esc(L(f))}</th><td>${esc(v)}${f.unit && v !== '' ? ' ' + esc(f.unit) : ''}</td></tr>`;
  }));
  return `${m.length ? `<div class="warnbox"><b>${esc(t('missing'))}:</b> ${esc(m.join(', '))}</div>` : `<div class="okbox">${esc(t('complete'))} ✓</div>`}
    <div class="thumbs big">${photos.filter(p => p.thumb).map(p => `<img src="${p.thumb}" alt="${esc(p.slot)}">`).join('')}</div>
    <table class="review">${rows.join('')}</table>
    <button class="btn danger ghost" id="delObs">${esc(t('del'))}</button>`;
}

let saveTimer;
const persist = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => { current.rec.updatedAt = new Date().toISOString(); Store.saveObs(current.rec); }, 250); };

function bindStep(key) {
  const rec = current.rec;
  app.querySelectorAll('[data-f]').forEach(el => (el.oninput = () => {
    const raw = el.value;
    rec[el.dataset.f] = el.type === 'number' ? (raw === '' ? null : Number(raw)) : raw;
    if (el.dataset.f === 'decimalLatitude' || el.dataset.f === 'decimalLongitude') rec.georeferenceSource = 'manual';
    persist();
  }));
  app.querySelectorAll('[data-pick]').forEach(b => (b.onclick = () => {
    const f = b.dataset.pick; rec[f] = rec[f] === b.dataset.v ? null : b.dataset.v;
    b.parentElement.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c.dataset.v === rec[f]));
    persist();
    if (f === 'lifeStage') renderStep(); // flower/seed steps depend on it
  }));
  app.querySelectorAll('[data-multi]').forEach(b => (b.onclick = () => {
    const f = b.dataset.multi, set = new Set(rec[f] || []);
    if (set.has(b.dataset.v)) set.delete(b.dataset.v); else {
      if (b.dataset.v === 'none') set.clear(); else set.delete('none');
      set.add(b.dataset.v);
    }
    rec[f] = [...set];
    b.parentElement.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', set.has(c.dataset.v)));
    persist();
  }));
  app.querySelectorAll('[data-sp]').forEach(b => (b.onclick = () => {
    rec.scientificName = b.dataset.sp;
    if (current.suggestions?.length) { rec.modelVersion = IDModel.version; rec.modelTop3 = current.suggestions.slice(0, 3); }
    app.querySelectorAll('.sp').forEach(c => c.classList.toggle('on', c.dataset.sp === rec.scientificName));
    persist();
  }));
  const q = $('#spq');
  if (q) q.oninput = () => { const s = q.value.trim().toLowerCase(); app.querySelectorAll('.sp').forEach(b => (b.parentElement.hidden = s && !b.dataset.q.includes(s))); };
  app.querySelectorAll('input[type=file][data-slot]').forEach(inp => (inp.onchange = async () => {
    for (const file of inp.files) {
      const p = await processImage(file);
      Object.assign(p, { id: `${rec.observationID}_${inp.dataset.slot}_${Date.now().toString(36)}`, observationID: rec.observationID, slot: inp.dataset.slot, takenAt: new Date().toISOString() });
      await Store.savePhoto(p);
      current.photos.push(p);
    }
    if (IDModel.ready) current.suggestions = await IDModel.predict(current.photos.filter(p => p.slot !== 'voice_note'));
    renderStep();
  }));
  app.querySelectorAll('input[data-voice]').forEach(inp => (inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    const p = { id: `${rec.observationID}_voice_${Date.now().toString(36)}`, observationID: rec.observationID, slot: 'voice_note', blob: f, mime: f.type, takenAt: new Date().toISOString() };
    await Store.savePhoto(p); current.photos.push(p); renderStep();
  }));
  app.querySelectorAll('[data-del]').forEach(b => (b.onclick = async () => {
    await Store.deletePhoto(b.dataset.del);
    current.photos = current.photos.filter(p => p.id !== b.dataset.del);
    renderStep();
  }));
  if ($('#gpsBtn')) { $('#gpsBtn').onclick = () => getGps(rec); if (rec._gpsPending) $('#gpsMsg').textContent = t('gpsWorking'); }
  if ($('#compass')) $('#compass').onclick = () => readCompass(rec);
  if ($('#delObs')) $('#delObs').onclick = async () => {
    if (await dialog(t('delConfirm'), t('del'), t('cancel'))) { await Store.deleteObs(rec.observationID); current = null; location.hash = '#records'; }
  };
}

async function finish() {
  const m = missing(current.rec, current.photos);
  current.rec.status = m.length ? 'draft' : 'complete';
  current.rec.updatedAt = new Date().toISOString();
  await Store.saveObs(current.rec);
  toast(t('saved'));
  current = null;
  location.hash = '#records';
}

// ---------- GPS & compass ----------
function getGps(rec, silent) {
  if (!('geolocation' in navigator)) { if (!silent) toast(t('gpsFail')); return; }
  rec._gpsPending = true;
  const msg = () => $('#gpsMsg');
  if (msg()) msg().textContent = t('gpsWorking');
  let best = null;
  const stop = () => { navigator.geolocation.clearWatch(w); clearTimeout(timer); delete rec._gpsPending; };
  const apply = async () => {
    stop();
    if (!best) { if (msg()) msg().textContent = t('gpsFail'); return; }
    const c = best.coords;
    const r = (await Store.getObs(rec.observationID)) || rec;
    Object.assign(r, { decimalLatitude: +c.latitude.toFixed(6), decimalLongitude: +c.longitude.toFixed(6), coordinateUncertaintyInMeters: Math.round(c.accuracy), georeferenceSource: 'device GPS' });
    if (c.altitude != null) r.elevationM = Math.round(c.altitude);
    await Store.saveObs(r);
    if (current && current.rec.observationID === r.observationID) { Object.assign(current.rec, r); delete current.rec._gpsPending; if (steps()[current.step] === 'location') renderStep(); }
  };
  const w = navigator.geolocation.watchPosition(p => {
    if (!best || p.coords.accuracy < best.coords.accuracy) best = p;
    if (msg()) msg().textContent = `±${Math.round(best.coords.accuracy)} m…`;
    if (best.coords.accuracy <= 10) apply();
  }, () => { if (!best) apply(); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
  const timer = setTimeout(apply, 25000);
}

async function readCompass(rec) {
  const msg = $('#compassMsg');
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) await DeviceOrientationEvent.requestPermission();
  } catch {}
  let got = false;
  const handler = e => {
    let h = e.webkitCompassHeading ?? (e.absolute && e.alpha != null ? 360 - e.alpha : null);
    if (h == null) return;
    got = true;
    window.removeEventListener('deviceorientationabsolute', handler); window.removeEventListener('deviceorientation', handler);
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    rec.aspect = dirs[Math.round(h / 45) % 8]; rec.aspectDegrees = Math.round(h);
    persist(); renderStep();
  };
  window.addEventListener('deviceorientationabsolute', handler); window.addEventListener('deviceorientation', handler);
  setTimeout(() => { if (!got) { window.removeEventListener('deviceorientationabsolute', handler); window.removeEventListener('deviceorientation', handler); if (msg) msg.textContent = t('compassFail'); } }, 3000);
}

// ---------- detail ----------
async function viewObs(id) {
  setNav('records');
  current = null;
  const rec = await Store.getObs(id);
  if (!rec) { location.hash = '#records'; return; }
  current = { rec, photos: await Store.photosFor(id), step: 99 };
  renderStep(); // opens on the review step
}

// ---------- species guide ----------
function viewGuide() {
  setNav('guide');
  app.innerHTML = `<h2>${esc(t('targets'))}</h2><ul class="guide">${SPECIES.filter(s => s.role === 'target').map(s => `
    <li><h3>${esc(settings.lang === 'hi' ? s.hi : s.en)} <span>${esc(settings.lang === 'hi' ? s.en : s.hi)}</span></h3><i>${esc(s.sci)}</i>
    ${s.local ? `<p class="muted">${esc(s.local)}</p>` : ''}
    <dl><dt>${esc(t('where'))}</dt><dd>${esc(L(s.where))}</dd><dt>${esc(t('why'))}</dt><dd>${esc(L(s.why))}</dd>
    <dt>${esc(t('lookalike'))}</dt><dd>${(s.lookalikes || []).map(id => esc(SP[id].sci)).join(', ')}</dd></dl></li>`).join('')}</ul>`;
}

// ---------- settings ----------
async function viewSettings() {
  const seq = routeSeq;
  setNav('settings');
  const u = await Store.usage();
  const persisted = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted().catch(() => false) : false;
  if (seq !== routeSeq) return;
  app.innerHTML = `<section class="panel">
    <div class="field"><span class="lab">${esc(t('language'))}</span><div class="chipset">
      <button class="chip ${settings.lang === 'en' ? 'on' : ''}" data-lang="en">English</button><button class="chip ${settings.lang === 'hi' ? 'on' : ''}" data-lang="hi">हिंदी</button></div>
      ${settings.lang === 'hi' ? `<small class="muted">${esc(t('hiReview'))}</small>` : ''}</div>
    <label class="field"><span class="lab">${esc(t('collector'))}</span><input type="text" id="collector" value="${esc(settings.collector)}"></label>
    <div class="field"><span class="lab">${esc(t('mode'))}</span><div class="chipset col">
      <button class="chip ${settings.mode === 'quick' ? 'on' : ''}" data-mode="quick">${esc(t('quick'))}</button>
      <button class="chip ${settings.mode === 'full' ? 'on' : ''}" data-mode="full">${esc(t('full'))}</button></div></div>
    <div class="field"><span class="lab">${esc(t('storage'))}</span>
      <p>${u ? `${(u.usage / 1048576).toFixed(1)} MB / ${(u.quota / 1048576 / 1024).toFixed(1)} GB` : '—'}</p>
      <p class="muted">${esc(persisted ? t('persistOk') : t('persistNo'))}</p></div>
    <div class="field"><span class="lab">${esc(t('restore'))}</span><small class="muted">${esc(t('restoreNote'))}</small>
      <label class="btn ghost">${esc(t('chooseZip'))}<input type="file" accept=".zip,application/zip" id="restoreFile" hidden></label><p id="restoreMsg" class="muted"></p></div>
    ${deferredInstall ? `<button class="btn" id="install">${esc(t('install'))}</button>` : ''}
    <p><a href="review.html">${esc(t('reviewLink'))}</a></p>
    <p class="muted">v${APP_VERSION} · ID model: ${esc(IDModel.version || 'none yet')}</p></section>`;
  app.querySelectorAll('[data-lang]').forEach(b => (b.onclick = () => { settings.lang = b.dataset.lang; saveSettings(); viewSettings(); }));
  app.querySelectorAll('[data-mode]').forEach(b => (b.onclick = () => { settings.mode = b.dataset.mode; saveSettings(); viewSettings(); }));
  $('#collector').oninput = e => { settings.collector = e.target.value.trim(); saveSettings(); };
  $('#restoreFile').onchange = async e => {
    const f = e.target.files[0], m = $('#restoreMsg'); if (!f) return;
    try { const r = await restoreFromZip(f, m); m.textContent = `${t('restored')}: ${r.added} · ${t('restoreSkipped')}: ${r.skipped}`; }
    catch (err) { m.textContent = `${t('restoreFail')}: ${err.message}`; }
  };
  if ($('#install')) $('#install').onclick = () => deferredInstall.prompt();
}

// ---------- export ----------
const csvCell = v => { const s = v == null ? '' : Array.isArray(v) ? v.join('|') : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const toCsv = (cols, rows) => '﻿' + [cols.join(','), ...rows.map(r => cols.map(c => csvCell(r[c])).join(','))].join('\r\n');

async function exportData(all) {
  const msg = $('#expMsg');
  const list = (await Store.allObs()).filter(r => all || !r.exportedAt);
  if (!list.length) { msg.textContent = t('nothingToExport'); return; }
  const files = [], photoRows = [];
  const fieldIds = FIELD_GROUPS.flatMap(g => g.fields).filter(f => !['gps', 'species'].includes(f.type)).map(f => f.id);
  const rows = [];
  for (const r of list) {
    const media = await Store.photosFor(r.observationID);
    const names = [];
    const counts = {};
    for (const p of media) {
      counts[p.slot] = (counts[p.slot] || 0) + 1;
      const ext = p.slot === 'voice_note' ? ((p.mime || '').split('/')[1] || 'audio').replace(/[^a-z0-9]/g, '') : 'jpg';
      const name = `media/${r.observationID}_${p.slot}_${counts[p.slot]}.${ext}`;
      files.push({ name, data: p.blob });
      names.push(name);
      photoRows.push({ file: name, observationID: r.observationID, siteID: r.siteID, slot: p.slot, label: r.scientificName, scientificName: SP[r.scientificName]?.sci, lifeStage: r.lifeStage, identificationConfidence: r.identificationConfidence, width: p.width, height: p.height, blurScore: p.blurScore, takenAt: p.takenAt });
    }
    const s = SP[r.scientificName];
    const row = {
      occurrenceID: r.observationID, basisOfRecord: 'HumanObservation', recordedBy: r.recordedBy, eventDate: r.eventDate,
      scientificName: s?.sci, taxonKey: r.scientificName, vernacularName: s ? `${s.en}; ${s.hi}` : '', classRole: s?.role,
      identificationConfidence: r.identificationConfidence, localName: r.localName,
      decimalLatitude: r.decimalLatitude, decimalLongitude: r.decimalLongitude, coordinateUncertaintyInMeters: r.coordinateUncertaintyInMeters,
      minimumElevationInMeters: r.elevationM, georeferenceSource: r.georeferenceSource, geodeticDatum: 'WGS84',
      country: 'India', countryCode: 'IN', stateProvince: 'Uttarakhand', locality: r.locality,
      associatedTaxa: (r.associatedSpecies || '').split(/\n+/).map(x => x.trim()).filter(Boolean).join(' | '),
      associatedMedia: names.join(' | '), status: r.status, formMode: r.formMode, aspectDegrees: r.aspectDegrees,
      modelVersion: r.modelVersion, modelTop3: r.modelTop3, appVersion: r.appVersion, updatedAt: r.updatedAt
    };
    fieldIds.forEach(id => { if (!(id in row)) row[id] = r[id]; });
    rows.push(row);
    msg.textContent = `${t('exporting')}… ${rows.length}/${list.length}`;
  }
  const cols = Object.keys(rows[0]);
  files.push({ name: 'observations.csv', data: toCsv(cols, rows) });
  files.push({ name: 'photos.csv', data: toCsv(Object.keys(photoRows[0] || { file: 1 }), photoRows) });
  files.push({ name: 'observations.json', data: JSON.stringify(list.map(({ _gpsPending, ...r }) => r), null, 1) });
  files.push({ name: 'data_dictionary.csv', data: toCsv(['field', 'group', 'type', 'unit', 'required', 'label_en', 'label_hi', 'allowed_values'],
    FIELD_GROUPS.flatMap(g => g.fields.map(f => ({ field: f.id, group: g.id, type: f.type, unit: f.unit, required: f.req ? 'yes' : '', label_en: f.en, label_hi: f.hi, allowed_values: (f.options || []).map(o => o.v).join('|') })))) });
  files.push({ name: 'species.csv', data: toCsv(['id', 'scientificName', 'role', 'en', 'hi', 'local'], SPECIES.map(s => ({ id: s.id, scientificName: s.sci, role: s.role, en: s.en, hi: s.hi, local: s.local }))) });
  const blob = await makeZip(files, (i, n) => (msg.textContent = `${t('exporting')}… ${i}/${n}`));
  const d = new Date();
  const name = `invasive-records_${(settings.collector || 'collector').replace(/[^A-Za-z0-9]+/g, '-')}_${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.zip`;
  const file = new File([blob], name, { type: 'application/zip' });
  let shared = false;
  if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer:coarse)').matches) {
    try { await navigator.share({ files: [file], title: name }); shared = true; } catch {}
  }
  if (!shared) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  const now = new Date().toISOString();
  for (const r of list) { r.exportedAt = now; await Store.saveObs(r); }
  msg.textContent = `${name} · ${(blob.size / 1048576).toFixed(1)} MB`;
  setTimeout(viewList, 1500);
}

// ---------- routing ----------
function route() {
  routeSeq++;
  const h = decodeURIComponent(location.hash.slice(1));
  if (h.startsWith('edit-')) return viewEdit(h.slice(5));
  if (h.startsWith('obs-')) return viewObs(h.slice(4));
  current = null;
  if (h === 'guide') return viewGuide();
  if (h === 'settings') return viewSettings();
  return viewList();
}
let deferredInstall = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; });
const net = () => { const b = $('#net'); b.hidden = navigator.onLine; b.textContent = t('offline'); };
addEventListener('online', net); addEventListener('offline', net);
addEventListener('hashchange', route);
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
Store.persist();
IDModel.load().finally(() => { net(); if (!settings.collector && location.hash !== '#settings') location.hash = '#settings'; else route(); });
}
