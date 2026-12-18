# FocusFeed — ML Feed-Filtering Chrome Extension

A Chrome extension (Manifest V3) that filters YouTube and Instagram feeds
down to topics you choose, so the feed stays on what you came for. The
relevance model runs fully on-device: no server, no account, and no browsing
data leaves the browser.

## How it works

- **TF-IDF relevance model** (`focus-model.js`): each video title / post
  caption becomes a TF-IDF vector, with IDF computed live from the current
  feed corpus so words that appear everywhere count for less.
- **Topic profile**: your chosen topics are expanded with related terms
  (e.g. DSA also matches trees, graphs, sorting, recursion) and turned into a
  profile vector; a card stays visible when its cosine similarity to the
  profile clears an adjustable threshold.
- **Rocchio relevance feedback**: ✓ / ✕ buttons on each card shift the
  profile centroid toward content you keep and away from content you reject,
  so the filter personalises over time without any training data leaving the
  device.
- **Real-time filtering** (`content.js`): a DOM mutation observer scores new
  cards as the feed loads and hides off-topic items, Shorts shelves and
  Reels; Shorts/Reels/Explore pages can be blocked outright. A small counter
  shows how many items were hidden.
- **Modes**: Strict (only my topics) or Light (hide only blocked words), plus
  an always-block list. Settings sync through your Chrome profile.

## Benchmark

`node benchmark/benchmark.js` scores the model on 60 hand-labelled titles
(topics: data structures, algorithms, programming, machine learning) at the
default threshold:

| Precision | Recall | F1 | Accuracy |
|---|---|---|---|
| 1.00 | 0.80 | 0.89 | 0.90 |

Feedback learning check in the same script: disliking gaming content drops
its relevance score from 0.26 to 0.11.

Honest limitation: the benchmark is small and hand-labelled by the author, so
treat F1 0.89 as a sanity check on the scoring pipeline, not a field
accuracy claim. Filtering also only sees titles/captions — a relevant video
with a vague title ("You won't believe this!") scores low and is hidden in
Strict mode, which is intentional for a focus tool.

## Install (developer mode)

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode** (top-right).
3. Click **Load unpacked** and select this folder.
4. Pin FocusFeed, click the icon, enter your topics (comma separated), Save.
5. Open YouTube or Instagram — the feed is filtered.

## Files

- `focus-model.js` — TF-IDF model, topic expansion, Rocchio feedback
- `content.js` — feed scanning, hiding, ✓ / ✕ buttons, hidden counter
- `popup.html` / `popup.js` — topics, mode, threshold and block-list settings
- `benchmark/` — labelled-title benchmark and recorded results
- `manifest.json` — Manifest V3 declaration (storage permission only)
