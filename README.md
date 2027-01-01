# Understudy

**One ribbon broke my demo at 512 pixels. At 513, it worked.**

[Try the live Fly Sprite](https://understudy-cawzz.sprites.app/) · [Watch the captioned demo (1:10)](https://aniketgrimdall-cell.github.io/understudy/) · [Download the MP4](docs/Understudy-demo.mp4)

Understudy is a personal stage manager for anyone who's already sent out a demo link and is still making “one last change.” Give it the interaction the audience needs to complete. It rehearses the new build, investigates failures and decides whether to switch the link. A failed release stays backstage.

![An interactive snow globe on stage and three candidate releases backstage](docs/home.jpg)

## Try to break it

1. Open **Open demo** in a second tab. Light the cabin and make another wish. This is your audience's URL. Each new browser profile gets its own show.
2. Backstage, rehearse **02 · Gift ribbon**. Both pages load. On desktop the cabin lights up. On the phone the ribbon covers the button. The agent runs ten more trials, locates two adjacent widths with different outcomes, tries a CSS change on a copy, then rechecks the saved release. Refresh the audience tab. It still works.
3. Open **Inspect the failure and tested repair**. Enlarge either screenshot. Preview or download the [tested repair](docs/repaired.jpg). The agent never publishes its own edits.
4. Try **04 · Northern lights**. Refresh that same URL and light the cabin to reveal the aurora. Now test **03 · Dimmer switch**. A click lands, but the expected message never arrives. Release 04 stays live. Save the working HTML for offline use.

![Actual Chromium captures, width search and proposed layout patch](docs/trace.jpg)

## What runs where

- **Fly Sprite** runs Node, Playwright Chromium, the decision loop and the HTTP service. The persistent filesystem holds verified HTML by SHA-256, a baseline, the latest evidence and eight decision summaries per show. A same-directory rename publishes a complete decision. The audience reads cached files without contacting the build service. The link is stable across releases and Sprite sleep.
- **Sprites Custom API connector** named `understudy-wing` is the only remote build path. [The agent](agent.js) runs `sprite-env connectors find`, requires a connected match and calls its gateway URL at `/api/build?id=02`. The gateway adds the credential. The deployed policy requires the name prefix `understudy`, label `show:understudy` and endpoint `/api/build`. [Fly connector documentation](https://docs.fly.io/sprites/sprites-2/connectors/).
- **Wing**, a small [Vercel function](desk/api/build.js), serves the curated artifacts to the gateway. Anonymous calls return 401. The service key lives in Vercel and the Fly connector. Only the published manifest goes to the Sprite along with the program. The repository includes the sample source and generated bundles for reproducibility. There is no local fallback when the deployed connector fails.
- **Decision loop** checks the accessible button name, center hit target, click or tap, visible result and reset. It uses two fresh offline Chromium contexts at 1280×800 and 390×844. If only the narrow screen fails, it bisects that interval. If an owner-listed decoration intercepted the tap, it tries moving it into normal flow, then hiding it if necessary. A proposal must pass both original widths and both sides of the discovered boundary. The original must pass both journeys to go live. The policy is deterministic and uses no language model.

### Results from the hosted run

| Build | Desktop | Phone | Decision |
| --- | --- | --- | --- |
| First snow | Pass | Pass | Seed the show |
| Gift ribbon | Pass | Covered | Keep 01, offer a separate repair |
| Northern lights | Pass | Pass | [Promote 04](docs/aurora.jpg) |
| Dimmer switch | Missing result | Missing result | Keep 04 |

These are deliberately constructed failures. The checks cover the supplied journey on Chromium, with a phone emulation profile. They don't certify every device or detect every visual defect. The search assumes one transition and can miss additional intervals. A passing repair still needs human visual review.

## Use your own demo

Use Node 24 or newer. On Linux install Chromium and its system dependencies with the command below. On Windows the agent uses installed Google Chrome. The hosted show accepts only pinned examples. Run personal files on your own machine or private Sprite, with trusted, self-contained HTML only.

```sh
npm ci
npx playwright install --with-deps chromium --only-shell
npm test
npm start
```

Open http://localhost:8080 (or set PORT). Local mode reads the included samples. For your own show, change [journey.json](journey.json) or create a separate plan like this one.

```json
{
  "steps": [{"button": "Open gift", "expect": "Surprise!"}],
  "decorations": ["confetti"]
}
```

```sh
node tools/rehearse.js candidate.html my-plan.json live.html
```

Use a dedicated output path. Publish that file at the stable URL. On pass it is replaced atomically. On failure it stays untouched and the command exits nonzero. Check `live.html.report.json` for screenshots and the decision, and `live.html.proposal.html` if this run found a repair. Use the proposal only if its digest matches the current report. Wire this command into a personal build script for unattended checks. Never run third-party HTML through this tool.

## Reproduce on Sprites 2

1. Run `node tools/build.js` to regenerate the artwork, bundles and manifest. Deploy the `desk` folder as a standalone Vercel project with a fresh random production secret named `WING_KEY`. Set it as a sensitive environment variable before deploying. Keep that value out of the repository.
2. Create a Sprite with `fly sprites create understudy --skip-console --idle-timeout 1m`. Add the label with `fly sprites labels add show:understudy understudy`. In the Fly dashboard create the Custom API connector described above. Use the HTTPS origin of your deployment, Bearer authentication and the same key. Apply the policy and confirm the Sprite is connected.
3. Copy the runtime and install the dependencies. Replace the origin below with your Sprite URL. Use your organization with `-o` if needed.

```sh
fly sprites file push -s understudy package.json package-lock.json agent.js server.js manifest.json journey.json /home/sprite/
fly sprites file push -s understudy -r -p public/ /home/sprite/public/
fly sprites exec -s understudy -- bash -lc 'npm ci && npx playwright install --with-deps chromium --only-shell'
fly sprites services register understudy http --cwd /home/sprite --port 8080 --env WING=understudy-wing --env ORIGIN=https://YOUR-SPRITE.sprites.app -- node server.js
```

Keep your own Sprite private unless you intend to share it. For this public event edition, the URL uses public auth and a monthly Sprite spend limit of $0.99. The service can stop when credit expires or runs out. The recording and evidence are hosted independently. The demo stores a random control ID in browser local storage. Share only the audience link. Anyone holding that link can view and download the current sample. No personal uploads, external destinations or arbitrary selectors are accepted by the public server.

## Verify

- `npm test` covers promotion, altered files, all 890 possible monotone integer cutoffs and real browser runs of all four samples plus the proposed fix.
- `node tools/check.js http://localhost:8080` exercises the full flow in a fresh browser, downloads and runs the repair, checks persistence, confirms a second visitor stays isolated and opens the QR code. Set the URL to your live instance to repeat there.
- `node tools/film.js https://YOUR-SPRITE.sprites.app` records the browser portion on a Windows development machine with Chrome. Create a scratch directory first.

Made for Fly.io Hack-mas by Aniket Varshnev with OpenAI Codex assistance. Original procedural SVG snow globe. Synthetic narration from OpenAI Sound, edited for timing and clarity. [Captions](docs/demo.en.srt). DM Sans, DM Mono and Instrument Serif are distributed under the SIL Open Font License with notices in public/.
