# For my sister

A birthday letter for Rosemary. The original greeting now opens like a piece of stationery, with a rosemary sprig and a burgundy wax seal. The two original wishes are in the first two prints. The letter, a third wish and the music-box melody were written for this edition.

[![Rosemary’s birthday cover on a laptop](docs/cover.jpg)](docs/cover.jpg)

[See the phone layout](docs/phone.jpg) · [Edit the dedication](content.js)

## Open the gift

Open `index.html` in a current browser. No installation or account is required for the local gift. For a local server, run `python -m http.server 8000` in the repository and visit [localhost](http://localhost:8000/). On Windows you can use `py -m http.server 8000`.

- Tap the wax seal, use **Open your letter** or choose **A letter** in the menu. Escape or the close button returns to the page.
- **Wishes** opens a collection of still lifes. Select a print to enlarge it, then swipe, press the arrow keys or use the previous and next buttons.
- **Play music** starts a quiet, locally synthesized 32-second loop. Scrub with the slider. Pause with the same button. Hiding the tab or opening an external player stops the tune.
- **Birthday** counts down to April 7 at local midnight and celebrates for the entire day. Make a wish to blow out the three candles. Relight them to repeat the effect.
- **Birthday song** and **Birthday video** open the original Mdundo and YouTube selections on demand. Each has a direct link. The page does not preload a player or request audio on arrival.

Motion follows the device’s reduced-motion preference. The letter and the gallery use native dialogs with keyboard focus management. The cover and first two greetings remain readable with JavaScript disabled.

## Personalize

Use [content.js](content.js) for the name, birthday month and day, headings, messages, image paths, alternative text and media URLs. Use `{name}` in the letter for the first name. A February 29 date is observed on February 28 in years without a leap day. There is no stored birth year. Set `showMilliseconds` to `true` to show the original subsecond timer. The default updates once per second. Reduced motion always uses that quieter setting.

The source repository contained no family photographs, local recordings or videos. The new cover and the three prints are purpose-made, AI-generated still lifes. They do not depict Rosemary or any family event. The album and its menu entry stay hidden until you add real pictures.

1. Save approved photos in `assets/images/`. Export copies for the web, strip private location metadata and keep originals outside this public repository. Use simple filenames with letters, digits, hyphens or underscores.
2. In `content.js`, add one object per photograph to `photos`. This example shows the fields only. Replace the paths and words with your own.

```js
photos: [
  {
    src: 'assets/images/portrait.jpg',
    thumb: 'assets/images/portrait-small.jpg',
    mobile: 'assets/images/portrait-mobile.jpg',
    position: '50% 35%',
    alt: 'Describe the photograph for someone who cannot see it.',
    title: 'Add a short title',
    caption: 'Add your own memory here.'
  }
]
```

The first photo becomes the cover portrait. The stationery cover returns when the portrait cannot load. `thumb`, `mobile`, `mobileAvif`, `small` and `position` are optional. Use `mobileAvif` for a compact AVIF version with `mobile` as its fallback. The full-screen viewer fits the complete source image. A failed thumbnail falls back to the full image. Set `photos` back to `[]` to restore the stationery cover. The social preview uses the stationery artwork to keep family photos out of link previews. The `R` seal is part of the artwork. If you change initials, replace `assets/monogram.svg` and the cover artwork too.

**Privacy**

Everything committed here is public, including text inside closed dialogs, original images and past revisions. Only use material you have permission to share. External providers receive requests when you open their players.

## Release a static copy

Use Node.js 22 or later. The build needs no npm packages.

```sh
node tools/build.mjs
```

A successful pull request check also provides a `for-my-sister` download for 14 days in the Actions run. Unzip it before opening `index.html`.

The build validates the date, local references and media configuration. It recreates `dist/` with only the site, referenced assets and font licenses. It also updates the static fallback, document title and structured metadata from the configuration. Publish the **contents of `dist/`** to an HTTPS static host. Keep the directory structure intact, including under a project subpath.

For full social previews set `SITE_URL` to your actual HTTPS directory, including a trailing slash, before building. These example domains are placeholders.

```sh
SITE_URL=https://example.org/My-Sister/ node tools/build.mjs
```

```powershell
$env:SITE_URL = "https://example.org/My-Sister/"
node tools/build.mjs
```

Without it the social image is relative and the build omits a canonical URL. No domain, publishing step or analytics service is configured here. For GitHub Pages, point your publishing workflow at `dist/` or serve the root directly if the static fallback needs no customization. A public host may show a cached preview until the sharing service refreshes its copy.

## Development

| Path | Responsibility |
| --- | --- |
| `index.html`, `styles.css` | Semantic page, inline icons, dialogs, paper and ink palette, layout and motion |
| `content.js` | Editable copy and media |
| `script.js` | Personalization, navigation, player lifecycle, clock and candles |
| `scripts/calendar.js` | Local calendar and birthday transitions |
| `scripts/music.js`, `scripts/gallery.js` | Audio and full-screen gallery controls |
| `assets/` | Local artwork, monogram, Cormorant Garamond and DM Sans with OFL licenses |
| `tools/build.mjs` | Static production output |
| `tests/`, `.github/workflows/quality.yml` | Calendar, browser, accessibility and Lighthouse checks |

### Checks

```sh
node --test tests/calendar.test.mjs tests/build.test.mjs
node tools/build.mjs
npm install --no-save --no-package-lock playwright@1.56.1 axe-core@4.11.0 lighthouse@13.0.1
npx playwright install chromium webkit
```

Start `python -m http.server 4173 --bind 127.0.0.1` from the repository root and use a second terminal.

```sh
node tests/browser.mjs chromium
node tests/browser.mjs webkit
npx lighthouse http://127.0.0.1:4173/dist/ --output=html --output-path=reports/lighthouse.html
```

The build tests check personalization, invalid dates, missing files, social previews and subpaths. The browser tests exercise the production directory, direct file launch, eight viewport sizes, the letter, keyboard navigation, a simulated swipe, photo errors, reduced motion, audio progress, date changes and candle cleanup. Chromium also runs axe. The deterministic player tests use intercepted iframe responses. They check URLs, controls and teardown independently of third-party streaming availability. For a separate live probe, run `node tests/providers.mjs` with the server running. This contacts both providers. Check streaming and device audio manually before sharing. CI attaches screenshots and a Lighthouse report to each run for seven days.

### Troubleshooting

- **No sound**. Press Play music after opening the page. Check your device volume and tab settings. The music box needs Web Audio. The external players need internet access and may depend on browser settings and provider availability.
- **A player is blank**. Try the direct link in its dialog. Use an HTTP or HTTPS origin when testing embeds. A file opened directly may lack a usable referrer.
- **A photo is missing**. Match the filename case exactly, rebuild and check that the referenced image is in `dist/assets/`. Use the album viewer to inspect an uncropped portrait.
- **The date looks different**. The clock follows the visitor’s local timezone and device calendar. April 8 starts the next countdown.

The original project welcomes modifications and sharing for personal celebrations. The font licenses are included in `assets/fonts/`. Third-party recordings remain with their respective providers.
