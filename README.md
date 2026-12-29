# ✦ A Little Love Note — New Year 2027

A small, decorative New Year website you can send to the one you love: fireworks drifting over a midnight-plum sky, a heartfelt wish, a framed photo of the two of you, and a hand-written letter — revealed as a gentle, linear story in three chapters.

- **Chapter One — The Wish:** a big calligraphic *Happy New Year*, the upcoming year, and your message.
- **Chapter Two — Our Moment:** a polaroid-style frame (with a sweet caption) and a note underneath.
- **Chapter Three — My Letter:** a cream-paper letter with a wax-seal P.S. and your signature.

No frameworks, no build step, no accounts, no external requests at runtime. Everything is plain HTML, CSS and JavaScript, and the fonts are bundled locally so it loads fast and works offline.

---

## 1. Make it yours (2 minutes)

Everything you need to personalize lives in **`js/config.js`**. Open it in any text editor (Notepad, VS Code, TextEdit…), change the values, save, and refresh the page.

```js
window.LOVE_CONFIG = {
  to: "My Love",          // their name → header, tab title, "For …" line, "My dearest …,"
  from: "",               // your name → signature. Leave "" for "with all my heart"
  year: "auto",           // "auto" = upcoming New Year (Dec 2026 → 2027)
  photo: "assets/us.jpg",
  photoAlt: "A favourite photograph of us",
};
```

**Add your photo.** The easiest way is to replace **`assets/us.jpg`** with your own picture, keeping the same file name. A landscape (4:3) photo looks best, around 1200–1600 px wide and under ~500 KB so the page stays quick to load.

Prefer to keep the original file? Drop your image into `assets/` under a new name and point `photo` at it, e.g. `photo: "assets/our-trip.jpg"`. If the photo ever fails to load, the page automatically falls back to the illustrated placeholder (`assets/us-placeholder.svg`), so the layout never breaks.

**Rewrite any words (optional).** Un-comment (or add) these lines in `js/config.js`:

```js
heroMessage: "Your own New Year wish…",
photoCaption: "the caption written on the polaroid…",
photoNote: "the message right below the picture…",
```

To change the **letter itself**, edit the paragraphs inside `<article class="letter">` in `index.html` — they are plain text between `<p>` tags. (The salutation, date, signature and footer are filled in automatically from `config.js`.)

**Year logic.** With `year: "auto"`, January uses the current year and any other month uses the next one. You can also hard-code it: `year: "2028"`.

---

## 2. Preview it

Just double-click `index.html` — that's it. Everything is relative and the fonts are embedded, so the page looks exactly the same opened from your folder, from a USB stick, or online.

If you'd rather preview it over a local server (closer to how GitHub Pages will serve it):

```powershell
# from inside the new-year-love folder (Python 3)
python -m http.server 4173 --bind 127.0.0.1
# then open http://127.0.0.1:4173/
```

---

## 3. Put it online for free with GitHub Pages

You'll need a free [GitHub](https://github.com) account. On the free plan, the repository must be **public** for Pages to be enabled.

### Option A — no command line (drag & drop)

1. On GitHub, click **+ → New repository**. Name it something like `new-year-love`, choose **Public**, and click **Create repository**.
2. On the next page click **uploading an existing file**.
3. Drag in **the contents of this folder** (not the folder itself): `index.html`, the `css`, `js` and `assets` folders, `.nojekyll`, and optionally this `README.md`. Commit the changes.
4. Go to the repository's **Settings → Pages**. Under *Build and deployment* choose **Deploy from a branch**, Branch: **`main`**, folder: **`/ (root)`**, then **Save**.
5. Wait about a minute. Your site is live at:

   ```
   https://<your-username>.github.io/<repository-name>/
   ```

   For example `https://ayan0012.github.io/new-year-love/`.

> **Why `.nojekyll`?** It tells GitHub Pages to serve the files exactly as they are, without running them through the Jekyll site generator. It is already included — leave it in place.

### Option B — with Git (command line)

Run these from inside the `new-year-love` folder, replacing the URL with your own empty repository:

```powershell
git init -b main
git add .
git commit -m "Our New Year love note"
git remote add origin https://github.com/<your-username>/new-year-love.git
git push -u origin main
```

Then enable Pages once, exactly as in step 4 above (**Settings → Pages → Deploy from a branch → `main` / root**).

### Updating the live site later

Edit `js/config.js` (or swap `assets/us.jpg`), save, then either upload the changed file again on GitHub (**Add file → Upload files**) or run:

```powershell
git add .
git commit -m "Update photo and names"
git push
```

GitHub Pages republishes automatically in about a minute. If you still see the old version, hard-refresh (Ctrl + F5, or Cmd + Shift + R on a Mac).

### Sharing it

Send the link on New Year's Eve and add a little message of your own. On phones it opens as a single, smooth vertical story, with the chapters in a pill bar at the bottom. (Tip: you can also share a direct link to a chapter, e.g. `…/new-year-love/#letter`.)

---

## 4. What's inside

| Path | What it does |
| --- | --- |
| `index.html` | All the page structure and the letter's text. |
| `css/styles.css` | The whole look: night sky, gold frame, polaroid, paper letter, responsive and reduced-motion styles. |
| `css/fonts.css` | The three typefaces, embedded in the stylesheet so they load everywhere (including double-clicked files). |
| `js/config.js` | **Your names, year, photo and optional wording — edit this one.** |
| `js/main.js` | Applies the config, random stars, reveal animations, chapter navigation and reading progress. |
| `js/fireworks.js` | Canvas fireworks: peonies, chrysanthemums, willows, rings and hearts, plus tap-to-launch and cursor sparkles. |
| `js/music.js` | A soft music-box waltz generated live with the Web Audio API — no audio files. |
| `assets/us.jpg` | The couple photo (currently a stylized placeholder illustration). **Replace with your own.** |
| `assets/us-placeholder.svg` | Illustrated fallback shown if the photo is missing. |
| `assets/fonts/` | The original WOFF2 files for Cormorant Garamond, Great Vibes and Montserrat (already embedded in `css/fonts.css`; kept here for reference). |
| `.nojekyll` | Tells GitHub Pages to serve the files as-is. |

### Little details worth knowing

- **Music:** the page never autoplays sound. The music-box melody is armed by default and begins on the first tap, click or keypress (the **Music** button in the header shows its state). Tap that button any time to mute or unmute; the choice is remembered on the next visit. If the browser blocks audio, the site works perfectly without it.
- **Fireworks:** the sky bursts on its own, and you can click or tap any empty patch of sky to set one off yourself. On desktop, moving the pointer leaves a faint trail of gold dust. In the letter chapter the show quiets down so the letter stays easy to read.
- **Reduced motion:** if your device asks for reduced motion, the fireworks are painted as a single still scene and all animation, smooth scrolling and reveals are switched off.
- **Accessibility:** proper headings, a skip link, visible focus rings, real buttons and links, and enough color contrast for the body text.
- **Fonts:** Cormorant Garamond, Great Vibes and Montserrat are open-source fonts from Google Fonts, used under the SIL Open Font License; they are embedded in `css/fonts.css`, so the site never calls out to a CDN.

### A quick note on privacy

Anything in a public GitHub Pages site is visible to anyone who has the link (and can be indexed by search engines). Keep the letter sweet rather than sensitive, and don't put an address, phone number or anything private in the photo. If you want it truly private, share the link only with your person — or use unlisted hosting instead.

---

Made with all my heart. Happy New Year ✦
