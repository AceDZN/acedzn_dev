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
