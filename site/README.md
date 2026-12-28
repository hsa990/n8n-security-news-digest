# Cyber Threat to Risk Register

The source of the [live demo](https://threat-register.vercel.app/): a static showcase for [the n8n workflow in this repo](../README.md). It opens with a 24-second silent film of one decision, hands over to an interactive comparison of the same two cases, and includes a simulator that replays a fictional five-story batch. If the film cannot load, or the visitor prefers reduced motion, four stills take its place.

## Run locally

```sh
npm ci
npm run dev
```

Build with `npm run build` and serve `dist/` on any static host. Use `npm run preview` to check the production build locally.

## Film

The footage was generated with Higgsfield and edited locally with ffmpeg. The web files are in `public/film/`. The source clips are not in this repo. Every readable label is HTML timed in `src/stage.js`, so change `CUES` there if the edit changes.

## Workflow fidelity

The simulator uses prewritten analyst outputs, then applies the watchlist, status, and email ordering from [the v2 export](https://github.com/hsa990/n8n-security-news-digest/blob/d80b2a35be5e34f421ff6270baff8fd5cf76615a/workflow/grc-cyber-risk-brief-v2.json). It runs locally in the visitor’s browser. The register row and email brief are previews, and the live workflow screenshots appear in the implementation section.
