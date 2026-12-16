# Faske Foods website

Website for Faske Foods, Brooklyn private chef Brandon Faske. Brandon edits text, photos, services, FAQs and testimonials in a browser editor at `/admin`. Every save commits to this GitHub repo; his **Publish Changes** button (or a nightly run) checks the site and has Netlify rebuild it, so a batch of edits costs one build.

| Piece | What it does |
| --- | --- |
| [Astro](https://astro.build) | Builds fast, static pages. Optimizes every photo to responsive WebP. |
| [Sveltia CMS](https://sveltiacms.app) at `/admin` | Brandon's editor. Content lives in `src/content/` as YAML/Markdown. Config: `public/admin/config.yml`. |
| Netlify | Hosting, deploys on every push to `main`, deploy previews for pull requests, security headers, form inbox. |
| Netlify Forms | Inquiry form. Spam: honeypot + Netlify's Akismet filter. |
| `netlify/functions/submission-created.mjs` | Inquiry emails through Resend: Brandon's designed "new inquiry" email and a warm auto-reply to the client (templates in `netlify/lib/inquiry.mjs`). Optional copy of each lead to a CRM or spreadsheet webhook. |
| GitHub Actions | Type check, build, accessibility (axe, WCAG 2.2 AA) and CSP test on every push and PR. |

Brandon's how-to guide is [EDITING.md](EDITING.md).

## Local development

Needs Node 24 (the version in `.nvmrc`, which CI and Netlify also use; older npm versions reject the lock file).

```bash
npm install
npm run dev        # http://localhost:4321 with live reload
npm test           # build + accessibility/CSP test in Chrome
npm run preview    # serve the build with the production security headers
npm run emails     # render the inquiry emails with sample leads into ./email-preview
```

The local preview imitates Netlify Forms: it prints each submission to the terminal and shows the emails it would send at http://localhost:4321/_email/brandon and `/_email/reply`.

To edit content locally with the real editor, run `npm run dev`, open http://localhost:4321/admin/ in Chrome or Edge, and pick **Work with Local Repository**. It writes straight to your files.

## Launch checklist

1. **Create the GitHub repo** and push this folder (`main` branch).
2. **Set the repo name in the editor config**: in `public/admin/config.yml` change `backend.repo` to `your-username/faske-foods-site`.
3. **Connect Netlify**: Netlify > Add new project > Import from Git > GitHub > this repo. Build settings come from `netlify.toml`.
   - **Plan**: Free works to start, but it covers about 20 production deploys a month (each costs 15 of its 300 credits), and every editor Save and every push to `main` is a deploy. If the credits run out, Netlify pauses the site, and the form with it, until the next month. If Brandon edits often, the Personal plan ($9/month, 1,000 credits) removes the worry. Pull request previews are free, and form submissions don't use credits.
4. **Forms**: in the project's left sidebar, open **Forms** and click **Enable form detection**, then redeploy (**Deploys > Trigger deploy**). Brandon's inquiry emails come from step 8. Until that's set up, add a plain stopgap under **Form notifications**: an email notification for the `inquiry` form to Brandon's inbox (remove it once step 8 works, or he'll get two emails per inquiry).
5. **Editor sign-in** (lets Brandon log in with GitHub):
   - On GitHub: Settings > Developer settings > OAuth Apps > New OAuth App. Homepage URL: the site URL. Authorization callback URL: `https://api.netlify.com/auth/done`.
   - On Netlify: Project configuration > Access & security > OAuth > Install provider > GitHub, paste the client ID and secret.
   - **Publish button**: editor saves are tagged `[skip ci]` (`skip_ci` in `public/admin/config.yml`) so they don't each cost a build. Netlify > Project configuration > Build & deploy > Build hooks > Add build hook (branch `main`), then GitHub > Settings > Secrets and variables > Actions > New repository secret `NETLIFY_BUILD_HOOK` with that URL. Publish Changes in the editor and a nightly safety net run `.github/workflows/publish.yml`, which checks and builds first and only then calls the hook. Deletions in the editor still deploy at once. If the site ever moves to another domain, set a repository variable `SITE_URL` to it.
   - **Editor preview**: `public/admin/preview.js` registers `public/admin/preview.css`, which styles the preview pane like the site (postbuild copies the two fonts to `/admin/fonts`). The editor draws that preview in a `blob:` frame, hence `frame-src blob:` in the /admin CSP.
   - **Edit mode** (`/?edit`, off with its Done button or `/?edit=off`): `src/scripts/edit.ts` outlines every element with `data-edit="collection/entry:field.path"` and opens the editor at that field; `public/admin/preview.js` focuses it using Sveltia's internal `highlight-editor-field` message (not a public API: after a Sveltia upgrade, click something in edit mode and check the cursor lands in the field; if not, the entry still opens). New content on a page needs a `data-edit` label; `postbuild` fails the build if a label names a field that `config.yml` doesn't have.
   - **Trying editor changes locally**: `npm run build && npm run preview`, open http://localhost:4321/admin/ in Chrome or Edge, click **Work with Local Repository** and pick this folder. Saves write straight to your working files, with no commit, so check `git diff` afterwards.
   - Invite Brandon's GitHub account as a collaborator on the repo (Settings > Collaborators, "Write" role).
6. **Domain** (done Dec 2026: faskefoods.com, DNS at Squarespace with A `@` 75.2.60.5 and CNAME `www` faskefoods.netlify.app; the netlify.app address redirects to it): Netlify > Domain management. Then update **Settings > Website address** in the editor (or `url` in `src/content/settings/site.yml`) and `site_url`/`display_url` in `public/admin/config.yml`.
7. **Content Brandon should confirm**: the FAQ answers (written from the existing site copy; there's no pricing on purpose), the service area, and the privacy note.
8. **Inquiry emails** (Netlify > Project configuration > Environment variables, see `.env.example`, then redeploy):
   - Create a free [Resend](https://resend.com) account and an API key. Set `RESEND_API_KEY`, `NOTIFY_EMAIL` (Brandon's inbox) and `FROM_EMAIL`.
   - **Before the domain is verified**: `FROM_EMAIL="Faske Foods <onboarding@resend.dev>"` sends Brandon's email only, and only if `NOTIFY_EMAIL` is the address the Resend account was created with. The client auto-reply waits.
   - **Once the domain is verified in Resend** (a few DNS records): `FROM_EMAIL="Faske Foods <hello@faskefoods.com>"`. Brandon's email then arrives as "Sam Rivera via Faske Foods", and every client gets the auto-reply from "Brandon at Faske Foods".
   - Test: send an inquiry on the live site. Netlify > Logs > Functions shows any send errors (no personal data is logged).
   - Optional: `LEAD_WEBHOOK_URL` (+ `LEAD_WEBHOOK_SECRET`) sends each lead as clean JSON to HubSpot, Airtable, Google Sheets, Notion, Zapier or Make. Use this to run a simple pipeline (New, Replied, Booked).
9. **After launch**: submit `https://<domain>/sitemap-index.xml` in Google Search Console and Bing Webmaster Tools, create a Google Business Profile (the biggest lever for "private chef near me" searches), and check https://securityheaders.com and https://developer.mozilla.org/observatory.

## Lead intake

The inquiry form adapts to the service chosen (days per week and household size for meal prep, date and guest count for dinner parties with a minimum check, due date for postpartum). It records how the lead found the site: the "How did you hear about me?" answer plus UTM tags, landing page and referring site, captured automatically. Add `?utm_source=instagram&utm_campaign=bio` to links you share and you'll see which ones bring clients.

Each inquiry reaches Brandon as a designed email: the lead's name, big-type facts (date and countdown, guests, household, due date, neighborhood), their message, one-tap **Reply** (opens a draft in his voice, tailored to the service), **Call** and **Text**, and where the lead came from. Hitting Reply in his mail app writes straight to the client. Every submission is also kept in Netlify > Forms (CSV export available) and can flow to a CRM through the webhook. The services checkboxes are named `services[]` because Netlify keeps only the last value of a repeated plain name. The "Inquire" buttons link to `/#inquire-<service-id>` and preselect that service. Drafts are saved in the visitor's browser tab so a long message survives a detour to the gallery.

## Search and AI visibility

- Per-page title, description and keywords, all editable. Site-wide keywords live in Settings.
- Meta keywords, canonical URLs, Open Graph and Twitter cards, geo tags.
- schema.org JSON-LD on every page: `LocalBusiness` with an `OfferCatalog` of services, `Person` (Brandon), `WebSite`, `FAQPage`, `ProfilePage`, `ImageGallery`, breadcrumbs.
- `sitemap-index.xml`, `robots.txt` that explicitly welcomes search and AI crawlers (GPTBot, ClaudeBot, PerplexityBot, Google-Extended and others), and `llms.txt` / `llms-full.txt`: plain-language summaries for AI assistants, rebuilt from the same content.
- An FAQ section written the way clients ask. Clear, direct answers are what AI assistants quote.

Note: Google ignores the meta keywords tag; it's included because it was asked for and some other engines read it. Structured data, the FAQ and a Google Business Profile matter far more.

## Security

- Content-Security-Policy that allows only this site's own scripts, styles, fonts and images: no third-party scripts, CDNs or trackers. The page policy is a `<meta>` tag in `src/layouts/Base.astro`; the editor gets its own looser policy in `netlify.toml` (Netlify merges headers when two rules match, so the global rule holds only shared directives).
- `scripts/postbuild.mjs` fails the build if any page gains an inline `<script>` or `<style>` that the policy would block.
- HSTS (preload-ready), `X-Frame-Options`/`frame-ancestors`, `nosniff`, strict referrer policy, a locked-down `Permissions-Policy`, COOP/CORP.
- Fonts are self-hosted (no Google Fonts requests). The editor bundle is served from the site, not a CDN.
- `/.well-known/security.txt` (RFC 9116), regenerated each deploy.
- Form input is length-limited in the browser and re-clipped in the function. Emails built from submissions are HTML-escaped. Secrets live only in Netlify environment variables. The webhook can be signed with HMAC-SHA256.
- Dependabot opens monthly grouped update PRs. CI fails on high-severity runtime advisories. (`npm audit` currently lists moderate advisories in `svgo`, a build-time dependency of Astro and Sveltia that never ships to visitors.)

## Accessibility

Built to WCAG 2.2 AA: skip link, landmarks, one `h1` per page, labelled fields with hints and errors wired up through `aria-describedby`/`aria-invalid`, an error summary that links to each field, a focus-trapped mobile menu, a keyboard-operable dropdown and gallery viewer, 44px tap targets, colour contrast checked (the ochre Gallery title was darkened to pass), `prefers-reduced-motion` respected everywhere, and forced-colours support. The editor requires alt text on every photo. `npm test` runs axe on every page at desktop and mobile widths, plus the open menu, form-error and viewer states.

## Small moments of delight

All of them switch off for visitors who prefer reduced motion.

- Smooth cross-page transitions (native View Transitions, no JavaScript).
- The inquiry form greets visitors by time of day ("Good evening. Happy Friday."), reacts to guest counts ("A table for 8. Lovely."), and ends with a plate, rising steam and "Thanks, Sam. Something good is cooking." plus what happens next.
- Brandon's signature writes itself in on the Story page; diamonds bob and the Brooklyn badge slowly turns; cards tilt on hover; sections rise into place as you scroll.
- A friendly 404 ("This one's not on the menu"), swipeable gallery viewer with captions.

## Project map

```
src/content/          Everything Brandon edits (YAML + Markdown)
src/content.config.ts Content schema (keep in step with public/admin/config.yml)
src/assets/uploads/   All photos (editor uploads land here; resized to 2400px WebP on upload)
src/pages/            Routes, plus robots.txt, llms.txt, security.txt, webmanifest
src/components/       Header, Footer, InquiryForm, Faq, Testimonials
src/lib/              Content helpers, schema.org builders, safe Markdown
src/scripts/site.ts   All interactivity (progressive enhancement)
src/styles/site.css   Design system and layout
public/admin/         Editor entry page and config
netlify/functions/    Form follow-up function
scripts/              Postbuild guard, local preview server, accessibility test
```

## Brand fonts

Fraunces and DM Sans stand in for Bianco Serif New and Apercu Pro. If Brandon has web licences, put the `.woff2` files in `public/fonts/` and uncomment the `@font-face` block at the top of `src/styles/site.css`.
