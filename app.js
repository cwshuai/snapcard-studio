// SnapCard Studio — 100% client-side visual card generator with Gumroad License API
const GUMROAD_PRODUCT_ID = "XnNV2xOxa7pcvTxT_NWuxw==";

const THEMES = [
  { id: "midnight", name: "Midnight", pro: false, bg1: "#0f172a", bg2: "#1e3a8a", card: "#ffffff", text: "#0f172a", body: "#334155", accent: "#2563eb", pillBg: "#eff6ff", pillText: "#1d4ed8" },
  { id: "paper", name: "Editorial", pro: false, bg1: "#f5f0e6", bg2: "#e8dfd1", card: "#fffdf9", text: "#1c1917", body: "#44403c", accent: "#b45309", pillBg: "#fef3c7", pillText: "#92400e" },
  { id: "slate", name: "Minimal", pro: false, bg1: "#e2e8f0", bg2: "#cbd5e1", card: "#ffffff", text: "#0f172a", body: "#475569", accent: "#0f172a", pillBg: "#f1f5f9", pillText: "#0f172a" },
  { id: "obsidian", name: "Dark Glass", pro: true, bg1: "#09090b", bg2: "#27272a", card: "#18181b", text: "#fafafa", body: "#d4d4d8", accent: "#38bdf8", pillBg: "rgba(56,189,248,0.16)", pillText: "#7dd3fc" },
  { id: "terminal", name: "Terminal", pro: true, bg1: "#052e16", bg2: "#064e3b", card: "#0b1512", text: "#ecfdf5", body: "#a7f3d0", accent: "#22c55e", pillBg: "rgba(34,197,94,0.16)", pillText: "#4ade80" },
  { id: "sunset", name: "Sunset", pro: true, bg1: "#f97316", bg2: "#db2777", card: "#ffffff", text: "#18181b", body: "#3f3f46", accent: "#db2777", pillBg: "#fce7f3", pillText: "#be185d" },
  { id: "royal", name: "Royal", pro: true, bg1: "#312e81", bg2: "#6d28d9", card: "#ffffff", text: "#1e1b4b", body: "#4338ca", accent: "#7c3aed", pillBg: "#f3e8ff", pillText: "#6d28d9" },
  { id: "ocean", name: "Ocean", pro: true, bg1: "#0c4a6e", bg2: "#0d9488", card: "#f8fafc", text: "#0f172a", body: "#334155", accent: "#0284c7", pillBg: "#e0f2fe", pillText: "#0369a1" },
];

const RATIOS = {
  "16:9": { w: 1600, h: 900 },
  "1:1":  { w: 1200, h: 1200 },
  "4:5":  { w: 1200, h: 1500 },
};

let state = {
  ratio: "16:9",
  themeId: "midnight",
  isPro: localStorage.getItem("snapcard_pro") === "1",
};

const els = {
  tag: document.getElementById("cardTag"),
  title: document.getElementById("cardTitle"),
  body: document.getElementById("cardBody"),
  author: document.getElementById("authorName"),
  handle: document.getElementById("authorHandle"),
  hideWatermark: document.getElementById("hideWatermark"),
  canvas: document.getElementById("cardCanvas"),
  dimsLabel: document.getElementById("dimsLabel"),
  themeGrid: document.getElementById("themeGrid"),
  planBadge: document.getElementById("planBadge"),
  statusToast: document.getElementById("statusToast"),
  modal: document.getElementById("licenseModal"),
  licenseKeyInput: document.getElementById("licenseKeyInput"),
  licenseMsg: document.getElementById("licenseMsg"),
};

function updateProUI() {
  els.planBadge.textContent = state.isPro ? "PRO" : "FREE";
  els.planBadge.classList.toggle("is-pro", state.isPro);
  renderThemes();
  drawCard();
}

function renderThemes() {
  els.themeGrid.innerHTML = "";
  THEMES.forEach((t) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "theme-swatch" + (t.id === state.themeId ? " active" : "");
    btn.style.background = `linear-gradient(135deg, ${t.bg1}, ${t.bg2})`;
    btn.title = t.name + (t.pro ? " (Pro)" : "");
    if (t.pro && !state.isPro) {
      btn.innerHTML = `<span class="lock">🔒</span>`;
    }
    btn.addEventListener("click", () => {
      if (t.pro && !state.isPro) {
        openModal();
        return;
      }
      state.themeId = t.id;
      renderThemes();
      drawCard();
    });
    els.themeGrid.appendChild(btn);
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapLines(ctx, text, maxWidth) {
  const paragraphs = text.split("\n");
  const lines = [];
  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push("");
      continue;
    }
    let current = "";
    // Support both English words and CJK characters cleanly
    const tokens = para.match(/[\u4e00-\u9fff]|[^\s\u4e00-\u9fff]+\s*|\s+/g) || [para];
    for (const tok of tokens) {
      const test = current + tok;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current.trimEnd());
        current = tok.trimStart();
      } else {
        current = test;
      }
    }
    if (current) lines.push(current.trimEnd());
  }
  return lines;
}

function drawCard() {
  const { w, h } = RATIOS[state.ratio];
  const theme = THEMES.find((t) => t.id === state.themeId) || THEMES[0];
  const canvas = els.canvas;
  canvas.width = w;
  canvas.height = h;
  els.dimsLabel.textContent = `${w} × ${h} px`;

  const ctx = canvas.getContext("2d");

  // Outer gradient background
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, theme.bg1);
  grad.addColorStop(1, theme.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle ambient glow
  ctx.save();
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(w * 0.85, h * 0.15, Math.min(w, h) * 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Inner floating card
  const pad = Math.round(Math.min(w, h) * 0.085);
  const cx = pad, cy = pad, cw = w - pad * 2, ch = h - pad * 2;

  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.28)";
  ctx.shadowBlur = 48;
  ctx.shadowOffsetY = 20;
  ctx.fillStyle = theme.card;
  roundRect(ctx, cx, cy, cw, ch, 32);
  ctx.fill();
  ctx.restore();

  const innerPad = Math.round(Math.min(cw, ch) * 0.085);
  const tx = cx + innerPad;
  const maxTextW = cw - innerPad * 2;
  let cursorY = cy + innerPad;

  // Eyebrow pill
  const tagText = els.tag.value.trim();
  if (tagText) {
    ctx.font = '700 22px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    const tw = ctx.measureText(tagText).width;
    const pillW = tw + 36, pillH = 44;
    ctx.fillStyle = theme.pillBg;
    roundRect(ctx, tx, cursorY, pillW, pillH, 22);
    ctx.fill();
    ctx.fillStyle = theme.pillText;
    ctx.textBaseline = "middle";
    ctx.fillText(tagText, tx + 18, cursorY + pillH / 2 + 1);
    cursorY += pillH + 34;
  }

  // Headline
  const titleText = els.title.value.trim();
  if (titleText) {
    const titleSize = state.ratio === "16:9" ? 56 : 54;
    ctx.font = `800 ${titleSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.fillStyle = theme.text;
    ctx.textBaseline = "top";
    const tLines = wrapLines(ctx, titleText, maxTextW);
    for (const line of tLines) {
      ctx.fillText(line, tx, cursorY);
      cursorY += Math.round(titleSize * 1.24);
    }
    cursorY += 22;
  }

  // Accent divider
  ctx.fillStyle = theme.accent;
  roundRect(ctx, tx, cursorY, 72, 6, 3);
  ctx.fill();
  cursorY += 36;

  // Body
  const bodyText = els.body.value;
  if (bodyText.trim()) {
    const bodySize = state.ratio === "16:9" ? 31 : 32;
    ctx.font = `500 ${bodySize}px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.fillStyle = theme.body;
    ctx.textBaseline = "top";
    const bLines = wrapLines(ctx, bodyText, maxTextW);
    const maxBodyY = cy + ch - innerPad - 86;
    for (const line of bLines) {
      if (cursorY > maxBodyY) break;
      if (line === "") {
        cursorY += Math.round(bodySize * 0.7);
      } else {
        ctx.fillText(line, tx, cursorY);
        cursorY += Math.round(bodySize * 1.52);
      }
    }
  }

  // Footer author bar
  const footerY = cy + ch - innerPad - 46;
  const author = els.author.value.trim();
  const handle = els.handle.value.trim();
  if (author || handle) {
    // Avatar circle
    ctx.fillStyle = theme.accent;
    ctx.beginPath();
    ctx.arc(tx + 22, footerY + 22, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = '800 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText((author || "S")[0].toUpperCase(), tx + 22, footerY + 23);
    ctx.textAlign = "left";

    ctx.fillStyle = theme.text;
    ctx.font = '700 24px -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif';
    ctx.fillText(author, tx + 58, footerY + 11);

    ctx.fillStyle = theme.body;
    ctx.globalAlpha = 0.75;
    ctx.font = '500 20px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(handle, tx + 58, footerY + 38);
    ctx.globalAlpha = 1;
  }

  // Subtle watermark on Free plan
  const showWatermark = !(state.isPro && els.hideWatermark.checked);
  if (showWatermark) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = theme.body;
    ctx.font = '600 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText("Made with SnapCard Studio", cx + cw - innerPad, footerY + 24);
    ctx.restore();
  }
}

function showToast(msg) {
  els.statusToast.textContent = msg;
  setTimeout(() => {
    if (els.statusToast.textContent === msg) els.statusToast.textContent = "";
  }, 2600);
}

function openModal() {
  els.licenseMsg.textContent = "";
  els.modal.classList.remove("hidden");
}
function closeModal() {
  els.modal.classList.add("hidden");
}

// Event Listeners
["input", "change"].forEach((ev) => {
  [els.tag, els.title, els.body, els.author, els.handle].forEach((el) => el.addEventListener(ev, drawCard));
});

els.hideWatermark.addEventListener("change", () => {
  if (!state.isPro && els.hideWatermark.checked) {
    els.hideWatermark.checked = false;
    openModal();
    return;
  }
  drawCard();
});

document.querySelectorAll("#ratioGroup .seg").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#ratioGroup .seg").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.ratio = btn.dataset.ratio;
    drawCard();
  });
});

document.getElementById("downloadPngBtn").addEventListener("click", () => {
  const link = document.createElement("a");
  link.download = `snapcard-${state.ratio.replace(":", "x")}-${Date.now()}.png`;
  link.href = els.canvas.toDataURL("image/png");
  link.click();
  showToast("✓ Crisp PNG downloaded!");
});

document.getElementById("copyPngBtn").addEventListener("click", () => {
  els.canvas.toBlob(async (blob) => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      showToast("✓ Copied to clipboard — paste straight into X!");
    } catch {
      showToast("Clipboard blocked in this browser — use Download PNG.");
    }
  });
});

document.getElementById("openLicenseBtn").addEventListener("click", openModal);
document.getElementById("closeModalBtn").addEventListener("click", closeModal);
els.modal.addEventListener("click", (e) => { if (e.target === els.modal) closeModal(); });

document.getElementById("verifyKeyBtn").addEventListener("click", async () => {
  const key = els.licenseKeyInput.value.trim();
  if (!key) {
    els.licenseMsg.style.color = "#f87171";
    els.licenseMsg.textContent = "Please enter your Gumroad license key.";
    return;
  }
  els.licenseMsg.style.color = "#94a3b8";
  els.licenseMsg.textContent = "Verifying license key...";
  try {
    const res = await fetch("https://api.gumroad.com/v2/licenses/verify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ product_id: GUMROAD_PRODUCT_ID, license_key: key }),
    });
    const data = await res.json();
    if (data.success && !data.purchase?.refunded && !data.purchase?.chargebacked) {
      state.isPro = true;
      localStorage.setItem("snapcard_pro", "1");
      els.hideWatermark.checked = true;
      els.licenseMsg.style.color = "#4ade80";
      els.licenseMsg.textContent = "✓ Pro unlocked! Enjoy all themes & zero watermark.";
      updateProUI();
      setTimeout(closeModal, 1000);
    } else {
      els.licenseMsg.style.color = "#f87171";
      els.licenseMsg.textContent = "Invalid or refunded license key.";
    }
  } catch {
    els.licenseMsg.style.color = "#f87171";
    els.licenseMsg.textContent = "Verification failed — check internet connection.";
  }
});

// Init
updateProUI();
