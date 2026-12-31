# ✦ A Little Love Note — New Year 2027

A small, decorative New Year website you can send to the one you love: fireworks drifting over a midnight-plum sky, a heartfelt wish, a turnable photo album of the two of you, a hand-written letter, a bouquet of flowers picked just for her — revealed as a gentle story that ends with sky lanterns and a firework countdown.

- **Chapter One — The Wish:** a big calligraphic *Happy New Year*, the upcoming year, and your message.
- **Chapter Two — Our Album:** a velvet-bound book you can actually turn — page by page, with 3D flips, up to 10 photos, a cover and a closing page — with a note underneath.
- **Chapter Three — My Letter:** a sealed envelope that opens to the cream-paper letter.
- **Chapter Four — Flowers:** a hand-tied bouquet of pink roses, blue blossoms, white and yellow daisies, and fresh greenery, wrapped in blush paper with a satin bow — tap it for a little petal shower.
- **Chapter Five — Sky:** hold the button to light a wish lantern that joins the others in the sky.
- **Chapter Six — Finale:** a countdown, then your messages written in fireworks.

No frameworks, no build step, no accounts, no external requests at runtime. Everything is plain HTML, CSS and JavaScript, and the fonts are bundled locally so it loads fast and works offline.

---

## Changes in this version

- **New chapter — Flowers:** a hand-tied bouquet between the letter and the lanterns, with pink roses, blue flowers, white daisies, yellow daisies and leaves. The flowers bloom as the chapter arrives, and clicking/tapping the bouquet (or pressing Enter/Space on it) shakes it and lets loose a shower of petals.
- **Six chapters everywhere:** the top navigation and bottom switcher now hold six chapters (Wish, Album, Letter, Bouquet, Lantern, Finale), and the letter's button leads to the bouquet.
- **Opening button:** the page waits for *Open your New Year wish*; nothing runs behind it, and the tap allows sound.
- **Firework sounds:** your files in `assets/sounds/` (`boom.mp3` for each burst, `launch.mp3` for rockets) replace the generated effects. File names and overall `volume` are under `sounds` in `js/config.js`.
- **More sparks:** fireworks use more particles.
- **Envelope:** *Open my letter* opens it with an animation; the letter can be put back.
- **Album:** the round heart sits in the upper right corner of each photo.
- **Lanterns:** chapter 4 keeps the same background lanterns, and a newly lit one floats with them.
- **Firework text:** `\n` starts a new line, the greeting is on three lines, and the list loops.
- **Refresh:** the page starts again from the first chapter.

### Handy settings

| To change | Where |
| --- | --- |
| Firework messages | `names` near the top of `js/finale.js`, e.g. `'Happy\nNew Year\n2027'` |
| Firework text size | the `const size =` line in `js/finale.js` |
| Countdown date | `targetDate` in `js/finale.js` (`null` = next 1 January, midnight) |
| Start-button countdown length | `previewFrom` in `js/finale.js`, in seconds |
| Colour of the finale | `palette` in `js/finale.js`: `multi`, `gold`, `cyan`, `crimson` |
| Album cover title size | add `.album .album-cover__title { font-size: 3rem !important; }` at the bottom of `css/styles.css` |
| Hide the colour button | add `.fn-hue { display: none !important; }` to `css/finale.css` |
| Hide *Read it again* | add `.site-footer a[href="#wish"] { display: none !important; }` to `css/styles.css` |
| Space above the envelope | add `.js .env-wrap { padding-top: 30px; }` to `css/letter.css` |
| Bouquet size | `--bouquet-h` inside `.bouquet` in `css/bouquet.css` |
| Bouquet note wording | the `<p>` inside `.flowers__note` in `index.html` |

A `targetDate` that has already passed starts the finale as soon as the page is opened.

---

## 1. Make it yours (2 minutes)

Everything you need to personalize lives in **`js/config.js`**. Open it in any text editor (Notepad, VS Code, TextEdit…), change the values, save, and refresh the page.

```js
window.LOVE_CONFIG = {
  to: "My Love",          // their name → header, tab title, "For …" line, "My dearest …,"
  from: "",               // your name → signature. Leave "" for "with all my heart"
  year: "auto",           // "auto" = upcoming New Year (Dec 2026 → 2027)
  album: {
    coverKicker: "Our Album",
    coverTitle: "Us",
    coverSubtitle: "a little book of favourite days",
    closingTitle: "…and the best is yet to come.",
    closingText: "Every picture with you is my favourite one.",
    photos: [
      { src: "assets/album/01.jpg", caption: "where it all began", date: "The first hello" },
      // … up to 10 photos
    ],
  },
};
```

### The album (up to 10 photos)

The book is built from `album.photos` in `js/config.js`. There are two easy ways to fill it:

1. **Replace the files** in `assets/album/` named `01.jpg` … `10.jpg`, keeping the same names. Nothing else needs to change. (A landscape **4:3** photo looks best, about **1200×900 px** and under ~500 KB each so the page stays quick.)
2. **Or add your own list** — drop your photos anywhere in `assets/` and edit `album.photos`. Add a line to add a photo, delete a line to remove one (the album shows 1–10). Each photo can be an object:

   ```js
   { src: "assets/our-trip.jpg", caption: "one more adventure", date: "Somewhere new", alt: "Us on the beach at sunset" }
   ```

   `caption` is the handwritten line under the photo, `date` is the tiny label above it, and `alt` describes the picture for screen readers. All three are optional, and a photo can also be just its path: `"assets/album/09.jpg"`. If `alt` is left out, the caption is used; otherwise a sensible default is generated.

The **cover wording** (`coverKicker`, `coverTitle`, `coverSubtitle`) and the **closing page** (`closingTitle`, `closingText`) are the other fields in `album` — rename them to anything you like.

**How the pages work.** The book opens on its cover, then shows photo 1 and onward, and ends on the closing page. On tablets and desktops (viewports at least 760 × 520 px) you see a two-page spread; on phones — portrait or landscape — it becomes a single page at a time. When the number of photos is odd, a little *“to be continued…”* page is slipped in automatically so the closing page always lands on the back of the last leaf. If a photo ever fails to load, it becomes the illustrated placeholder (`assets/us-placeholder.svg`) instead of a broken image.

**Turning pages:** use the round arrow buttons, click/tap the left or right half of the book, drag/swipe sideways, or focus the album and press **← / →** (plus **Home** / **End** to jump to the cover or the closing page). Every turn sets off a little firework in the sky. The counter and a screen-reader status line keep track of where you are.

> The ten files currently in `assets/album/` are stylized placeholder illustrations (colour variations of the site's artwork). They are only there so the album looks complete out of the box — swap in your own photos.

### Words (optional)

Un-comment (or add) these lines in `js/config.js` to rewrite the wish and the note under the album:

```js
heroMessage: "Your own New Year wish…",
photoNote: "the message right below the album…",
```

To change the **letter itself**, edit the paragraphs inside `<article class="letter">` in `index.html` — they are plain text between `<p>` tags. (The salutation, date, signature and footer are filled in automatically from `config.js`.)

**Year logic.** With `year: "auto"`, January uses the current year and any other month uses the next one. You can also hard-code it: `year: "2028"`.

---

## 2. Preview it

Double-click `index.html`. To test how your sounds line up with the bursts, use a local server or the online copy, because leading silence is only skipped there.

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
3. Drag in **the contents of this folder** (not the folder itself): `index.html`, the `css`, `js` and `assets` folders (including `assets/album/` and `assets/sounds/`), `.nojekyll`, and optionally this `README.md`. Commit the changes.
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

Edit `js/config.js` or swap the photos in `assets/album/`, save, then either upload the changed files again on GitHub (**Add file → Upload files**) or run:

```powershell
git add .
git commit -m "Update our photos and names"
git push
```

GitHub Pages republishes automatically in about a minute. If you still see the old version, hard-refresh (Ctrl + F5, or Cmd + Shift + R on a Mac).

### Sharing it

Send the link on New Year's Eve and add a little message of your own. On phones held upright it opens as a single, smooth vertical story, with the chapters in a pill bar at the bottom; turn the phone sideways and it rearranges itself into a compact landscape layout with the navigation along the top. On a computer or tablet it fills the screen with the full top navigation and the two-page album spread.

---

## 4. What's inside

| Path | What it does |
| --- | --- |
| `index.html` | All the page structure and the letter's text. |
| `css/styles.css` | The whole look: night sky, gold frame, the turnable album, paper letter, animations, responsive and reduced-motion styles. |
| `css/fonts.css` | The three typefaces, embedded in the stylesheet so they load everywhere (including double-clicked files). |
| `js/config.js` | **Your names, year, album photos and optional wording — edit this one.** |
| `js/main.js` | Applies the config, glowing letter-by-letter title, shooting stars and golden motes, pointer parallax, reveal animations, chapter navigation, volleys, reading progress and the frosted header that fades in once you scroll. |
| `js/album.js` | Builds the photo album from `config.js` and handles page turns (buttons, taps, swipes, keyboard), counter/status text and layout changes. |
| `js/fireworks.js` | Canvas fireworks: peonies, chrysanthemums, willows, rings, hearts, kamuro, palms, crossettes, pinwheels, strobes and double rings, plus rising shell volleys, tap-to-launch, page-turn blooms and cursor sparkles. |
| `js/sfx.js` | Opening button, your firework sounds, and starting from the top on refresh. |
| `js/letter.js`, `css/letter.css` | The envelope and its animation. |
| `js/bouquet.js`, `css/bouquet.css` | Chapter Four: the bouquet illustration styles, the bloom animation and the petal shower when you tap the bouquet. |
| `js/lanterns.js` | The background lanterns. |
| `js/finale.js`, `css/finale.css` | Chapter transitions, wish lantern, countdown and firework text. |
| `assets/sounds/` | Your `boom.mp3` and `launch.mp3`. |
| `js/music.js` | A soft music-box waltz generated live with the Web Audio API — no audio files. |
| `assets/album/01.jpg`–`10.jpg` | The ten album photos (currently stylized placeholder illustrations). **Replace with your own.** |
| `assets/us-placeholder.svg` | Illustrated fallback shown if an album photo is missing. |
| `assets/us.jpg` | Zero-photo fallback used only if `album.photos` is left completely empty. |
| `assets/fonts/` | The original WOFF2 files for Cormorant Garamond, Great Vibes and Montserrat (already embedded in `css/fonts.css`; kept here for reference). |
| `.nojekyll` | Tells GitHub Pages to serve the files as-is. |

### Mobile & desktop

The site is one responsive page — there is nothing to rebuild or maintain twice:

- **Desktop & laptop (e.g. 1280×720, 1440×900, 1920×1080):** chapters laid out for one screen, navigation in the top header, the album as a two-page spread, and the letter beside its introduction. When the page scrolls, a frosted bar fades in behind the header so passing text stays readable. Shorter windows (e.g. 1024×600 or 1366×640) automatically tighten the header, hero and album so the chapters still fit.
- **Tablet (e.g. 768×1024, 820×1180, 1024×768):** the same spread album and a single-column, centred letter; the chapter switcher floats at the bottom on tablets up to 860 px wide, while wider tablets keep the top navigation. Smaller or squarer windows in that range (e.g. 600×800, 768×700, 800×600) shrink the hero and the book just enough that every button stays clear of the floating switcher.
- **Phone, held upright (e.g. 430×932 down to 320×568):** the album turns one page at a time and the chapters sit in a frosted pill bar at the bottom. The bouquet chapter stacks its title, bouquet, note and button in one centred column and tightens on shorter screens so everything stays above the switcher, and every button, link and switcher tab has a comfortable touch target (44 px on the switcher and header controls).
- **Phone, held sideways (e.g. 932×430, 844×390, 667×375, 568×320):** the floating switcher is replaced by a slim top navigation, the wish is compact enough to fit one screen, and the album chapter becomes a two-column layout — the book on the left, the title, note and button on the right — so it fits without scrolling. The letter simply scrolls.
- The album switches between spread and single-page mode whenever the viewport crosses 760 px wide **and** 520 px tall (for example, rotating a phone or resizing a desktop window), and it keeps your place on the same photo.

### Little details worth knowing

- **Music:** nothing plays until the opening button is tapped. The music-box melody is armed by default and begins on the first tap, click or keypress (the **Music** button in the header shows its state). Tap that button any time to mute or unmute; the choice is remembered on the next visit. If the browser blocks audio, the site works perfectly without it.
- **Fireworks:** the sky bursts on its own — solo shells, quick volleys, and special shapes (hearts, kamuro, palms, crossettes, pinwheels, strobes, double rings) — and you can click or tap any empty patch of sky to set one off yourself. Turning an album page adds a small bloom, the “Turn the page” and “Read it again” buttons send up a little volley, and arriving at the letter gets a quiet send-off. On desktop, moving the pointer leaves a faint trail of gold dust. In the letter chapter the show quiets down so the letter stays easy to read.
- **Bouquet:** the flowers open one by one as the chapter appears (roses, blue blossoms, daisies, then the little filler flowers). Tap or click the bouquet — or focus it and press Enter/Space — to shake it and set a handful of petals drifting down. Reduced-motion devices show the finished bouquet with no floating or shaking.
- **Animations everywhere:** the *Happy* letters rise in one by one while *New Year* shimmers; shooting stars, rising golden motes and drifting bokeh fill the sky; the gold frame corners twinkle and the brand mark glows; buttons have a slow shine sweep; sections reveal with their own fade/slide/zoom/blur flavours and growing eyebrow lines; the album glows, photos lift on hover, wax seals pulse and hearts beat; the header progress bar ends in a little spark. All of it is CSS/Canvas — no libraries.
- **Reduced motion:** if your device asks for reduced motion, the fireworks are painted as a single still scene and all animation, smooth scrolling, parallax and reveals are switched off; the album still works and turns instantly.
- **Accessibility:** proper headings, a skip link, visible focus rings, real buttons and links, a focusable album with arrow-key controls, a live status line for page turns, meaningful `alt` text on photos, and enough color contrast for the body text.
- **Fonts:** Cormorant Garamond, Great Vibes and Montserrat are open-source fonts from Google Fonts, used under the SIL Open Font License; they are embedded in `css/fonts.css`, so the site never calls out to a CDN.

### A quick note on privacy

Anything in a public GitHub Pages site is visible to anyone who has the link (and can be indexed by search engines). Keep the letter sweet rather than sensitive, and don't put an address, phone number or anything private in the photos. If you want it truly private, share the link only with your person — or use unlisted hosting instead.

---

Made with all my heart. Happy New Year ✦
