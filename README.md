# Theo — Personal Website

Portfolio of Theodhore Riyanto, a full-stack web developer in Yogyakarta, Indonesia.

## Run locally

```bash
bun install --frozen-lockfile
bun run dev --hostname 127.0.0.1 --port 3000
```

Open [the local preview](http://127.0.0.1:3000/). For a production build, run `bun run build` and then `bun run start`.

The home page is rendered by the Next.js App Router. Three.js draws the glass lettering and fluid background after load. The site uses a canvas and CSS fallback when WebGL is unavailable. The portal animation follows the browser's native scroll position.

Edit profile and project copy in `components/portfolio/content.ts` and the home page in `app/(portfolio)/page.tsx`. The new homepage reads local data. The previous Next.js homepage remains available at `/archive`, with optional Sanity configuration as documented in `.env.example`. The earlier Vite source is kept in `raka-studio/` for reference.

The project illustrations in `public/theo/projects` use original layouts and, where available, images from the public project repositories. The profile image comes from Theo’s GitHub account. Font licenses are in `public/theo`.

[GitHub](https://github.com/theodhorex) · [X](https://x.com/0xnoxxs) · [Email](mailto:theodhore.dev@gmail.com)
