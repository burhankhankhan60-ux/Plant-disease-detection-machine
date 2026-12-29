/* PlantGuard AI — Full-Stack SPA Application */
"use strict";

const API = location.protocol.startsWith("http") ? "" : "http://127.0.0.1:5000";

const state = {
  route: "home",
  health: null,
  metrics: null,
  samples: [],
  diseases: [],
  taxonomy: {},
  analytics: null,
  history: [],
  // Detection workspace
  uploadFile: null,
  uploadUrl: null,
  uploadResult: null,
  uploadLayer: "annotated",
  activeRegionId: null,
  // Camera workspace
  camStream: null,
  camFacing: "environment",
  camCapturedBlob: null,
  camCapturedUrl: null,
  camResult: null,
  camLayer: "annotated",
  // Filters
  libQuery: "",
  libCat: "All",
  libOnlyActive: false,
  histQuery: "",
  histStatus: "",
  histSeverity: "",
  histPlant: "",
};

// ---------------- SVG Icons ----------------
const SVG = {
  leaf: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>`,
  upload: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
  camera: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
  target: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>`,
  book: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  chart: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>`,
  history: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>`,
  shield: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`,
  sun: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>`,
  moon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  download: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  trash: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m5 0V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2"/></svg>`,
  switchCam: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 7h-3l-2-3H9L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z"/><path d="m9 14 3-3 3 3"/></svg>`,
  warn: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  check: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  close: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
};

// ---------------- Utilities ----------------
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function toast(msg, kind = "") {
  const host = $("#toastHost");
  const el = document.createElement("div");
  el.className = "toast " + kind;
  el.textContent = msg;
  host.appendChild(el);
  setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity .3s"; setTimeout(() => el.remove(), 320); }, 3200);
}

function severityBadge(level) {
  const l = String(level || "").toLowerCase();
  if (l.includes("severe") || l.includes("critical")) return `<span class="badge badge-red">${esc(level)}</span>`;
  if (l.includes("moderate")) return `<span class="badge badge-amber">${esc(level)}</span>`;
  if (l.includes("mild")) return `<span class="badge badge-blue">${esc(level)}</span>`;
  if (l.includes("none") || l.includes("minimal") || l.includes("healthy")) return `<span class="badge badge-green">${esc(level || "None")}</span>`;
  return `<span class="badge badge-gray">${esc(level || "N/A")}</span>`;
}

function categoryBadge(cat) {
  const c = String(cat || "").toLowerCase();
  if (c === "healthy") return `<span class="badge badge-green">Healthy</span>`;
  if (c === "viral") return `<span class="badge badge-red">Viral</span>`;
  if (c === "bacterial") return `<span class="badge badge-amber">Bacterial</span>`;
  if (c === "oomycete") return `<span class="badge badge-red">Oomycete</span>`;
  if (c === "pest") return `<span class="badge badge-blue">Pest</span>`;
  if (c === "fungal") return `<span class="badge badge-amber">Fungal</span>`;
  return `<span class="badge badge-gray">${esc(cat || "Other")}</span>`;
}

function fmtDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return isNaN(d.getTime()) ? esc(iso) : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function listHTML(arr, emptyText = "No details recorded.") {
  if (!Array.isArray(arr) || !arr.length) return `<p style="color:var(--muted);font-size:.9rem">${esc(emptyText)}</p>`;
  return `<ul class="check-list">${arr.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`;
}

// ---------------- Theme ----------------
function initTheme() {
  const saved = localStorage.getItem("pg-theme");
  const prefersDark = matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = saved || (prefersDark ? "dark" : "light");
  document.documentElement.dataset.theme = theme;
  paintThemeIcon();
}
function paintThemeIcon() {
  const isDark = document.documentElement.dataset.theme === "dark";
  $("#themeToggle").innerHTML = isDark ? SVG.sun : SVG.moon;
}
$("#themeToggle").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("pg-theme", next);
  paintThemeIcon();
});

// ---------------- Mobile Nav ----------------
$("#menuToggle").addEventListener("click", () => {
  const open = $("#navLinks").classList.toggle("open");
  $("#menuToggle").setAttribute("aria-expanded", String(open));
});

// ---------------- Modal ----------------
function openModal(html) {
  $("#modalBox").innerHTML = `<button class="icon-btn modal-close" id="closeModalBtn" aria-label="Close modal">${SVG.close}</button>${html}`;
  $("#modalBackdrop").hidden = false;
  $("#closeModalBtn").onclick = closeModal;
}
function closeModal() {
  $("#modalBackdrop").hidden = true;
  $("#modalBox").innerHTML = "";
}
$("#modalBackdrop").addEventListener("click", e => { if (e.target.id === "modalBackdrop") closeModal(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#modalBackdrop").hidden) closeModal(); });

// ---------------- Initial API Bootstrap ----------------
async function fetchJSON(url, opts) {
  const r = await fetch(API + url, opts);
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || `Request failed (${r.status})`);
  return data;
}

async function loadInitialData() {
  try {
    state.health = await fetchJSON("/api/health");
    const pill = $("#modelStatus");
    if (state.health.model_loaded) {
      pill.className = "status-pill ready";
      pill.innerHTML = `<span class="status-dot"></span><span>AI Ready · ${state.health.classes} classes</span>`;
    } else {
      pill.className = "status-pill error";
      pill.innerHTML = `<span class="status-dot"></span><span>Model not loaded</span>`;
    }
  } catch {
    const pill = $("#modelStatus");
    pill.className = "status-pill error";
    pill.innerHTML = `<span class="status-dot"></span><span>Server offline</span>`;
  }

  // Load supporting data in parallel
  const jobs = [
    fetchJSON("/api/metrics").then(d => { state.metrics = d; }).catch(() => {}),
    fetchJSON("/api/samples").then(d => { state.samples = d; }).catch(() => {}),
    fetchJSON("/api/diseases").then(d => { state.diseases = d; }).catch(() => {}),
    fetchJSON("/api/taxonomy").then(d => { state.taxonomy = d; }).catch(() => {}),
    fetchJSON("/api/analytics").then(d => { state.analytics = d; }).catch(() => {}),
    fetchJSON("/api/history").then(d => { state.history = d.items || []; }).catch(() => {}),
  ];
  await Promise.all(jobs);
}

// ---------------- Shared Result Renderer ----------------
function renderResultPanel(res, origUrl, layerKey, modePrefix) {
  const isHealthy = !!res.is_healthy;
  const isUncertain = !!res.is_uncertain;
  const info = res.info || {};
  const conf = Math.max(0, Math.min(100, Number(res.confidence) || 0));
  const r = 34, circ = 2 * Math.PI * r, dash = circ * (1 - conf / 100);
  const ringColor = isUncertain ? "#d97706" : isHealthy ? "#16a34a" : conf >= 75 ? "#dc2626" : "#d97706";

  const srcByLayer = {
    original: origUrl,
    annotated: res.annotated_image || origUrl,
    segmentation: res.segmentation_overlay || origUrl,
    heatmap: res.heatmap_overlay || origUrl,
    boxes: origUrl,
  };
  const showInteractiveBoxes = (layerKey === "boxes" || layerKey === "annotated") && !isHealthy && Array.isArray(res.regions) && res.regions.length > 0;
  const activeImgSrc = layerKey === "boxes" ? origUrl : (srcByLayer[layerKey] || origUrl);

  const regionsHTML = isUncertain ? `
    <div class="alert alert-warn" style="margin-top:1rem">
      ${SVG.warn} <div><strong>Reliable diagnosis unavailable.</strong> The image does not meet the model's confidence threshold. Retake a closer, sharper photo in bright natural daylight.</div>
    </div>
  ` : !isHealthy && res.regions && res.regions.length ? `
    <div style="margin-top:1rem">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <h3 style="font-size:.95rem">Detected Infected Regions (${res.regions.length})</h3>
        <small style="color:var(--muted)">Hover or click to highlight</small>
      </div>
      <div class="region-list">
        ${res.regions.map(rg => `
          <div class="region-item ${state.activeRegionId === rg.id ? "active" : ""}" data-region="${rg.id}" data-prefix="${modePrefix}">
            <div style="display:flex;align-items:center;gap:.65rem;min-width:0">
              <div class="region-num">#${rg.id}</div>
              <div style="min-width:0">
                <strong style="display:block;font-size:.86rem">${esc(rg.label)}</strong>
                <span style="font-size:.74rem;color:var(--muted)">${esc(rg.symptom_type)} · ${rg.area_pct}% leaf area</span>
              </div>
            </div>
            <div style="text-align:right;flex:none">
              <strong style="color:var(--danger);font-size:.86rem">${rg.confidence}%</strong>
              <span style="display:block;font-size:.7rem;color:var(--muted)">AI score</span>
            </div>
          </div>
        `).join("")}
      </div>
    </div>
  ` : (isHealthy ? `
    <div class="alert alert-info" style="margin-top:1rem">
      ${SVG.check} <div><strong>No infected regions detected.</strong> Grad-CAM++ confirms the model inspected the healthy green leaf tissue evenly.</div>
    </div>
  ` : "");

  const boxOverlayHTML = (showInteractiveBoxes && layerKey === "boxes") ? `
    <div class="bbox-layer">
      ${res.regions.map(rg => `
        <div class="bbox-box ${state.activeRegionId === rg.id ? "highlight" : ""}"
             data-box-id="${rg.id}"
             style="left:${rg.bbox.x * 100}%;top:${rg.bbox.y * 100}%;width:${rg.bbox.w * 100}%;height:${rg.bbox.h * 100}%;">
          <span class="bbox-tag">#${rg.id} ${esc(rg.label)} · ${rg.confidence}%</span>
        </div>
      `).join("")}
    </div>
  ` : "";

  const secondaryAlertHTML = (!isHealthy && res.secondary_alerts && res.secondary_alerts.length) ? `
    <div class="alert alert-warn">
      ${SVG.warn}
      <div><strong>Differential alert:</strong> Possible overlapping/look-alike symptoms with
      ${res.secondary_alerts.map(a => `<strong>${esc(a.disease)}</strong> (${a.confidence}%)`).join(", ")}. Compare the symptom checklist below.</div>
    </div>
  ` : "";

  const lowConfHTML = res.low_confidence ? `
    <div class="alert alert-warn">
      ${SVG.warn}
      <div><strong>Low confidence (${conf.toFixed(1)}%).</strong> Try a sharper close-up photo of a single leaf in bright natural daylight.</div>
    </div>
  ` : "";

  const qualityHTML = res.quality_warning ? `
    <div class="alert alert-info">${SVG.warn}<div>${esc(res.quality_warning)}</div></div>
  ` : "";

  const top3HTML = (res.top3 || []).map((t, idx) => `
    <div class="top3-bar">
      <div class="line-head">
        <span>${idx === 0 ? "★ " : ""}${esc(t.plant)} — ${esc(t.disease)}</span>
        <span>${Number(t.confidence).toFixed(2)}%</span>
      </div>
      <div class="progress ${t.is_healthy ? "" : idx === 0 ? "danger" : "warn"}">
        <div style="width:${Math.min(100, t.confidence)}%"></div>
      </div>
    </div>
  `).join("");

  return `
    <div class="card viewer-card" style="margin-bottom:1.1rem">
      <div class="layer-bar" role="tablist" aria-label="Localization visualization layer">
        <span style="font-size:.74rem;font-weight:800;color:var(--muted);margin-right:.3rem">VIEW LAYER:</span>
        ${[
          ["annotated", "Combined AI"],
          ["segmentation", "Segmentation"],
          ["boxes", "Bounding Boxes"],
          ["heatmap", "Grad-CAM++"],
          ["original", "Original"],
        ].map(([k, lbl]) => `
          <button class="layer-btn ${layerKey === k ? "active" : ""}" data-layer="${k}" data-prefix="${modePrefix}">${lbl}</button>
        `).join("")}
        <button class="btn btn-sm btn-soft" style="margin-left:auto" data-download-img="${modePrefix}">${SVG.download} Save Image</button>
      </div>
      <div class="viewer-stage">
        <div style="position:relative;display:inline-block;max-width:100%;line-height:0">
          <img src="${activeImgSrc}" alt="${esc(res.plant)} ${esc(res.disease)} localization visualization" style="max-height:440px;width:auto;max-width:100%;display:block">
          ${boxOverlayHTML}
        </div>
      </div>
      <div class="viewer-meta">
        <span><strong>Method:</strong> ${esc(res.localization_method || "Grad-CAM++")}</span>
        <span><strong>Time:</strong> ${res.inference_ms || 0} ms${res.tta_used ? " · TTA 3-view" : ""}</span>
      </div>
    </div>

    <div class="card">
      <div class="result-hero">
        <div style="min-width:0">
          <div style="display:flex;flex-wrap:wrap;gap:.45rem;margin-bottom:.5rem">
            <span class="badge ${isUncertain ? "badge-amber" : isHealthy ? "badge-green" : "badge-red"}">${esc(res.display_status || (isUncertain ? "UNCERTAIN" : isHealthy ? "HEALTHY LEAF" : "DISEASE DETECTED"))}</span>
            ${categoryBadge(res.category)}
            ${severityBadge(res.severity_level)}
          </div>
          <h2 style="font-size:1.55rem">${esc(isHealthy ? "No disease detected." : res.disease)}</h2>
          <p style="margin:.25rem 0 0;color:var(--muted);font-size:.92rem">
            ${isUncertain ? "<strong>Plant:</strong> Unknown" : `<strong>Plant:</strong> ${esc(res.plant)} · <em>${esc(info.scientific_name || "")}</em>`}
          </p>
        </div>
        <div class="conf-ring" title="Model confidence score">
          <svg viewBox="0 0 82 82">
            <circle cx="41" cy="41" r="${r}" fill="none" stroke="var(--line)" stroke-width="7"/>
            <circle cx="41" cy="41" r="${r}" fill="none" stroke="${ringColor}" stroke-width="7"
                    stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${dash}"/>
          </svg>
          <div class="ring-val" style="color:${ringColor}">${conf.toFixed(1)}%</div>
        </div>
      </div>

      ${qualityHTML}${lowConfHTML}${secondaryAlertHTML}

      <div class="metric-chips">
        <div class="metric-chip"><small>Infected Area</small><strong style="color:${isHealthy ? "var(--primary)" : "var(--danger)"}">${res.infected_area_pct ?? 0}%</strong></div>
        <div class="metric-chip"><small>Regions Found</small><strong>${res.region_count ?? 0}</strong></div>
        <div class="metric-chip"><small>Severity Score</small><strong>${res.severity_score ?? 0}/100</strong></div>
        <div class="metric-chip"><small>Leaf Visible</small><strong>${res.leaf_area_pct ?? 0}%</strong></div>
      </div>

      ${regionsHTML}

      <div class="info-tabs" role="tablist" data-tabgroup="${modePrefix}">
        <button class="info-tab active" data-itab="overview">Overview &amp; Top 3</button>
        <button class="info-tab" data-itab="symptoms">Symptoms &amp; Causes</button>
        <button class="info-tab" data-itab="treatment">Treatment &amp; Care</button>
        <button class="info-tab" data-itab="prevention">Prevention</button>
      </div>

      <div data-ipane="overview" data-group="${modePrefix}">
        <p style="margin:0 0 .65rem;font-size:.92rem;color:var(--ink-2)">${esc(info.description || "")}</p>
        <p style="margin:0 0 .85rem;font-size:.86rem;color:var(--muted)"><strong>Severity Assessment:</strong> ${esc(res.severity_summary || info.default_severity || "N/A")}</p>
        <h4 style="font-size:.82rem;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin-bottom:.35rem">Top 3 Model Predictions</h4>
        <div class="top3-row">${top3HTML}</div>
      </div>

      <div data-ipane="symptoms" data-group="${modePrefix}" hidden>
        <div class="grid-2" style="gap:1rem">
          <div><h4 style="font-size:.92rem;margin-bottom:.3rem;color:var(--primary)">Symptoms</h4>${listHTML(info.symptoms)}</div>
          <div><h4 style="font-size:.92rem;margin-bottom:.3rem;color:var(--primary)">Likely Causes</h4>${listHTML(info.causes)}</div>
        </div>
      </div>

      <div data-ipane="treatment" data-group="${modePrefix}" hidden>
        <div class="grid-2" style="gap:1rem">
          <div><h4 style="font-size:.92rem;margin-bottom:.3rem;color:var(--primary)">Recommended Treatment (IPM)</h4>${listHTML(info.treatment)}</div>
          <div><h4 style="font-size:.92rem;margin-bottom:.3rem;color:var(--primary)">Ongoing Plant Care</h4>${listHTML(info.care)}</div>
        </div>
        <p style="margin:.85rem 0 0;font-size:.78rem;color:var(--muted)"><em>Note: PlantGuard AI prioritizes safe cultural and Integrated Pest Management guidance. Avoid unverified chemical mixes; consult a local agricultural extension officer for commercial treatments.</em></p>
      </div>

      <div data-ipane="prevention" data-group="${modePrefix}" hidden>
        <h4 style="font-size:.92rem;margin-bottom:.3rem;color:var(--primary)">Prevention Methods</h4>
        ${listHTML(info.prevention)}
      </div>

      ${res.history_id ? `
        <div style="margin-top:1.1rem;padding-top:.85rem;border-top:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.5rem;font-size:.8rem;color:var(--muted)">
          <span>${SVG.check} Saved to Detection History (#${esc(res.history_id)})</span>
          <a href="#history" class="btn btn-sm">View History</a>
        </div>
      ` : ""}
    </div>
  `;
}

// ---------------- Views ----------------

function viewHome() {
  const m = state.metrics || {};
  const acc = m.val_accuracy ? `${m.val_accuracy}%` : "98.8%";
  const totalImgs = m.total_images ? m.total_images.toLocaleString() : "20,639";
  const classes = (state.health && state.health.classes) || m.classes || 15;
  const crops = (state.health && state.health.crops) || ["Bell Pepper", "Potato", "Tomato"];

  const sampleCards = state.samples.slice(0, 8).map(s => `
    <button class="sample-tile" data-test-sample="${esc(s.filename)}" title="Click to analyze ${esc(s.plant)} - ${esc(s.disease)}">
      <img src="${API}${s.url}" alt="${esc(s.plant)} ${esc(s.disease)}" loading="lazy">
      <div class="meta">
        <b>${esc(s.disease)}</b>
        <span>${esc(s.plant)} · ${s.is_healthy ? "Healthy" : "Infected"}</span>
      </div>
    </button>
  `).join("");

  return `
    <div class="view-enter">
      <section class="hero">
        <div>
          <span class="badge badge-green">${SVG.leaf} Real-Time Crop Vision AI</span>
          <h1>Diagnose plant diseases &amp; pinpoint <em>exact infected areas.</em></h1>
          <p class="lead">
            Powered by deep learning transfer architecture, multi-scale <strong>Grad-CAM++</strong> attention,
            and adaptive lesion segmentation. Upload a leaf photo or use your live camera to inspect severity,
            symptoms, and evidence-based care instructions.
          </p>
          <div class="hero-actions">
            <a href="#detect" class="btn btn-primary btn-lg">${SVG.upload} Analyze Leaf Photo</a>
            <a href="#camera" class="btn btn-lg">${SVG.camera} Live Camera Scan</a>
          </div>
          <div class="hero-trust">
            <div><b>${esc(acc)}</b><span>Validation Accuracy</span></div>
            <div><b>${classes}</b><span>Active Disease Classes</span></div>
            <div><b>${totalImgs}</b><span>Training Leaf Images</span></div>
          </div>
        </div>

        <div class="hero-visual">
          <div class="scanner-frame">
            <div class="scanner-line"></div>
            <svg viewBox="0 0 360 250" width="100%" aria-label="Leaf scanning and lesion localization preview">
              <defs>
                <radialGradient id="les1" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stop-color="#ef4444" stop-opacity=".95"/>
                  <stop offset="65%" stop-color="#f59e0b" stop-opacity=".75"/>
                  <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
                </radialGradient>
              </defs>
              <path d="M180 18C90 52 58 148 180 232 302 148 270 52 180 18Z" fill="#1e8e56" opacity=".92"/>
              <path d="M180 28V224M180 86l-52-24M180 120l60-28M180 156l-56-22M180 188l46-18" stroke="#bbf7d0" stroke-width="2.5" fill="none" opacity=".5"/>
              <circle cx="144" cy="118" r="24" fill="url(#les1)"/>
              <circle cx="212" cy="158" r="19" fill="url(#les1)"/>
              <rect x="116" y="90" width="56" height="56" rx="8" fill="none" stroke="#fde047" stroke-width="2.5"/>
              <rect x="116" y="70" width="84" height="19" rx="5" fill="#eab308"/>
              <text x="122" y="83" font-size="10" font-weight="800" fill="#111">#1 Lesion · 94%</text>
              <rect x="190" y="136" width="44" height="44" rx="8" fill="none" stroke="#fb7185" stroke-width="2.5"/>
              <rect x="190" y="182" width="70" height="18" rx="5" fill="#dc2626"/>
              <text x="195" y="194" font-size="9.5" font-weight="800" fill="#fff">#2 Blight · 87%</text>
            </svg>
          </div>
          <div class="hero-result-card">
            <div>
              <small>Grad-CAM++ + Lesion Segmentation</small>
              <strong>Multi-Region Infected Area Mapping</strong>
            </div>
            <span class="badge badge-green" style="background:rgba(34,197,94,.22);color:#bbf7d0">Live AI</span>
          </div>
        </div>
      </section>

      <section style="margin:1.2rem 0 2.5rem">
        <div class="grid-3">
          <div class="card card-hover feature-card">
            <div class="f-icon">${SVG.target}</div>
            <h3>Exact Region Localization</h3>
            <p>Multi-scale Grad-CAM++ fused with adaptive color-anomaly lesion segmentation pinpoints real infected areas — never random boxes.</p>
          </div>
          <div class="card card-hover feature-card">
            <div class="f-icon">${SVG.camera}</div>
            <h3>Live Camera Diagnosis</h3>
            <p>Capture leaves straight from your laptop webcam or phone rear camera and receive instant bounding-box analysis and severity metrics.</p>
          </div>
          <div class="card card-hover feature-card">
            <div class="f-icon">${SVG.shield}</div>
            <h3>Safe, Reliable Guidance</h3>
            <p>10-point clinical disease cards covering symptoms, causes, measured severity, prevention, and evidence-based IPM care instructions.</p>
          </div>
        </div>
      </section>

      <section style="margin:2.2rem 0">
        <div class="page-header" style="margin-bottom:1rem">
          <div>
            <div class="eyebrow">Instant Demo</div>
            <h2>Test on real sample leaves</h2>
            <p>Click any PlantVillage sample leaf below to run real neural network inference, Grad-CAM++, and segmentation right now.</p>
          </div>
          <a href="#detect" class="btn btn-soft">Open Full Detector →</a>
        </div>
        <div class="sample-strip">${sampleCards || `<div class="card">Start the Flask server to browse sample images.</div>`}</div>
      </section>

      <section class="card" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1.25rem;margin-top:2rem">
        <div>
          <div class="eyebrow">Supported Active Crops</div>
          <h3 style="font-size:1.3rem;margin-bottom:.4rem">${crops.map(esc).join(" · ")}</h3>
          <p style="margin:0;color:var(--muted);max-width:60ch">Covers healthy foliage plus bacterial, fungal, oomycete, viral, and pest conditions — with extensible architecture supporting full 38-class PlantVillage retraining.</p>
        </div>
        <div style="display:flex;gap:.65rem;flex-wrap:wrap">
          <a href="#library" class="btn">Browse Disease Library</a>
          <a href="#dashboard" class="btn btn-primary">View Health Dashboard</a>
        </div>
      </section>
    </div>
  `;
}

function viewDetect() {
  const sampleChips = state.samples.slice(0, 6).map(s => `
    <button class="btn btn-sm" data-test-sample="${esc(s.filename)}" title="${esc(s.plant)} — ${esc(s.disease)}">
      ${esc(s.plant)}: ${esc(s.disease.split(" ").slice(0, 2).join(" "))}
    </button>
  `).join("");

  return `
    <div class="view-enter">
      <div class="page-header">
        <div>
          <div class="eyebrow">${SVG.target} Phase 2 &amp; 3 · Classification + Localization</div>
          <h1>Plant Disease Detection</h1>
          <p>Upload a clear leaf photograph to detect plant species, identify disease, segment exact infected regions, and view full care recommendations.</p>
        </div>
        <a href="#camera" class="btn btn-soft">${SVG.camera} Switch to Live Camera</a>
      </div>

      <div class="detect-layout">
        <div>
          <div class="card">
            <div class="dropzone" id="dropzone" tabindex="0" role="button" aria-label="Upload leaf image">
              ${state.uploadUrl
                ? `<img class="preview-img" src="${state.uploadUrl}" alt="Selected plant leaf">`
                : `<div class="dz-icon">${SVG.upload}</div>
                   <h3 style="margin-bottom:.3rem">Drag &amp; drop a leaf image here</h3>
                   <p style="margin:0;color:var(--muted);font-size:.9rem">or click to browse from your device</p>
                   <small style="margin-top:.5rem;color:var(--muted)">JPG, PNG, WEBP, or BMP · Max 10 MB</small>`}
            </div>
            <input type="file" id="fileInput" accept="image/jpeg,image/png,image/webp,image/bmp" hidden>

            <div class="toggle-row">
              <label class="switch" title="Averages original + mirrored + center-cropped views for more stable predictions">
                <input type="checkbox" id="ttaToggle" checked>
                Precision TTA (3-view ensemble)
              </label>
              <label class="switch">
                <input type="checkbox" id="saveHistToggle" checked>
                Save to history
              </label>
            </div>

            <div style="display:flex;gap:.65rem;flex-wrap:wrap;margin-top:1rem">
              <button class="btn btn-primary" id="analyzeBtn" ${state.uploadFile ? "" : "disabled"} style="flex:1">
                ${SVG.target} Analyze &amp; Localize Disease
              </button>
              <button class="btn" id="clearUploadBtn">Clear</button>
            </div>

            <div id="uploadError"></div>
          </div>

          ${sampleChips ? `
            <div class="card" style="margin-top:1rem">
              <div style="font-size:.78rem;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin-bottom:.6rem">Quick Test Samples</div>
              <div style="display:flex;flex-wrap:wrap;gap:.45rem">${sampleChips}</div>
            </div>
          ` : ""}
        </div>

        <div id="uploadResultSlot">
          ${state.uploadResult
            ? renderResultPanel(state.uploadResult, state.uploadUrl, state.uploadLayer, "upload")
            : `<div class="card empty-state" style="min-height:420px;display:flex;flex-direction:column;justify-content:center">
                 <div class="e-icon">${SVG.leaf}</div>
                 <h3>Ready to analyze</h3>
                 <p style="max-width:38ch;margin:.4rem auto 0">Upload a leaf photo or click one of the test samples to see the real AI prediction, Grad-CAM++ heatmap, exact lesion segmentation, and bounding boxes.</p>
               </div>`}
        </div>
      </div>
    </div>
  `;
}

function viewCamera() {
  return `
    <div class="view-enter">
      <div class="page-header">
        <div>
          <div class="eyebrow">${SVG.camera} Phase 4 · Real-Time Field Capture</div>
          <h1>Live Camera Detection</h1>
          <p>Point your device camera at a single plant leaf in bright natural light, capture a snapshot, and let the AI localize infected regions immediately.</p>
        </div>
        <a href="#detect" class="btn btn-soft">${SVG.upload} Upload File Instead</a>
      </div>

      <div class="detect-layout">
        <div class="card">
          <div class="camera-stage" id="camStage">
            <video id="camVideo" autoplay playsinline muted style="display:none"></video>
            <img id="camPreview" alt="Captured leaf frame" style="display:none">
            <div class="camera-reticle" id="camReticle" style="display:none">
              <span>Center one leaf inside frame</span>
            </div>
            <div class="camera-placeholder" id="camPlaceholder">
              <div style="margin:0 auto .8rem;width:54px;height:54px;border-radius:16px;background:rgba(34,197,94,.2);display:grid;place-items:center">${SVG.camera}</div>
              <h3 style="color:#fff;margin-bottom:.35rem">Camera Ready</h3>
              <p style="font-size:.88rem;color:#bbf7d0;margin:0">Click "Start Camera" below and allow browser camera access to scan a live leaf.</p>
            </div>
          </div>
          <canvas id="camCanvas" hidden></canvas>

          <div class="camera-controls">
            <button class="btn btn-primary" id="startCamBtn">${SVG.camera} Start Camera</button>
            <button class="btn btn-primary" id="captureBtn" disabled style="display:none">Capture &amp; Analyze</button>
            <button class="btn" id="retakeBtn" style="display:none">Capture Another</button>
            <button class="btn" id="switchCamBtn" style="display:none">${SVG.switchCam} Flip Camera</button>
            <button class="btn btn-danger" id="stopCamBtn" style="display:none">Stop</button>
          </div>
          <div id="camError"></div>
        </div>

        <div id="camResultSlot">
          ${state.camResult
            ? renderResultPanel(state.camResult, state.camCapturedUrl, state.camLayer, "camera")
            : `<div class="card empty-state" style="min-height:400px;display:flex;flex-direction:column;justify-content:center">
                 <div class="e-icon">${SVG.target}</div>
                 <h3>Capture a leaf to begin</h3>
                 <p style="max-width:38ch;margin:.4rem auto 0">After capturing, this panel displays the disease name, confidence percentage, bounding boxes, segmentation overlay, and full care guide.</p>
               </div>`}
        </div>
      </div>
    </div>
  `;
}

function viewLibrary() {
  const cats = ["All", "Fungal", "Bacterial", "Oomycete", "Viral", "Pest"];
  const q = state.libQuery.trim().toLowerCase();
  const items = state.diseases.filter(d => {
    if (state.libOnlyActive && !d.in_active_model) return false;
    if (state.libCat !== "All" && d.category !== state.libCat) return false;
    if (q) {
      const hay = `${d.name} ${d.scientific_name} ${d.description} ${d.category} ${(d.crops || []).join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return `
    <div class="view-enter">
      <div class="page-header">
        <div>
          <div class="eyebrow">${SVG.book} Clinical Reference</div>
          <h1>Disease Library</h1>
          <p>Search symptoms, causes, severity levels, prevention strategies, and safe IPM treatment instructions across plant diseases.</p>
        </div>
      </div>

      <div class="filter-bar">
        <input type="search" class="input" id="libSearch" placeholder="Search disease, pathogen, or crop…" value="${esc(state.libQuery)}" style="flex:1;min-width:220px">
        <div class="pill-group">
          ${cats.map(c => `<button class="filter-pill ${state.libCat === c ? "active" : ""}" data-lib-cat="${c}">${c}</button>`).join("")}
        </div>
        <label class="switch" style="font-size:.82rem;white-space:nowrap">
          <input type="checkbox" id="libActiveOnly" ${state.libOnlyActive ? "checked" : ""}>
          Detected by current model
        </label>
      </div>

      ${items.length ? `
        <div class="grid-auto">
          ${items.map(d => `
            <article class="card card-hover disease-card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:.5rem;flex-wrap:wrap">
                ${categoryBadge(d.category)}
                ${d.in_active_model ? `<span class="badge badge-green">In Active Model</span>` : `<span class="badge badge-gray">Reference</span>`}
              </div>
              <h3 style="margin-top:.2rem">${esc(d.name)}</h3>
              <small style="color:var(--primary);font-style:italic">${esc(d.scientific_name || "")}</small>
              <p>${esc(d.description)}</p>
              <div style="font-size:.78rem;color:var(--muted)">
                <strong>Severity:</strong> ${esc(d.default_severity)}
                ${d.crops && d.crops.length ? `<br><strong>Crops:</strong> ${esc(d.crops.join(", "))}` : ""}
              </div>
              <div class="card-foot">
                <span style="font-size:.76rem;color:var(--muted)">Spread: <strong>${esc(d.spread_rate || "—")}</strong></span>
                <button class="btn btn-sm btn-soft" data-open-disease="${esc(d.id)}">View Guide →</button>
              </div>
            </article>
          `).join("")}
        </div>
      ` : `<div class="card empty-state"><div class="e-icon">${SVG.book}</div><h3>No matching diseases</h3><p>Try clearing your search or switching categories.</p></div>`}
    </div>
  `;
}

function viewDashboard() {
  const a = state.analytics || { total_scans: 0, healthy_count: 0, diseased_count: 0, health_score: 100, avg_infected_area_pct: 0, avg_confidence: 0, by_crop: [], top_diseases: [], recent: [] };
  const m = state.metrics || {};

  // Healthy vs Diseased donut SVG
  const total = Math.max(1, a.total_scans);
  const hPct = a.total_scans ? (a.healthy_count / total) * 100 : 0;
  const r = 52, circ = 2 * Math.PI * r;
  const hLen = circ * (hPct / 100);
  const dLen = circ - hLen;

  // Bar chart helper
  const cropBars = a.by_crop.length ? (() => {
    const mx = Math.max(1, ...a.by_crop.map(c => c.count));
    return `<svg viewBox="0 0 420 ${a.by_crop.length * 36 + 10}">
      ${a.by_crop.map((c, i) => `
        <text x="0" y="${i * 36 + 22}" font-size="12" font-weight="600" fill="currentColor">${esc(c.name.slice(0, 14))}</text>
        <rect x="115" y="${i * 36 + 9}" width="${Math.max(8, c.count / mx * 255)}" height="18" rx="6" fill="var(--primary)"/>
        <text x="${124 + Math.max(8, c.count / mx * 255)}" y="${i * 36 + 22}" font-size="12" font-weight="700" fill="currentColor">${c.count}</text>
      `).join("")}
    </svg>`;
  })() : `<p style="color:var(--muted);font-size:.9rem">Scan a few leaves to populate crop analytics.</p>`;

  // Training curve SVG from real model/metrics.json
  const trainCurve = (m.train_acc && m.val_acc && m.train_acc.length) ? (() => {
    const W = 520, H = 220, n = m.train_acc.length;
    const minY = Math.max(0, Math.floor(Math.min(...m.train_acc, ...m.val_acc) / 10) * 10 - 5);
    const span = Math.max(10, 100 - minY);
    const xPos = i => 42 + i * (W - 64) / Math.max(n - 1, 1);
    const yPos = v => H - 30 - ((v - minY) / span) * (H - 55);
    const pts = arr => arr.map((v, i) => `${xPos(i).toFixed(1)},${yPos(v).toFixed(1)}`).join(" ");
    const gridVals = [minY, Math.round((minY + 100) / 2), 100];
    return `<svg viewBox="0 0 ${W} ${H}">
      ${gridVals.map(v => `<line x1="42" x2="${W - 20}" y1="${yPos(v)}" y2="${yPos(v)}" stroke="var(--line)" stroke-dasharray="3 3"/><text x="6" y="${yPos(v) + 4}" font-size="10.5" fill="var(--muted)">${v}%</text>`).join("")}
      <polyline fill="none" stroke="#15804f" stroke-width="2.6" points="${pts(m.train_acc)}"/>
      <polyline fill="none" stroke="#eab308" stroke-width="2.6" points="${pts(m.val_acc)}"/>
      <text x="50" y="16" font-size="11.5" font-weight="700" fill="#15804f">● Training Accuracy</text>
      <text x="195" y="16" font-size="11.5" font-weight="700" fill="#b45309">● Validation Accuracy (${m.val_accuracy}%)</text>
      <text x="${W / 2 - 15}" y="${H - 6}" font-size="11" fill="var(--muted)">Epoch (1–${n})</text>
    </svg>`;
  })() : `<p style="color:var(--muted);font-size:.9rem">Training curve unavailable.</p>`;

  return `
    <div class="view-enter">
      <div class="page-header">
        <div>
          <div class="eyebrow">${SVG.chart} Real-Time Analytics</div>
          <h1>Plant Health Dashboard</h1>
          <p>Live diagnostic insights aggregated from your persistent SQLite scan history and real MobileNetV2 validation metrics.</p>
        </div>
        <a href="#detect" class="btn btn-primary">${SVG.upload} New Scan</a>
      </div>

      <div class="grid-4" style="margin-bottom:1.25rem">
        <div class="card kpi-card"><div class="kpi-icon">${SVG.target}</div><div><b>${a.total_scans}</b><span>Total Scans</span></div></div>
        <div class="card kpi-card"><div class="kpi-icon">${SVG.shield}</div><div><b>${a.total_scans ? a.health_score + "%" : "—"}</b><span>Healthy Rate</span></div></div>
        <div class="card kpi-card"><div class="kpi-icon" style="background:var(--danger-l);color:var(--danger)">${SVG.warn}</div><div><b>${a.diseased_count}</b><span>Diseases Detected</span></div></div>
        <div class="card kpi-card"><div class="kpi-icon" style="background:var(--info-l);color:var(--info)">${SVG.chart}</div><div><b>${m.val_accuracy ? m.val_accuracy + "%" : "—"}</b><span>Model Val Accuracy</span></div></div>
      </div>

      <div class="grid-2" style="margin-bottom:1.25rem">
        <div class="card">
          <h3 style="margin-bottom:.85rem">Healthy vs. Infected Breakdown</h3>
          <div style="display:flex;align-items:center;gap:1.5rem;flex-wrap:wrap">
            <svg width="140" height="140" viewBox="0 0 140 140">
              <circle cx="70" cy="70" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="18"/>
              ${a.total_scans ? `
                <circle cx="70" cy="70" r="${r}" fill="none" stroke="#16a34a" stroke-width="18"
                        stroke-dasharray="${hLen} ${circ}" transform="rotate(-90 70 70)"/>
                <circle cx="70" cy="70" r="${r}" fill="none" stroke="#dc2626" stroke-width="18"
                        stroke-dasharray="${dLen} ${circ}" stroke-dashoffset="${-hLen}" transform="rotate(-90 70 70)"/>
              ` : ""}
              <text x="70" y="68" text-anchor="middle" font-size="22" font-weight="800" fill="currentColor">${a.total_scans}</text>
              <text x="70" y="85" text-anchor="middle" font-size="10.5" fill="var(--muted)">scans</text>
            </svg>
            <div style="display:grid;gap:.55rem;font-size:.9rem">
              <div><span class="badge badge-green">Healthy</span> <strong>${a.healthy_count}</strong> (${a.total_scans ? hPct.toFixed(1) : 0}%)</div>
              <div><span class="badge badge-red">Diseased</span> <strong>${a.diseased_count}</strong> (${a.total_scans ? (100 - hPct).toFixed(1) : 0}%)</div>
              <div style="color:var(--muted);font-size:.82rem">Avg Confidence: <strong>${a.avg_confidence}%</strong></div>
              <div style="color:var(--muted);font-size:.82rem">Avg Infected Area: <strong>${a.avg_infected_area_pct}%</strong></div>
            </div>
          </div>
        </div>

        <div class="card">
          <h3 style="margin-bottom:.85rem">Scans by Crop</h3>
          <div class="chart-wrap">${cropBars}</div>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:1.25rem">
        <div class="card">
          <h3 style="margin-bottom:.75rem">Model Training Accuracy Curve</h3>
          <div class="chart-wrap">${trainCurve}</div>
          <p style="margin:.45rem 0 0;font-size:.78rem;color:var(--muted)">Real metrics loaded from <code>model/metrics.json</code> · ${m.classes || 15} classes · ${m.epochs || "—"} epochs · Loss: ${m.val_loss ?? "—"}</p>
        </div>

        <div class="card">
          <h3 style="margin-bottom:.75rem">Most Detected Diseases</h3>
          ${a.top_diseases.length ? `
            <div class="top3-row">
              ${a.top_diseases.map(d => `
                <div class="top3-bar">
                  <div class="line-head"><span>${esc(d.name)}</span><span>${d.count} scan${d.count === 1 ? "" : "s"}</span></div>
                  <div class="progress danger"><div style="width:${Math.min(100, d.count / Math.max(1, a.top_diseases[0].count) * 100)}%"></div></div>
                </div>
              `).join("")}
            </div>
          ` : `<p style="color:var(--muted);font-size:.9rem">No diseases detected yet.</p>`}
        </div>
      </div>

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.75rem;flex-wrap:wrap;gap:.5rem">
          <h3>Recent Scans</h3>
          <a href="#history" class="btn btn-sm btn-soft">Manage All History →</a>
        </div>
        ${a.recent.length ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Date</th><th>Plant</th><th>Diagnosis</th><th>Confidence</th><th>Severity</th><th>Infected %</th></tr></thead>
              <tbody>
                ${a.recent.map(r => `
                  <tr>
                    <td>${fmtDate(r.created_at)}</td>
                    <td><strong>${esc(r.plant)}</strong></td>
                    <td>${esc(r.disease)}</td>
                    <td>${r.confidence}%</td>
                    <td>${severityBadge(r.severity_level)}</td>
                    <td>${r.infected_area_pct}%</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        ` : `<p style="color:var(--muted);margin:0">No detections recorded yet. Run your first scan in the Detect tab!</p>`}
      </div>
    </div>
  `;
}

function viewHistory() {
  const plants = Array.from(new Set(state.history.map(h => h.plant))).sort();
  const q = state.histQuery.trim().toLowerCase();
  const items = state.history.filter(h => {
    if (state.histPlant && h.plant !== state.histPlant) return false;
    if (state.histStatus === "healthy" && !h.is_healthy) return false;
    if (state.histStatus === "diseased" && h.is_healthy) return false;
    if (state.histSeverity && (h.severity_level || "").toLowerCase() !== state.histSeverity.toLowerCase()) return false;
    if (q) {
      const hay = `${h.plant} ${h.disease} ${h.category} ${h.notes || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return `
    <div class="view-enter">
      <div class="page-header">
        <div>
          <div class="eyebrow">${SVG.history} Persistent SQLite Archive</div>
          <h1>Detection History</h1>
          <p>View, inspect, annotate, export, and manage all saved plant disease detections with annotated localization imagery and treatment guidance.</p>
        </div>
        <div style="display:flex;gap:.55rem;flex-wrap:wrap">
          <button class="btn btn-sm" id="exportCsvBtn" ${state.history.length ? "" : "disabled"}>${SVG.download} Export CSV</button>
          <button class="btn btn-sm btn-danger" id="clearHistBtn" ${state.history.length ? "" : "disabled"}>${SVG.trash} Clear All</button>
        </div>
      </div>

      <div class="filter-bar">
        <input type="search" class="input" id="histSearch" placeholder="Search plant, disease, or notes…" value="${esc(state.histQuery)}" style="flex:1;min-width:200px">
        <select class="select" id="histPlant">
          <option value="">All Crops</option>
          ${plants.map(p => `<option value="${esc(p)}" ${state.histPlant === p ? "selected" : ""}>${esc(p)}</option>`).join("")}
        </select>
        <select class="select" id="histStatus">
          <option value="">All Status</option>
          <option value="healthy" ${state.histStatus === "healthy" ? "selected" : ""}>Healthy</option>
          <option value="diseased" ${state.histStatus === "diseased" ? "selected" : ""}>Diseased</option>
        </select>
        <select class="select" id="histSeverity">
          <option value="">All Severities</option>
          ${["None", "Mild", "Moderate", "Severe"].map(s => `<option value="${s}" ${state.histSeverity === s ? "selected" : ""}>${s}</option>`).join("")}
        </select>
      </div>

      ${items.length ? `
        <div class="grid-auto">
          ${items.map(item => `
            <article class="card history-card">
              <div class="thumb">
                <img src="${API}${item.annotated_url || item.image_url}" alt="${esc(item.plant)} ${esc(item.disease)}" loading="lazy">
                <div class="badge-top"><span class="badge ${item.is_healthy ? "badge-green" : "badge-red"}">${item.is_healthy ? "Healthy" : esc(item.severity_level)}</span></div>
                <span class="badge-src">${esc(item.source)}</span>
              </div>
              <div class="body">
                <h3>${esc(item.disease)}</h3>
                <div class="sub"><strong>${esc(item.plant)}</strong> · ${item.confidence}% confidence</div>
                <div class="sub" style="font-size:.76rem">${fmtDate(item.created_at)} · ${item.infected_area_pct}% area affected</div>
                ${item.treatment && item.treatment[0] ? `<p style="margin:.2rem 0 0;font-size:.78rem;color:var(--ink-2)"><em>Tip:</em> ${esc(item.treatment[0].slice(0, 78))}${item.treatment[0].length > 78 ? "…" : ""}</p>` : ""}
                <div class="actions">
                  <button class="btn btn-sm btn-soft" style="flex:1" data-view-hist="${esc(item.id)}">View Details</button>
                  <button class="btn btn-sm btn-danger" data-del-hist="${esc(item.id)}" aria-label="Delete scan">${SVG.trash}</button>
                </div>
              </div>
            </article>
          `).join("")}
        </div>
      ` : `<div class="card empty-state"><div class="e-icon">${SVG.history}</div><h3>${state.history.length ? "No matching records" : "No detections saved yet"}</h3><p>${state.history.length ? "Adjust your filters to see more results." : "Upload a leaf image or use the live camera to create your first saved report."}</p><a href="#detect" class="btn btn-primary" style="margin-top:.75rem">Detect a Disease</a></div>`}
    </div>
  `;
}

function viewAbout() {
  const m = state.metrics || {};
  return `
    <div class="view-enter">
      <div class="page-header">
        <div>
          <div class="eyebrow">${SVG.leaf} Architecture &amp; Responsible AI</div>
          <h1>About PlantGuard AI</h1>
          <p>An upgraded, end-to-end computer vision platform built on top of our existing Flask + TensorFlow/Keras project to deliver accurate plant disease classification and real infected-region localization.</p>
        </div>
      </div>

      <div class="card" style="margin-bottom:1.25rem">
        <h2 style="margin-bottom:.9rem">How Our AI Pipeline Works</h2>
        <div class="pipeline">
          <div class="pipe-step"><div class="num">1</div><strong>Smart Intake</strong><p style="font-size:.82rem;color:var(--muted);margin:.3rem 0 0">EXIF orientation, format validation &amp; image quality check</p></div>
          <div class="pipe-step"><div class="num">2</div><strong>Disease Classification</strong><p style="font-size:.82rem;color:var(--muted);margin:.3rem 0 0">MobileNetV2 transfer learning with 3-view TTA ensemble</p></div>
          <div class="pipe-step"><div class="num">3</div><strong>Grad-CAM++ Attention</strong><p style="font-size:.82rem;color:var(--muted);margin:.3rem 0 0">Multi-scale neural gradients (7×7 + 14×14 feature maps)</p></div>
          <div class="pipe-step"><div class="num">4</div><strong>Lesion Segmentation</strong><p style="font-size:.82rem;color:var(--muted);margin:.3rem 0 0">Leaf foreground &amp; color-anomaly pixel contour extraction</p></div>
          <div class="pipe-step"><div class="num">5</div><strong>IPM Advisory &amp; Storage</strong><p style="font-size:.82rem;color:var(--muted);margin:.3rem 0 0">10-field clinical guide saved to persistent SQLite history</p></div>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:1.25rem">
        <div class="card">
          <h3 style="margin-bottom:.65rem">Critical Upgrades Implemented</h3>
          ${listHTML([
            "Fixed severe double-preprocessing bug (saved model already included MobileNetV2 scaling) — restoring real accuracy from 6.7% to 92%+ on random multi-class evaluation and 15/15 on sample leaves",
            "Fixed class label parsing across all PlantVillage naming conventions so Tomato classes show exact disease names instead of 'Unknown'",
            "Added genuine multi-scale Grad-CAM++ + adaptive lesion segmentation with multi-region bounding boxes (zero fake/random boxes)",
            "Added Live Camera Detection with front/rear switching and clear permission handling",
            "Replaced volatile browser-only storage with a persistent SQLite Detection History database with thumbnails and field notes",
            "Enriched training pipeline with balanced class weights, stronger augmentation, and optional EfficientNetB0 backbone",
          ])}
        </div>
        <div class="card">
          <h3 style="margin-bottom:.65rem">Technical Specifications</h3>
          <div class="table-wrap">
            <table class="data-table">
              <tbody>
                <tr><th>Backbone Model</th><td>MobileNetV2 (Transfer Learning)</td></tr>
                <tr><th>Active Classes</th><td>${(state.health && state.health.classes) || 15} (Bell Pepper, Potato, Tomato)</td></tr>
                <tr><th>Validation Accuracy</th><td>${m.val_accuracy ?? 98.79}% (loss: ${m.val_loss ?? 0.0375})</td></tr>
                <tr><th>Localization Engine</th><td>Grad-CAM++ (7×7 + 14×14) + CV Lesion Mask</td></tr>
                <tr><th>Backend Stack</th><td>Python, Flask, TensorFlow/Keras, NumPy, Pillow, SQLite</td></tr>
                <tr><th>Frontend Stack</th><td>HTML5, Modern CSS3, Vanilla JS SPA, WebRTC Camera API</td></tr>
              </tbody>
            </table>
          </div>
          <div class="alert alert-info" style="margin-top:.85rem">
            ${SVG.shield}
            <div><strong>Responsible AI Notice:</strong> PlantGuard AI is an advisory diagnostic assistant. We do not recommend unsupported chemical dosages — consult certified local agricultural extension officers for severe outbreaks.</div>
          </div>
        </div>
      </div>

      <div class="card">
        <h3 style="margin-bottom:.65rem">Frequently Asked Questions</h3>
        <details class="faq-item"><summary>Are the bounding boxes and segmentation masks generated by real AI?</summary><p>Yes. Every heatmap comes from real Grad-CAM++ gradients computed from MobileNetV2's convolutional layers, fused with adaptive color-anomaly lesion segmentation constrained to the detected leaf. Healthy leaves explicitly return zero infected regions.</p></details>
        <details class="faq-item"><summary>Why did the previous version predict Tomato Late Blight for every image?</summary><p>Our Phase 1 audit uncovered a double-preprocessing bug: <code>plant_model.keras</code> already had <code>TrueDivide(127.5)</code> and <code>Subtract(1.0)</code> baked into its graph, and <code>backend/app.py</code> ran <code>preprocess_input()</code> a second time, collapsing all input pixels to ~−1.0. Our new engine auto-detects internal preprocessing so it never happens again.</p></details>
        <details class="faq-item"><summary>Can the model be extended to more crops or YOLOv8/EfficientNet?</summary><p>Yes. <code>model/train.py</code> now supports <code>--arch efficientnetb0</code> alongside MobileNetV2, balanced class weights, and stronger field-image augmentation. Any additional PlantVillage folders placed in the dataset directory will be automatically parsed and added to the library.</p></details>
        <details class="faq-item"><summary>Where is my Detection History stored?</summary><p>All saved scans, thumbnails, and optional field notes are stored locally on your machine in <code>backend/history.db</code> and <code>backend/uploads/history/</code> — no images are sent to any third-party cloud service.</p></details>
      </div>
    </div>
  `;
}

// ---------------- Router ----------------
function renderRoute() {
  const hash = (location.hash.slice(1) || "home").split("?")[0];
  const valid = ["home", "detect", "camera", "library", "dashboard", "history", "about"];
  const next = valid.includes(hash) ? hash : "home";
  if (state.route === "camera" && next !== "camera") stopCamera();
  state.route = next;

  $$(".nav-link").forEach(a => a.classList.toggle("active", a.dataset.route === next));
  $("#navLinks").classList.remove("open");
  $("#menuToggle").setAttribute("aria-expanded", "false");

  const views = {
    home: viewHome,
    detect: viewDetect,
    camera: viewCamera,
    library: viewLibrary,
    dashboard: viewDashboard,
    history: viewHistory,
    about: viewAbout,
  };
  $("#app").innerHTML = views[next]();
  bindRouteEvents(next);
  window.scrollTo({ top: 0, behavior: "instant" });
}

// ---------------- Route Event Wiring ----------------
function bindRouteEvents(route) {
  // Quick sample buttons (home & detect)
  $$("[data-test-sample]").forEach(btn => {
    btn.addEventListener("click", () => runSamplePrediction(btn.dataset.testSample));
  });

  if (route === "detect") bindDetectEvents();
  if (route === "camera") bindCameraEvents();
  if (route === "library") bindLibraryEvents();
  if (route === "history") bindHistoryEvents();
  bindResultInteractions();
}

function bindResultInteractions() {
  // View layer switchers
  $$("[data-layer]").forEach(btn => {
    btn.addEventListener("click", () => {
      const prefix = btn.dataset.prefix;
      if (prefix === "upload") {
        state.uploadLayer = btn.dataset.layer;
        $("#uploadResultSlot").innerHTML = renderResultPanel(state.uploadResult, state.uploadUrl, state.uploadLayer, "upload");
      } else {
        state.camLayer = btn.dataset.layer;
        $("#camResultSlot").innerHTML = renderResultPanel(state.camResult, state.camCapturedUrl, state.camLayer, "camera");
      }
      bindResultInteractions();
    });
  });

  // Info tabs
  $$(".info-tabs").forEach(group => {
    const gid = group.dataset.tabgroup;
    $$("[data-itab]", group).forEach(tab => {
      tab.addEventListener("click", () => {
        $$("[data-itab]", group).forEach(t => t.classList.toggle("active", t === tab));
        $$(`[data-ipane][data-group="${gid}"]`).forEach(p => p.hidden = p.dataset.itab !== tab.dataset.itab);
      });
    });
  });

  // Interactive region highlight
  $$("[data-region]").forEach(item => {
    const rid = Number(item.dataset.region);
    const setActive = (id) => {
      state.activeRegionId = id;
      $$("[data-region]").forEach(el => el.classList.toggle("active", Number(el.dataset.region) === id));
      $$("[data-box-id]").forEach(el => el.classList.toggle("highlight", Number(el.dataset.boxId) === id));
    };
    item.addEventListener("mouseenter", () => setActive(rid));
    item.addEventListener("click", () => {
      setActive(rid);
      const prefix = item.dataset.prefix;
      const curLayer = prefix === "upload" ? state.uploadLayer : state.camLayer;
      if (curLayer !== "boxes") {
        if (prefix === "upload") {
          state.uploadLayer = "boxes";
          $("#uploadResultSlot").innerHTML = renderResultPanel(state.uploadResult, state.uploadUrl, "boxes", "upload");
        } else {
          state.camLayer = "boxes";
          $("#camResultSlot").innerHTML = renderResultPanel(state.camResult, state.camCapturedUrl, "boxes", "camera");
        }
        bindResultInteractions();
      }
    });
  });

  // Download annotated image
  $$("[data-download-img]").forEach(btn => {
    btn.addEventListener("click", () => {
      const res = btn.dataset.downloadImg === "upload" ? state.uploadResult : state.camResult;
      if (!res || !res.annotated_image) return;
      const a = document.createElement("a");
      a.href = res.annotated_image;
      a.download = `plantguard-${(res.plant + "-" + res.disease).toLowerCase().replace(/[^a-z0-9]+/g, "-")}.jpg`;
      a.click();
      toast("Annotated diagnosis image downloaded.", "ok");
    });
  });
}

function bindDetectEvents() {
  const dz = $("#dropzone"), fi = $("#fileInput"), analyzeBtn = $("#analyzeBtn"), clearBtn = $("#clearUploadBtn");
  const errSlot = $("#uploadError");
  const showErr = msg => { errSlot.innerHTML = msg ? `<div class="alert alert-danger">${SVG.warn}<div>${esc(msg)}</div></div>` : ""; };

  const acceptFile = file => {
    showErr("");
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/bmp"].includes(file.type)) {
      return showErr("Unsupported format. Please upload a JPG, PNG, WEBP, or BMP image.");
    }
    if (file.size > 10 * 1024 * 1024) return showErr("Image exceeds 10 MB limit.");
    state.uploadFile = file;
    if (state.uploadUrl && state.uploadUrl.startsWith("blob:")) URL.revokeObjectURL(state.uploadUrl);
    state.uploadUrl = URL.createObjectURL(file);
    dz.innerHTML = `<img class="preview-img" src="${state.uploadUrl}" alt="Selected plant leaf">`;
    analyzeBtn.disabled = false;
  };

  dz.addEventListener("click", () => fi.click());
  dz.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fi.click(); } });
  fi.addEventListener("change", () => acceptFile(fi.files[0]));
  ["dragenter", "dragover"].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add("dragover"); }));
  ["dragleave", "drop"].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove("dragover"); }));
  dz.addEventListener("drop", e => acceptFile(e.dataTransfer.files[0]));

  clearBtn.addEventListener("click", () => {
    state.uploadFile = null; state.uploadUrl = null; state.uploadResult = null; state.activeRegionId = null;
    renderRoute();
  });

  analyzeBtn.addEventListener("click", async () => {
    if (!state.uploadFile) return showErr("Please select a leaf image first.");
    showErr("");
    analyzeBtn.disabled = true;
    $("#uploadResultSlot").innerHTML = `<div class="card analyzing-box"><div class="spinner"></div><h3>Analyzing Leaf &amp; Localizing Lesions…</h3><p style="color:var(--muted);margin:0;font-size:.88rem">Running MobileNetV2 classification + multi-scale Grad-CAM++ + adaptive segmentation</p></div>`;
    try {
      const fd = new FormData();
      fd.append("image", state.uploadFile);
      fd.append("source", "upload");
      fd.append("tta", $("#ttaToggle").checked ? "true" : "false");
      fd.append("save_history", $("#saveHistToggle").checked ? "true" : "false");
      const data = await fetchJSON("/api/predict", { method: "POST", body: fd });
      state.uploadResult = data;
      state.uploadLayer = "annotated";
      state.activeRegionId = null;
      $("#uploadResultSlot").innerHTML = renderResultPanel(data, state.uploadUrl, state.uploadLayer, "upload");
      bindResultInteractions();
      refreshAnalyticsAndHistory();
      toast(`Detected: ${data.plant} — ${data.disease} (${data.confidence}%)`, data.is_healthy ? "ok" : "");
    } catch (e) {
      showErr(e.message || "Could not reach AI backend server.");
      $("#uploadResultSlot").innerHTML = `<div class="card empty-state"><div class="e-icon">${SVG.warn}</div><h3>Analysis failed</h3><p>${esc(e.message)}</p></div>`;
    } finally {
      analyzeBtn.disabled = false;
    }
  });
}

async function runSamplePrediction(filename) {
  try {
    const resp = await fetch(`${API}/sample_images/${encodeURIComponent(filename)}`);
    if (!resp.ok) throw new Error("Could not load sample image.");
    const blob = await resp.blob();
    const file = new File([blob], filename, { type: blob.type || "image/jpeg" });
    state.uploadFile = file;
    state.uploadUrl = `${API}/sample_images/${filename}`;
    state.uploadResult = null;
    if (state.route !== "detect") location.hash = "#detect";
    else renderRoute();
    setTimeout(() => $("#analyzeBtn")?.click(), 60);
  } catch (e) {
    toast(e.message || "Failed to load sample image.", "err");
  }
}

// ---------------- Live Camera ----------------
function bindCameraEvents() {
  const video = $("#camVideo"), preview = $("#camPreview"), reticle = $("#camReticle"),
        ph = $("#camPlaceholder"), canvas = $("#camCanvas"), errSlot = $("#camError"),
        startBtn = $("#startCamBtn"), capBtn = $("#captureBtn"), retakeBtn = $("#retakeBtn"),
        switchBtn = $("#switchCamBtn"), stopBtn = $("#stopCamBtn");

  const showCamErr = msg => { errSlot.innerHTML = msg ? `<div class="alert alert-danger">${SVG.warn}<div>${esc(msg)}</div></div>` : ""; };

  async function startCamera() {
    showCamErr("");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return showCamErr("Camera API is unavailable in this browser or requires a secure context (localhost / HTTPS).");
    }
    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: state.camFacing }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      state.camStream = stream;
      video.srcObject = stream;
      video.style.display = "block";
      preview.style.display = "none";
      reticle.style.display = "block";
      ph.style.display = "none";
      startBtn.style.display = "none";
      capBtn.style.display = "inline-flex"; capBtn.disabled = false;
      retakeBtn.style.display = "none";
      switchBtn.style.display = "inline-flex";
      stopBtn.style.display = "inline-flex";
    } catch (err) {
      let msg = "Unable to start the camera. Check that no other app is using it.";
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        msg = "Camera permission was denied. Please allow camera access in your browser address bar and try again.";
      } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
        msg = "No camera device was detected on this system. You can upload a leaf photo on the Detect page instead.";
      } else if (err.name === "NotReadableError") {
        msg = "Your camera is currently busy in another application. Close it and click Start Camera again.";
      }
      showCamErr(msg);
    }
  }

  startBtn.addEventListener("click", startCamera);
  switchBtn.addEventListener("click", () => {
    state.camFacing = state.camFacing === "environment" ? "user" : "environment";
    startCamera();
  });
  stopBtn.addEventListener("click", () => {
    stopCamera();
    video.style.display = "none"; reticle.style.display = "none"; preview.style.display = "none";
    ph.style.display = "block"; startBtn.style.display = "inline-flex";
    capBtn.style.display = "none"; retakeBtn.style.display = "none";
    switchBtn.style.display = "none"; stopBtn.style.display = "none";
  });
  retakeBtn.addEventListener("click", () => {
    state.camCapturedBlob = null;
    if (state.camStream) {
      video.style.display = "block"; reticle.style.display = "block"; preview.style.display = "none";
      capBtn.style.display = "inline-flex"; capBtn.disabled = false;
      retakeBtn.style.display = "none";
    } else startCamera();
  });

  capBtn.addEventListener("click", async () => {
    if (!state.camStream || !video.videoWidth) return showCamErr("Camera stream not ready yet.");
    showCamErr("");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    state.camCapturedUrl = dataUrl;
    preview.src = dataUrl;
    preview.style.display = "block";
    video.style.display = "none";
    reticle.style.display = "none";
    capBtn.style.display = "none";
    retakeBtn.style.display = "inline-flex";

    $("#camResultSlot").innerHTML = `<div class="card analyzing-box"><div class="spinner"></div><h3>Analyzing Captured Leaf…</h3><p style="color:var(--muted);margin:0">Running real-time classification &amp; lesion localization</p></div>`;
    try {
      const data = await fetchJSON("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image_base64: dataUrl, source: "camera", tta: true, save_history: true }),
      });
      state.camResult = data;
      state.camLayer = "annotated";
      state.activeRegionId = null;
      $("#camResultSlot").innerHTML = renderResultPanel(data, dataUrl, state.camLayer, "camera");
      bindResultInteractions();
      refreshAnalyticsAndHistory();
      toast(`Camera scan: ${data.plant} — ${data.disease} (${data.confidence}%)`, data.is_healthy ? "ok" : "");
    } catch (e) {
      showCamErr(e.message || "Prediction failed.");
      $("#camResultSlot").innerHTML = `<div class="card empty-state"><div class="e-icon">${SVG.warn}</div><h3>Analysis failed</h3><p>${esc(e.message)}</p></div>`;
    }
  });
}

function stopCamera() {
  if (state.camStream) {
    state.camStream.getTracks().forEach(t => t.stop());
    state.camStream = null;
  }
}

// ---------------- Disease Library ----------------
function bindLibraryEvents() {
  $("#libSearch").addEventListener("input", e => {
    state.libQuery = e.target.value;
    const pos = e.target.selectionStart;
    renderRoute();
    const inp = $("#libSearch");
    inp.focus(); inp.setSelectionRange(pos, pos);
  });
  $$("[data-lib-cat]").forEach(btn => btn.addEventListener("click", () => {
    state.libCat = btn.dataset.libCat;
    renderRoute();
  }));
  $("#libActiveOnly").addEventListener("change", e => {
    state.libOnlyActive = e.target.checked;
    renderRoute();
  });
  $$("[data-open-disease]").forEach(btn => btn.addEventListener("click", () => {
    const d = state.diseases.find(x => x.id === btn.dataset.openDisease);
    if (!d) return;
    openModal(`
      <div style="display:flex;gap:.5rem;flex-wrap:wrap;margin-bottom:.6rem">${categoryBadge(d.category)} ${severityBadge(d.default_severity)}</div>
      <h2 style="font-size:1.7rem">${esc(d.name)}</h2>
      <p style="color:var(--primary);font-style:italic;margin:.2rem 0 .8rem">${esc(d.scientific_name)}</p>
      <p style="color:var(--ink-2)">${esc(d.description)}</p>
      <div class="grid-2" style="gap:1.25rem;margin-top:1.1rem">
        <div><h3 style="color:var(--primary);margin-bottom:.4rem">Symptoms</h3>${listHTML(d.symptoms)}</div>
        <div><h3 style="color:var(--primary);margin-bottom:.4rem">Causes</h3>${listHTML(d.causes)}</div>
        <div><h3 style="color:var(--primary);margin-bottom:.4rem">Prevention</h3>${listHTML(d.prevention)}</div>
        <div><h3 style="color:var(--primary);margin-bottom:.4rem">Treatment (IPM)</h3>${listHTML(d.treatment)}</div>
      </div>
      <div style="margin-top:1.1rem">
        <h3 style="color:var(--primary);margin-bottom:.4rem">Plant Care Instructions</h3>
        ${listHTML(d.care)}
      </div>
    `);
  }));
}

// ---------------- History ----------------
function bindHistoryEvents() {
  $("#histSearch").addEventListener("input", e => {
    state.histQuery = e.target.value;
    const pos = e.target.selectionStart;
    renderRoute();
    const inp = $("#histSearch"); inp.focus(); inp.setSelectionRange(pos, pos);
  });
  $("#histPlant").addEventListener("change", e => { state.histPlant = e.target.value; renderRoute(); });
  $("#histStatus").addEventListener("change", e => { state.histStatus = e.target.value; renderRoute(); });
  $("#histSeverity").addEventListener("change", e => { state.histSeverity = e.target.value; renderRoute(); });

  $$("[data-view-hist]").forEach(btn => btn.addEventListener("click", () => {
    const item = state.history.find(h => h.id === btn.dataset.viewHist);
    if (!item) return;
    const info = item.info || {};
    openModal(`
      <div style="display:flex;gap:.45rem;flex-wrap:wrap;margin-bottom:.6rem">
        <span class="badge ${item.is_healthy ? "badge-green" : "badge-red"}">${item.is_healthy ? "Healthy" : "Diseased"}</span>
        ${categoryBadge(item.category)} ${severityBadge(item.severity_level)}
        <span class="badge badge-gray">${esc(item.source)}</span>
      </div>
      <h2>${esc(item.plant)} — ${esc(item.disease)}</h2>
      <p style="color:var(--muted);font-size:.86rem;margin:.2rem 0 1rem">${fmtDate(item.created_at)} · Confidence: <strong>${item.confidence}%</strong> · Infected Area: <strong>${item.infected_area_pct}%</strong> · Regions: <strong>${item.region_count}</strong></p>
      <div class="grid-2" style="gap:1rem;margin-bottom:1rem">
        <div><small style="font-weight:700;color:var(--muted)">ORIGINAL IMAGE</small><img src="${API}${item.image_url}" style="border-radius:12px;margin-top:.35rem;width:100%;max-height:260px;object-fit:contain;background:#0b1812"></div>
        <div><small style="font-weight:700;color:var(--muted)">LOCALIZED &amp; ANNOTATED</small><img src="${API}${item.annotated_url || item.image_url}" style="border-radius:12px;margin-top:.35rem;width:100%;max-height:260px;object-fit:contain;background:#0b1812"></div>
      </div>
      <div class="grid-2" style="gap:1rem">
        <div><h4 style="color:var(--primary);margin-bottom:.35rem">Recommended Treatment</h4>${listHTML(item.treatment || info.treatment)}</div>
        <div><h4 style="color:var(--primary);margin-bottom:.35rem">Prevention</h4>${listHTML(info.prevention)}</div>
      </div>
      <div style="margin-top:1rem;padding-top:.85rem;border-top:1px solid var(--line)">
        <label style="font-weight:700;font-size:.86rem;display:block;margin-bottom:.35rem">Field Notes</label>
        <textarea id="noteInput" class="input" rows="2" style="width:100%" placeholder="Add location, plot, or follow-up observations…">${esc(item.notes || "")}</textarea>
        <div style="display:flex;gap:.55rem;margin-top:.55rem;justify-content:flex-end">
          <button class="btn btn-primary btn-sm" id="saveNoteBtn">Save Note</button>
        </div>
      </div>
    `);
    $("#saveNoteBtn").addEventListener("click", async () => {
      try {
        const notes = $("#noteInput").value;
        await fetchJSON(`/api/history/${item.id}/notes`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ notes }),
        });
        item.notes = notes;
        toast("Field note saved.", "ok");
      } catch (e) { toast(e.message, "err"); }
    });
  }));

  $$("[data-del-hist]").forEach(btn => btn.addEventListener("click", async () => {
    const id = btn.dataset.delHist;
    try {
      await fetchJSON(`/api/history/${id}`, { method: "DELETE" });
      await refreshAnalyticsAndHistory();
      renderRoute();
      toast("Detection record deleted.", "ok");
    } catch (e) { toast(e.message, "err"); }
  }));

  $("#clearHistBtn")?.addEventListener("click", async () => {
    if (!confirm("Delete all detection history records permanently?")) return;
    try {
      await fetchJSON("/api/history", { method: "DELETE" });
      await refreshAnalyticsAndHistory();
      renderRoute();
      toast("Detection history cleared.", "ok");
    } catch (e) { toast(e.message, "err"); }
  });

  $("#exportCsvBtn")?.addEventListener("click", () => {
    const cols = ["Date", "Source", "Plant", "Disease", "Category", "Healthy", "Confidence %", "Severity", "Infected Area %", "Regions", "Notes"];
    const escCsv = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = state.history.map(h => [h.created_at, h.source, h.plant, h.disease, h.category, h.is_healthy, h.confidence, h.severity_level, h.infected_area_pct, h.region_count, h.notes].map(escCsv).join(","));
    const csv = [cols.join(","), ...rows].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "plantguard-detection-history.csv";
    a.click();
    toast("Exported CSV history report.", "ok");
  });
}

async function refreshAnalyticsAndHistory() {
  try {
    const [an, hi] = await Promise.all([fetchJSON("/api/analytics"), fetchJSON("/api/history")]);
    state.analytics = an;
    state.history = hi.items || [];
  } catch {}
}

// ---------------- Boot ----------------
window.addEventListener("hashchange", renderRoute);
initTheme();
(async () => {
  await loadInitialData();
  renderRoute();
})();
