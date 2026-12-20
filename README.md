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

## Interactive workbench

Open [About](http://localhost:3000/en/lab) or [אודות](http://localhost:3000/he/lab).
The pilot has its own route and leaves the homepage in place. Follow
[the Workbook deep link](http://localhost:3000/en/lab#workbook) to skip the opening transition.

- Choose a desk switch to change the biography. Try the guarded red button with sound enabled.
- Choose **Explore the lab**, **Projects** or a cartridge to open Workbook. Answer the Hebrew question on the laptop, then try **Next**. **Eject** or **Escape** returns to About.
- Use **Plain resume** to read the full CV. **Download CV** links directly to the PDF.

The scene uses the repository’s [Alex rig](public/Alex-figurine/alex-original-rig.glb)
with a custom seated pose. [The lab](app/%5Blang%5D/lab) builds the room, electronics,
printed labels, clothing artwork and lighting in Three.js. Sound effects use Web Audio
and start muted. Keyboard controls and project details are HTML.

Touch screens, narrow windows and browsers without hardware WebGL 2 use
[WebP stills](public/lab) rendered from the scene. The phone shots have their
own camera framing. Reduced motion skips the camera travel and idle loop.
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

Selections last until you reload the page. To change the wardrobe options,
edit [alex-wardrobe.ts](components/alex-wardrobe.ts). The viewer applies
the prints at runtime to `public/Alex-figurine/alex-original-rig.glb`.
Photo-based designs use a small `*-swatch.webp` preview and load the matching
full texture from [prints](public/Alex-figurine/prints) when selected.
The homepage uses the original crossed-arm figurine in `public/alex-figurine.glb`.

## Checks

```bash
pnpm check-types
pnpm lint
pnpm build
```
