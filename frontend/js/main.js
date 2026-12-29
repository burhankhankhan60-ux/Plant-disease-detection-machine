// Same origin when served by Flask; fallback to localhost if the HTML file is opened directly.
const API = location.protocol.startsWith("http") ? "" : "http://127.0.0.1:5000";
const $ = id => document.getElementById(id);
const drop = $("drop"), fileInput = $("file"), preview = $("preview");
const analyzeBtn = $("analyze"), alertBox = $("alertBox"), result = $("result");
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
let selected = null;

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const list = a => a && a.length ? `<ul>${a.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "<p class='small muted'>Not available.</p>";
const showError = m => { alertBox.textContent = m; alertBox.classList.remove("d-none"); };
const clearError = () => alertBox.classList.add("d-none");

function setFile(f) {
  clearError();
  if (!f) return;
  if (!ALLOWED.includes(f.type)) return showError("Unsupported file type. Upload a JPG, PNG or WEBP image.");
  if (f.size > 5 * 1024 * 1024) return showError("Image is larger than 5 MB. Please upload a smaller file.");
  selected = f;
  preview.src = URL.createObjectURL(f);
  preview.classList.remove("d-none");
  $("dropText").classList.add("d-none");
  analyzeBtn.disabled = false;
}

drop.onclick = () => fileInput.click();
drop.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileInput.click(); } };
fileInput.onchange = () => setFile(fileInput.files[0]);
["dragover", "dragenter"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); }));
["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); }));
drop.addEventListener("drop", e => setFile(e.dataTransfer.files[0]));

$("reset").onclick = () => {
  selected = null; fileInput.value = ""; preview.classList.add("d-none");
  $("dropText").classList.remove("d-none"); analyzeBtn.disabled = true; clearError();
  result.innerHTML = '<div class="empty">Your result will appear here after you analyze an image.</div>';
};

analyzeBtn.onclick = async () => {
  if (!selected) return showError("Choose a leaf image first.");
  clearError(); analyzeBtn.disabled = true;
  result.innerHTML = '<div class="empty flex-column gap-3"><div class="spinner-leaf"></div>Analyzing leaf…</div>';
  const fd = new FormData(); fd.append("image", selected);
  try {
    const res = await fetch(API + "/api/predict", { method: "POST", body: fd });
    const data = await res.json();
    if (!data.success) throw new Error(data.error || "Prediction failed.");
    render(data);
  } catch (e) {
    result.innerHTML = '<div class="empty">No result.</div>';
    showError(e instanceof TypeError ? "Cannot reach the server. Start it with: python backend/app.py" : e.message);
  } finally { analyzeBtn.disabled = false; }
};

function render(d) {
  const i = d.info;
  const pane = (k, t, c, on) => [`<li class="nav-item"><button class="nav-link${on ? " active" : ""}" data-bs-toggle="tab" data-bs-target="#r-${k}" type="button">${t}</button></li>`,
    `<div class="tab-pane fade${on ? " show active" : ""}" id="r-${k}">${c}</div>`];
  const P = [pane("sum", "Summary", `<p>${esc(i.description)}</p>${d.low_confidence ? '<p class="small text-danger">Low confidence. Try a clearer, closer photo of a single leaf.</p>' : ""}
      <h4 class="h6 text-success">Top 3 predictions</h4><ul class="top3 list-unstyled small">${d.top3.map(t => `<li><span>${esc(t.label)}</span><span>${t.confidence}%</span></li>`).join("")}</ul>`, 1),
    pane("sym", "Symptoms", list(i.symptoms)), pane("cau", "Causes", list(i.causes)), pane("pre", "Prevention", list(i.prevention))];
  result.innerHTML = `
   <span class="status ${d.is_healthy ? "ok" : "bad"}">${d.is_healthy ? "Healthy plant" : "Diseased plant"}</span>
   <h3 class="mt-3 mb-0">${esc(d.disease)}</h3><p class="muted">Plant: ${esc(d.plant)}</p>
   <div class="d-flex justify-content-between small"><span>Confidence</span><strong>${d.confidence}%</strong></div>
   <div class="bar mb-3"><div id="fill"></div></div>
   <ul class="nav nav-tabs">${P.map(p => p[0]).join("")}</ul><div class="tab-content">${P.map(p => p[1]).join("")}</div>`;
  requestAnimationFrame(() => $("fill").style.width = d.confidence + "%");
}

// ---- Disease information with category tabs ----
let diseases = [], cat = "All";
const category = n => /bacteri|greening/i.test(n) ? "Bacterial" : /virus/i.test(n) ? "Viral" : /mite/i.test(n) ? "Pests" : "Fungal";
function drawDiseases() {
  const q = $("search").value.toLowerCase();
  const items = diseases.filter(d => (cat === "All" || category(d.name) === cat) && (d.name + d.description).toLowerCase().includes(q));
  $("noMatch").classList.toggle("d-none", items.length > 0);
  $("diseaseList").innerHTML = items.map(d => `
   <div class="col-md-6 col-lg-4"><div class="dcard">
    <h3>${esc(d.name)}</h3><p class="small mb-0">${esc(d.description)}</p>
    <h4>Symptoms</h4>${list(d.symptoms)}<h4>Causes</h4>${list(d.causes)}<h4>Prevention</h4>${list(d.prevention)}
   </div></div>`).join("");
}
fetch(API + "/api/diseases").then(r => r.json()).then(d => { diseases = d; drawDiseases(); })
  .catch(() => $("diseaseList").innerHTML = '<p class="muted">Start the Flask server to load disease information.</p>');
$("search").oninput = drawDiseases;
$("catTabs").addEventListener("click", e => {
  const b = e.target.closest("[data-cat]"); if (!b) return;
  document.querySelectorAll("#catTabs .nav-link").forEach(x => x.classList.remove("active"));
  b.classList.add("active"); cat = b.dataset.cat; drawDiseases();
});

// ---- Page navigation (buttons, brand and dropdown links) ----
document.querySelectorAll("[data-go]").forEach(el => el.addEventListener("click", e => {
  e.preventDefault();
  bootstrap.Tab.getOrCreateInstance($("t-" + el.dataset.go)).show();
  if (el.dataset.sub) bootstrap.Tab.getOrCreateInstance(document.querySelector(`[data-bs-target="${el.dataset.sub}"]`)).show();
  bootstrap.Collapse.getInstance($("menu"))?.hide();
}));
document.querySelectorAll("#topTabs [data-bs-toggle=tab]").forEach(t => t.addEventListener("shown.bs.tab", () => {
  window.scrollTo({ top: 0 }); bootstrap.Collapse.getInstance($("menu"))?.hide();
}));

// ---- Model status chip and real training results ----
fetch(API + "/api/health").then(r => r.json()).then(d => {
  const c = $("status"); c.textContent = d.model_loaded ? `Model ready · ${d.classes} classes` : "Model not trained";
  c.classList.add(d.model_loaded ? "on" : "off");
}).catch(() => { $("status").textContent = "Server offline"; $("status").classList.add("off"); });

function line(vals, color, W, H, n) {
  const pts = vals.map((v, i) => `${40 + i * (W - 60) / Math.max(n - 1, 1)},${H - 30 - (v - 80) / 20 * (H - 50)}`).join(" ");
  return `<polyline fill="none" stroke="${color}" stroke-width="2.5" points="${pts}"/>`;
}
fetch(API + "/api/metrics").then(r => r.json()).then(m => {
  if (m.success === false) throw 0;
  const W = 600, H = 260, n = m.epochs;
  const grid = [80, 90, 100].map(v => { const y = H - 30 - (v - 80) / 20 * (H - 50); return `<line x1="40" x2="${W - 20}" y1="${y}" y2="${y}" stroke="#d5e5da"/><text x="6" y="${y + 4}" font-size="11" fill="#5b6b62">${v}%</text>`; }).join("");
  $("metrics").innerHTML = `
   <div class="kpis"><div class="kpi"><b>${m.val_accuracy}%</b>Validation accuracy</div><div class="kpi"><b>${m.val_loss}</b>Validation loss</div>
   <div class="kpi"><b>${m.classes}</b>Classes</div><div class="kpi"><b>${m.epochs}</b>Epochs</div></div>
   <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Training and validation accuracy per epoch">${grid}${line(m.train_acc, "#1f7a4d", W, H, n)}${line(m.val_acc, "#e0a100", W, H, n)}
   <text x="50" y="16" font-size="12" fill="#1f7a4d">Training accuracy</text><text x="170" y="16" font-size="12" fill="#b07f00">Validation accuracy</text>
   <text x="${W / 2 - 20}" y="${H - 6}" font-size="11" fill="#5b6b62">Epoch</text></svg>`;
}).catch(() => $("metrics").innerHTML = '<p class="muted">Results appear here after you train the model (<code>python model/train.py</code>).</p>');
