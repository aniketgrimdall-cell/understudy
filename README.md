# Understudy

**Three green checks. One broken demo.**

[Try it on Fly Sprites](https://understudy-cawzz.sprites.app/) · [Watch the 50-second run](https://aniketgrimdall-cell.github.io/understudy/) · [Narrated introduction](docs/Understudy-demo.mp4) · [Use your own HTML](#use-your-own-demo)

I built Understudy for the gap between sending someone a demo link and making one last change. Give it a sequence of buttons and expected results. It rehearses the interaction in Chromium, learns which screen widths caused trouble and decides whether to replace the file behind the link.

In this run, a ribbon blocked a tap **only at 501 pixels**. All three standard checks passed. Understudy tried 501 again because an earlier build had failed there. The audience kept the working repair.

![Three passing Chromium checks and one failed tap at a remembered width](docs/memory.jpg)

## Try to fool it

1. Choose **Open demo** in a second tab. This is your audience's link. Light the cabin and make another wish. Each browser profile gets its own show.
2. Backstage, choose **Gift ribbon → Change the ribbon cutoff → Surprise me**. Rehearse 02. Open the report to see the [actual width search](docs/custom.jpg). You can pick any integer from 390 to 1024. The recording uses 627.
3. **Review & use repair** opens a [side-by-side comparison](docs/compare.jpg). Choose **Use this repair**. The agent rebuilds the exact copy from a fresh fetch, checks its digest and tests it again. Refresh the audience tab. The address stays the same and release 02R now serves the repaired globe.
4. Rehearse **05 · One pixel**. This deliberately puts the ribbon over the button at just one remembered width outside the standard set. Open the report and enlarge the failed tap. Refresh your audience tab again. It still works.

Try [Northern lights](docs/aurora.jpg) for a passing release or **Dimmer switch** for a button that takes a click but produces no result. **Restore 01** brings back the original. **Save evidence** downloads the latest report with browser captures.

The faults are staged. The taps, searches, repair tests and audience decisions run live. You can also reproduce the behavior on a separate parcel counter, with no snow globe or web service involved.

## Use your own demo

Use Node 24 or newer and a trusted, self-contained HTML file on your own computer or private Sprite. Run `npm ci`. On Linux, run `npx playwright install --with-deps chromium --only-shell` as well. Windows uses installed Google Chrome.

```sh
npm run guard -- examples/parcel.html examples/parcel.json live.html
```

Leave the guard running and edit [the parcel counter](examples/parcel.html). It watches both the candidate and [the plan](examples/parcel.json). A step names a button and the **new** text that should appear after pressing it.

```json
{
  "steps": [
    {"button": "Add pencil", "expect": "One pencil packed"},
    {"button": "Add pencil", "expect": "2 pencils packed"}
  ],
  "decorations": ["seal"]
}
```

Serve only `live.html` at your shared address. Reserve three distinct paths for the input, plan and output. The guard writes a complete replacement on a pass, discards superseded results and leaves the previous file alone on failure. It keeps screenshots and remembered widths in `live.html.report.json`. A tested CSS proposal, when available, is written to `live.html.proposal.html`. Review it and check its digest against the current report before using it. Keep these sidecars private.

To run once, use `node tools/rehearse.js candidate.html plan.json live.html`. A held release exits nonzero. To see the curated web app locally, run `npm start` and open http://localhost:8080 with WING unset.

### A four-save experiment

Run `node tools/trial.js` to exercise the watcher on real files. It checks the digest of the audience file after every save. [Recorded results](docs/trial.json) include the candidate and live digests.

| Saved change | Desktop / phone / tablet | Extra touch checks | Audience file |
| --- | --- | --- | --- |
| Working parcel counter | Pass / pass / pass | None yet | First save |
| Seal overlaps through 627 px | Pass / fail / pass | Finds 627 and 628 | First save |
| Seal overlaps only at 627 px | Pass / pass / pass | 627 fails, 628 passes | First save |
| Working update | Pass / pass / pass | Both pass | Fourth save |

## What runs where

- **Fly Sprite** runs [the HTTP service](server.js), [the agent](agent.js) and Playwright. It persists verified builds, the latest report, up to eight remembered widths and eight recent decisions per show. The audience can read a saved build while the release desk is unavailable.
- **[Sprites Custom API connector](https://docs.fly.io/sprites/sprites-2/connectors/)** supplies every remote build. The agent runs `sprite-env connectors find`, checks for a connected match named `understudy-wing` and fetches a build such as `/api/build?id=02` through the gateway. The deployed policy uses the Sprite name prefix `understudy`, label `show:understudy` and endpoint `/api/build`.
- **[Wing](desk/api/build.js)** serves the curated bundles from Vercel. During deployment a direct anonymous request returned 401 and the connector request returned 200. The credential lives in Vercel and the connector. The Sprite receives the response and checks its SHA-256 against [the manifest](manifest.json). A failed connector call stops the rehearsal.
- **[Release decisions](releases.js)** bind approval to the tested copy. Only the cutoff integer is visitor-controlled. The agent can move or hide an owner-listed decoration on a copy. It never publishes a proposed CSS change without approval.

### What the checks establish

The policy is deterministic. It checks a unique accessible button, center hit target, enabled state, click or tap and a newly visible result for each step. Each run starts with three fresh offline Chromium contexts at 1280×800 with a mouse and 390×844 and 768×844 with touch. The search keeps touch mode and height fixed. It can bracket both sides of a tablet-only failure. When the three screens pass, the agent revisits remembered trouble spots before promotion.

The search assumes one transition per bracket. A new fault between sampled widths can escape detection. Chromium emulation covers the specified journey only. Physical devices, other engines, networked apps and visual quality require separate checks. Use trusted files only.

## Reproduce on Sprites 2

1. Run `node tools/build.js` to regenerate the artwork, bundles and manifest. Deploy the `desk` folder as a standalone Vercel project with a fresh random production secret named `WING_KEY`. Set it as a sensitive environment variable before deploying. Keep that value out of the repository.
2. Create a Sprite with `fly sprites create understudy --skip-console --idle-timeout 1m`. Add the label with `fly sprites labels add show:understudy understudy`. In the Fly dashboard create the Custom API connector described above. Use the HTTPS origin of your deployment, Bearer authentication and the same key. Apply the policy and confirm the Sprite is connected.
3. Copy the runtime and install the dependencies. Replace the origin below with your Sprite URL. Use your organization with `-o` if needed.

```sh
fly sprites file push -s understudy package.json package-lock.json agent.js server.js releases.js manifest.json journey.json /home/sprite/
fly sprites file push -s understudy -r -p public/ /home/sprite/public/
fly sprites exec -s understudy -- bash -lc 'npm ci && npx playwright install --with-deps chromium --only-shell'
fly sprites services register understudy http --cwd /home/sprite --port 8080 --env WING=understudy-wing --env ORIGIN=https://YOUR-SPRITE.sprites.app -- node server.js
```

Keep your own Sprite private unless you intend to share it. For this public event edition, the URL uses public auth and a monthly Sprite spend limit of $0.99. The service can stop when credit expires or runs out. The recording and evidence are hosted independently. The demo stores a random control ID in browser local storage. Share only the audience link. Anyone holding that link can view and download the current sample. No personal uploads, external destinations or arbitrary selectors are accepted by the public server.

## Verify

- `npm test` runs 13 tests including real browser journeys, approval checks, watcher behavior and a synthetic sweep of 890 monotone cutoffs.
- `node tools/check.js http://localhost:8080` exercises the public workflow against a running instance. It checks visitor isolation, a randomized cutoff, the repair digest, persistence, replay, recovery and the audience URL. Pass your Sprite URL to run remotely.
- `node tools/encore.js https://YOUR-SPRITE.sprites.app` records a fresh browser session. With Python and `imageio-ffmpeg` installed, `python tools/caption.py` renders the open captions and video. [Transcript](docs/encore.en.srt).

Made by Aniket Varshnev for [Fly.io Hack-mas](https://fly.io/hackmas/) with OpenAI Codex assistance. The snow globe is procedural SVG. The original [narrated tour](docs/Understudy-demo.mp4) uses OpenAI Sound with editing for timing and clarity. [Tour captions](docs/demo.en.srt). DM Sans, DM Mono and Instrument Serif are distributed under the SIL Open Font License with notices in public/ and docs/.
