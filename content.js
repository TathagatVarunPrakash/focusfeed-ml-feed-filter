
// FocusFeed content script v2: ML relevance filtering for YouTube + Instagram.
// Scoring: TF-IDF cosine similarity to a topic profile (focus-model.js),
// improved over time by Rocchio relevance feedback from like/dislike clicks.
(function () {
  const ML = window.FocusFeedML;
  const DEFAULTS = {
    enabled: true, topics: "", blocked: "", mode: "allowlist",
    hideShorts: true, blockShortsPage: true, hideSidebar: false, hideComments: false,
    threshold: 0.04, learning: true, liked: [], disliked: [],
  };
  let cfg = { ...DEFAULTS };
  let hiddenCount = 0;
  const isYT = location.hostname.includes("youtube.com");
  const isIG = location.hostname.includes("instagram.com");

  const parseList = (s) => (s || "").split(/[,\n]/).map((x) => x.trim().toLowerCase()).filter(Boolean);

  function setHidden(el, hide) {
    if (hide) {
      if (el.dataset.focusfeedHidden !== "1") {
        el.dataset.focusfeedHidden = "1";
        el.dataset.focusfeedDisplay = el.style.display || "";
        el.style.display = "none";
        hiddenCount++;
      }
    } else if (el.dataset.focusfeedHidden === "1") {
      el.style.display = el.dataset.focusfeedDisplay || "";
      delete el.dataset.focusfeedHidden;
      hiddenCount = Math.max(0, hiddenCount - 1);
    }
  }

  function banner() {
    let b = document.getElementById("focusfeed-banner");
    if (!cfg.enabled) { if (b) b.remove(); return; }
    if (!b) {
      b = document.createElement("div");
      b.id = "focusfeed-banner";
      b.style.cssText = "position:fixed;bottom:14px;right:14px;z-index:99999;background:#111;color:#fff;" +
        "font:12px system-ui,sans-serif;padding:7px 11px;border-radius:999px;opacity:.92;pointer-events:none";
      document.body.appendChild(b);
    }
    b.textContent = parseList(cfg.topics).length
      ? `FocusFeed ML: ${hiddenCount} off-topic hidden`
      : "FocusFeed: set your topics in the extension popup";
  }

  // Feedback buttons: teach the model what relevant looks like.
  function addFeedback(card, text) {
    if (!cfg.learning || card.dataset.focusfeedFb === "1") return;
    card.dataset.focusfeedFb = "1";
    if (getComputedStyle(card).position === "static") card.style.position = "relative";
    const wrap = document.createElement("div");
    wrap.style.cssText = "position:absolute;top:6px;right:6px;z-index:50;display:flex;gap:4px;opacity:.85";
    for (const [label, key] of [["More like this", "liked"], ["Less like this", "disliked"]]) {
      const btn = document.createElement("button");
      btn.textContent = key === "liked" ? "✓" : "✕";
      btn.title = label + " (trains FocusFeed)";
      btn.style.cssText = "width:24px;height:24px;border-radius:999px;border:0;cursor:pointer;" +
        "background:rgba(0,0,0,.65);color:#fff;font-size:12px;line-height:1";
      btn.addEventListener("click", (e) => {
        e.preventDefault(); e.stopPropagation();
        const list = [...(cfg[key] || []), text.slice(0, 200)].slice(-60);
        cfg[key] = list;
        chrome.storage.sync.set({ [key]: list });
        btn.textContent = "•";
        schedule();
      });
      wrap.appendChild(btn);
    }
    card.appendChild(wrap);
  }

  // Core decision: hard-block words, else ML relevance score vs threshold.
  function decide(items) {
    const topics = parseList(cfg.topics);
    const blocked = parseList(cfg.blocked);
    const idf = ML.buildIdf(items.map((i) => i.text));
    const profile = ML.buildProfile(
      cfg.topics, cfg.learning ? cfg.liked : [], cfg.learning ? cfg.disliked : [], idf);
    for (const item of items) {
      const lower = item.text.toLowerCase();
      let show = true;
      if (blocked.some((w) => lower.includes(w))) show = false;
      else if (cfg.mode === "allowlist" && topics.length) {
        show = ML.score(item.text, profile, idf) >= Number(cfg.threshold || 0.04);
      }
      setHidden(item.el, !show);
      if (show) addFeedback(item.el, item.text);
    }
  }

  function blockShortsPage() {
    if (!cfg.blockShortsPage) return;
    if (isYT && location.pathname.startsWith("/shorts")) location.replace("https://www.youtube.com/");
    if (isIG && (location.pathname.startsWith("/reels") || location.pathname.startsWith("/explore")))
      location.replace("https://www.instagram.com/");
  }

  function filterYouTube() {
    if (cfg.hideShorts) {
      document.querySelectorAll("ytd-reel-shelf-renderer, ytd-rich-shelf-renderer[is-shorts]")
        .forEach((el) => setHidden(el.closest("ytd-rich-section-renderer") || el, true));
    }
    const items = [];
    document.querySelectorAll(
      "ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer, ytd-grid-video-renderer"
    ).forEach((card) => {
      if (cfg.hideShorts && card.querySelector("a[href^='/shorts']")) return setHidden(card, true);
      const title = card.querySelector("#video-title, a#video-title-link");
      const channel = card.querySelector("#channel-name, ytd-channel-name");
      const text = `${title ? title.textContent : ""} ${channel ? channel.textContent : ""}`.trim();
      if (text) items.push({ el: card, text });
    });
    decide(items);
    if (cfg.hideSidebar) document.querySelectorAll("#secondary").forEach((el) => setHidden(el, true));
    if (cfg.hideComments) document.querySelectorAll("ytd-comments#comments").forEach((el) => setHidden(el, true));
  }

  function filterInstagram() {
    const items = [];
    document.querySelectorAll("article").forEach((post) => {
      if (cfg.hideShorts && post.querySelector("a[href*='/reel/']")) return setHidden(post, true);
      const text = (post.innerText || "").trim();
      if (text) items.push({ el: post, text });
    });
    decide(items);
  }

  function run() {
    if (!cfg.enabled) {
      document.querySelectorAll("[data-focusfeed-hidden='1']").forEach((el) => setHidden(el, false));
      banner(); return;
    }
    blockShortsPage();
    if (isYT) filterYouTube();
    if (isIG) filterInstagram();
    banner();
  }

  let timer = null;
  const schedule = () => { clearTimeout(timer); timer = setTimeout(run, 250); };

  chrome.storage.sync.get(DEFAULTS, (saved) => {
    cfg = { ...DEFAULTS, ...saved };
    run();
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync") return;
    for (const k of Object.keys(changes)) cfg[k] = changes[k].newValue;
    document.querySelectorAll("[data-focusfeed-hidden='1']").forEach((el) => setHidden(el, false));
    hiddenCount = 0;
    run();
  });

  let lastUrl = location.href;
  setInterval(() => { if (location.href !== lastUrl) { lastUrl = location.href; schedule(); } }, 800);
})();
