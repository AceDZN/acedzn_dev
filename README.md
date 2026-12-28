# AceDZN.dev

Standalone Next.js app for the AceDZN portfolio and public project directory.
It was migrated from `acedzn-tools/apps/web`; shared monorepo packages used by
the app now live under `components/` and `lib/`.

## Getting started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). The root URL redirects to
the preferred locale. Localized routes live under `app/[lang]` and support
English (`en`) and Hebrew (`he`).

PostHog and optional public deployment URLs are configured through the
gitignored `.env.local` file.

The contact form posts to `app/api/contact`, which emails each message through
[Resend](https://resend.com) and stores nothing. It needs `RESEND_API_KEY`, and
the sender's domain must be verified in Resend. `CONTACT_FROM` (default
`contact@acedzn.dev`) and `CONTACT_TO` (default `web@acedzn.com`) are optional.
Without a key the form offers visitors an email draft instead.

## Interactive workbench

Open [About](http://localhost:3000/en) or [אודות](http://localhost:3000/he).
The Lab is the localized homepage. Follow
[the Workbook deep link](http://localhost:3000/en/projects/workbook) to skip the opening transition.

- In the desktop 3D scene, each browser picks a random outfit for Alex at local midnight or on your first visit that day. Open the shirt icon to customize his clothes. Your selection stays in that browser until you turn **Daily outfit** back on. With storage blocked, choices last only while the page stays open.
- Try the four desk switches to change the biography. The red button triggers a rollback.
- The About desk doubles as navigation. Try the CRT for Archive, the printer for Résumé, the clipboard for Notes and the handset for Contact. Switch the lamp or use the moon control to switch between daylight and night mode. The lab remembers this choice in local storage.
- [Projects](http://localhost:3000/en/projects) opens with the player empty. Search or filter the catalogue, choose a project, or drag one of the featured cartridges into the desktop player. **All projects** returns to the catalogue. **Eject** and **Escape** return to About.
- Open Workbook to try the Hebrew exercise or choose **All 8 apps** to explore the [Workbook network](http://localhost:3000/en/projects/workbook/network). Each app has a deep link and a route back to the network.
- [GoEddy](http://localhost:3000/en/projects/goeddy) covers my work as VP of R&D with the TinyTap team. Select Families, Universities or Studio for a [product image](public/lab/goeddy/credits.txt) and a link to the corresponding product.
- In [Tapecut](http://localhost:3000/en/projects/tapecut), select part of the waveform and arrange clips on the tracks. The demo uses synthesized audio. Browse ten Android screens in [FuzzBox](http://localhost:3000/en/projects/fuzzbox).
- In [Archive](http://localhost:3000/en/archive), jump between five periods from 2005 to 2016 and play any of the 22 projects. Switch to [Bikoreshet](http://localhost:3000/en/archive/bikoreshet) for 33 broadcasts grouped by topic. Try the arrow keys or **Surprise me**. Eject to pull back from the CRT.
- Browsing loads no player. Selecting a tape opens YouTube inside the CRT. Five broadcasts that block embeds have direct watch links. Update [the local tape list](app/%5Blang%5D/lab/reels.ts) when either channel changes.
- Choose an employer plaque to open a career entry, or open the [résumé](http://localhost:3000/en/resume) directly. **Earlier roles** reveals four more employers including [Modlin](http://localhost:3000/en/resume/modlin). The printer downloads a PDF. The plain CV remains available at `/en/cv` and `/he/cv`.
- Open [Notes](http://localhost:3000/en/notes) to see the coming soon page. The [writing briefs](data/blog/README.md) have direct preview links for local development. Open the radio from the desk or header to hear 20 full Ash Catchup tracks or BassDesign on Suno. Urbanation is on Spotify and YouTube. Pick a station, press play in the embedded player, then choose **Minimize** or visit another room to keep listening. Reopen the station from the header to pause or switch tracks. **Stop** or playing an Archive tape unloads the player.
- In [Contact](http://localhost:3000/en/contact), drag the desktop badge or try the red button with one or four repair agents. The form opens a draft in your email client.

To publish another project, add a localized JSON record under [data/projects](data/projects). The lab lists top-level records automatically. Regular projects open at `/{lang}/projects/<slug>` and need no 3D model. Set `parentId` to `workbook` for a Workbook tool or `subject-games` for a game. These appear inside Workbook and share its cartridge.

The four interactive projects link to their full stories under `/{lang}/projects/<slug>/details`.
The portfolio layout stays mounted across rooms, so the camera and the audio player keep their state.
Next.js prerenders both languages using the [route list](app/%5Blang%5D/lab/paths.ts).
Old Lab bookmarks redirect to the homepage, where recognized fragments open the corresponding paths.
Run `pnpm build` and then `node scripts/check-portfolio.mjs` to verify the static HTML, metadata and sitemap.

Every page has its own share image under [public/og](public/og). After adding a page or changing its title,
run `pnpm build`, then `node scripts/build-share-images.mjs` to redraw them, or add part of a path to redraw only
some of them, such as `node scripts/build-share-images.mjs notes/`. A new page shows its image from the next build on.
Page titles and descriptions come from [page-info.ts](app/%5Blang%5D/%28portfolio%29/page-info.ts), and `seoTitle` in a project's JSON.
[llms.txt](app/llms.txt/route.ts) describes the site to AI assistants and is generated from the same data.

See [brand credits](public/lab/marks/credits.txt) for the artwork sources.

The scene uses the repository’s [Alex rig](public/Alex-figurine/alex-original-rig.glb)
with a custom seated pose. [The lab](app/%5Blang%5D/lab) builds the room, electronics,
printed labels, clothing artwork and lighting in Three.js. Sound effects use Web Audio
and start muted. Keyboard controls and project details are HTML.

pnpm patches React Three Fiber 9.7.0 to use `THREE.Timer` while preserving
the frame clock API used by the scenes. When upgrading Fiber, remove the
patch once its renderer no longer constructs `THREE.Clock`. Check both
continuous animation and reduced motion after the upgrade.

Touch screens, narrow windows and browsers without hardware WebGL 2 use
[WebP stills](public/lab) rendered from the scene. The phone shots have their
own camera framing. Each pair of rooms shares a reversible [20-frame sequence](public/lab/motion)
for each lighting mode. Navigation loads just the requested sequence. Data
saver skips the download. Reduced motion skips camera travel and the idle loop.
When changing the set, compare both languages at phone and desktop widths,
test Back and Forward, and check the fallback with WebGL disabled.

## Alex Studio

Run `pnpm dev` and open [Alex Studio](http://localhost:3000/en/alex-lab)
or [the Hebrew route](http://localhost:3000/he/alex-lab). If Next.js picks
another port, use the address printed in the terminal and append
`/en/alex-lab`. The studio returns a 404 in production.

Start with **New rig** and choose **Idle** to see the shirt without crossed
arms. Use **Previous** to compare the earlier rig or **Original** to see
the static figurine.

| Control | How to use it |
| --- | --- |
| Camera | Choose **Full** or **Face**. Drag to rotate, right-drag to pan and scroll to zoom. Hold **Alt** (Mac **Option**) while scrolling to move up or down. **Reset camera** restores the selected framing. |
| Pose | Try **Folded**, **Idle**, **Wave**, **Walking** or **Sitting**. Pause to inspect a pose. If reduced motion is enabled, select **Play** to start. |
| Wardrobe | Choose **Bucket** to show the hat prints or **None** to remove the hat. Mix shirts, trousers and shoes, or use **Shuffle outfit**. **Reset outfit** restores the default clothes and hat. |
| Face controls | Choose **Rest**, **Smile**, **Curious** or **Scared**. Adjust **Intensity** or trigger **Blink**. Use **AA**, **EE**, **OH**, **OO**, **FV** and **MBP** to preview individual speech shapes. |

Studio selections last until you reload the page. To change the wardrobe options,
edit [alex-outfits.ts](components/alex-outfits.ts). The viewer applies
the prints at runtime to `public/Alex-figurine/alex-original-rig.glb`.
Photo-based designs use a small `*-swatch.webp` preview and load the matching
full texture from [prints](public/Alex-figurine/prints) when selected.
The homepage uses the seated Alex rig and its additional body skin in `public/lab/alex-body.glb`.

## Checks

```bash
pnpm check-types
pnpm lint
pnpm build
node scripts/check-portfolio.mjs
```

To repeat the browser checks, run `pnpm exec playwright install chromium webkit`
once. Start the production build with `pnpm start`, then run
`node scripts/check-lab-transitions.mjs` in another terminal. Pass a local
server URL as the first argument if using a different port. Run
`node scripts/check-wardrobe.mjs` to test daily outfits and custom selections. The desktop pass
requires hardware WebGL 2. The phone pass uses WebKit touch emulation.

Run `node scripts/profile-lab.mjs` against the same server for a six-room
tour with frame interval percentiles, transfer sizes and a Chromium CPU profile
summary. Run it separately from other tests. Frame intervals measure browser
callbacks. The phone animation advances one pose every 43 ms.
