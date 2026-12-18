const DEFAULTS = {
  enabled: true,
  topics: "",
  blocked: "",
  mode: "allowlist",
  hideShorts: true,
  blockShortsPage: true,
  hideSidebar: false,
  hideComments: false,
  threshold: 0.04,
  learning: true,
};

const fields = ["enabled", "topics", "blocked", "mode", "hideShorts", "blockShortsPage", "hideSidebar", "hideComments", "threshold", "learning"];

chrome.storage.sync.get(DEFAULTS, (cfg) => {
  for (const f of fields) {
    const el = document.getElementById(f);
    if (el.type === "checkbox") el.checked = !!cfg[f];
    else el.value = cfg[f];
  }
});

document.getElementById("save").addEventListener("click", () => {
  const cfg = {};
  for (const f of fields) {
    const el = document.getElementById(f);
    cfg[f] = el.type === "checkbox" ? el.checked : el.type === "range" ? Number(el.value) : el.value.trim();
  }
  chrome.storage.sync.set(cfg, () => {
    document.getElementById("status").textContent = "Saved. Open YouTube/Instagram tabs update automatically.";
    setTimeout(() => (document.getElementById("status").textContent = ""), 3000);
  });
});

const thr = document.getElementById("threshold");
const thrVal = document.getElementById("thresholdVal");
const showThr = () => (thrVal.textContent = Number(thr.value).toFixed(2));
thr.addEventListener("input", showThr);
setTimeout(showThr, 100);
