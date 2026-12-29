# luigelo.ldvloper.com

[![The portfolio home page: name, headline, contact buttons, a short bio and the start of the Selected work section](.github/screenshot.png)](https://luigelo.ldvloper.com)

My portfolio, live at **[luigelo.ldvloper.com](https://luigelo.ldvloper.com)**. It opens on a live WebGL scene that rearranges into each skill as you scroll, and leads with four engineering case studies: a production migration of 40M+ records out of a monolith, an AI agent that always asks before acting, a test of which AI models drop a right answer under pressure, and two native iOS apps built one way. Products (`/ventures`), retrieval and LLM evaluation (`/research`), short posts (`/writing`) and everything about me (`/about`) have their own pages.

Built with Next.js 16 (App Router), React 19 and TypeScript, styled with Tailwind CSS and Radix UI primitives, with MDX for the case studies and Motion for the animations. The contribution graph comes from the GitHub GraphQL API, fetched on the server and revalidated hourly. Hosted on Vercel, with Vercel Analytics and Speed Insights.

## Run it locally

Needs Node 24 (see `.nvmrc`).

```bash
npm ci
cp .env.example .env   # optional: a GitHub token for the contribution graph
npm run dev            # http://localhost:3000
```

`npm run lint` checks the code.

The first game in the "What is behind this website" post needs its API, a small Rust program. With [Rust](https://rustup.rs) installed, run `npm run dev:api` in a second terminal; `cargo test` checks its rules. Without it, only that game is missing.

The second game there, a simulated server, is Rust compiled to WebAssembly and needs nothing to run: the compiled file is committed. After changing `rust/shop`, run `cargo test` in that folder and then `npm run build:shop` (once: `rustup target add wasm32-unknown-unknown`).

## How it's put together

Case studies are MDX files in `src/content/case-studies`, registered in a typed index that holds their metadata (company, period, stack, key facts) and a `draft` flag, so a study can be previewed in development and stays a 404 in production until it is ready. I chose MDX because the write-ups embed React diagrams next to the prose, which plain Markdown or a CMS would not allow. Posts work the same way, in `src/content/posts`. Everything else on the page (profile, experience, projects, testimonials) is JSON in `src/data`, so copy edits never touch a component. The CV is a page, `/cv`, laid out to print cleanly on A4.

The look follows [Syncflow Steady](https://steady.syncflow.me): one dark world, thin Rubik headlines, JetBrains Mono labels, and amber only for a step that waits for a person. The scene is raw WebGL in `src/components/SkillField`, with no 3D library: each point has a place in every shape, and elements with `data-stage` decide which shape shows. It rests under `prefers-reduced-motion` or when someone presses Stop animations.

The only server code is `api/firewall.rs`, which Vercel builds into a function at `/api/firewall`. It deals and scores rounds of the game and stores nothing: a round is rebuilt from its seed. The game itself is in `rust/firewall`. The simulated server in `rust/shop` is a separate crate that runs only in the visitor's browser, loaded when they start that game.

Both Rust programs are built in ports and adapters, with dependencies pointing inwards:

- `domain` has the rules, and knows nothing about HTTP, JSON or the browser.
- `ports` are traits: `inbound` is what the outside can ask for, and `outbound` is what the game needs, like a random number.
- `application` plays the game through those traits.
- `adapters` connect them to the real world: HTTP and the system's random numbers for the first game, the text shell and WebAssembly for the second.

`api/firewall.rs` and `rust/shop/src/lib.rs` choose the adapters and put the pieces together.

## Shared case studies

Some case studies are not listed anywhere and are only reachable through a private link, `/case/<id>`, made once per recipient. They live in `src/content/shared-studies` and never name the client; figures that could be confidential are wrapped in `<Illustrative>` and marked with a †.

```bash
npm run case:new -- --for "Who it went to"   # prints the URL; --study defaults to native-ios
npm run case:list                             # every link, its expiry and recipient
npm run case:purge -- --dry-run               # then without --dry-run, and commit
```

`case:new` adds the id and its creation time to `links.json` and copies the study's screenshots to `public/case-assets/<id>/`. Who received a link goes only to the gitignored `private/case-links.json`. A link works for 30 days (`ttlDays`): the page renders on every request and answers 404 once it has expired, and `src/proxy.ts` does the same for its screenshots. `case:purge` then deletes expired links and their asset folders. Purged files stay in git history.

## License

The source code is released under the [MIT License](LICENSE). The content is not: the texts, case studies, images, CV and personal data are © Luigelo Davila and may not be copied or reused without permission.
