# Love Words Flower

A browser-based, 3D typographic flower. Its petals and leaves are formed from repeated phrases of love in multiple writing systems, with a curved word-stem, a dark reflective stage, floating particles, bloom lighting and an animated reveal.

## Run locally

Requirements: Node.js 18 or newer.

```bash
npm install
npm run dev
```

Create a production build with `npm run build`.

## Deploy to GitHub Pages

A GitHub Actions workflow is included at `.github/workflows/deploy.yml`. Push to `main` to build and deploy the `dist` directory. In the repository, open **Settings → Pages** and select **GitHub Actions** as the build and deployment source if it is not already selected.

After the first successful deployment, the site will be available at:

https://ellucho2000.github.io/love-words-flower/

## Interaction

- Drag to orbit around the flower.
- Scroll or pinch to zoom.
- Use **Replay bloom** to restart the animation.

## Attribution and scope

This repository is an independent browser adaptation inspired by the source document **“Love Words Flower” by Arpita Tech AI**. The source concept describes a flower composed entirely of phrases meaning “I love you”, using React Three Fiber, GLSL shaders, an atlas of multilingual text and a timed growth sequence.

This first web implementation recreates the visual direction and interaction with a lighter procedural scene. It uses a curated phrase set and repeated text textures; it does not yet reproduce the original 22,186-instance GPU layout or the complete 117-language dataset. Original concept credit remains with Arpita Tech AI.
