# Dhruv Erinjery — Portfolio

Personal portfolio built with [Vite](https://vite.dev) and [Three.js](https://threejs.org).

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build     # outputs to dist/
npm run preview   # serve the production build locally
```

## Deploy

The site is fully static. On Vercel, import the repo and accept the Vite preset
(build command `npm run build`, output directory `dist`). Netlify, Cloudflare Pages
and GitHub Pages work the same way.

## Assets

- Drop your resume at `public/resume.pdf` — the "Resume" buttons link to `/resume.pdf`.
- The favicon is `public/favicon.svg`.

## Structure

- `index.html` — all page content
- `src/style.css` — styling
- `src/scene.js` — the morphing particle field behind the hero (WebGL, custom shaders)
- `src/skills.js` — the draggable 3D skill cloud (CSS3DRenderer)
- `src/main.js` — loader, custom cursor, scroll reveals, counters, tilt cards, nav
