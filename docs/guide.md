# ReadmeKit guide

Generate GitHub README graphics for a profile or a repository. Choose from 46 profile templates, 70 repository templates and 13 themes. Build a README, copy a live embed or download SVGs and PNGs individually, in pairs or as a ZIP.

## Run locally

Use Node.js 22 or newer and [Bun](https://bun.com).

```sh
bun install
bun run dev
```

Open [localhost:3000](http://localhost:3000). The gallery opens on **Profile**. Paste a GitHub URL or enter `@username`, `username` or `owner/repository` in the generator and press Enter. You can also open a gallery directly with [a profile query](http://localhost:3000/?user=shadcn) or [a repository query](http://localhost:3000/?repo=vercel/next.js).

The app uses Next.js App Router, React, TypeScript and Tailwind CSS v4. The free tier runs without an account or database. For higher GitHub REST quotas, optionally set a read-only `GITHUB_TOKEN` for public data in `.env.local` or your server environment. Restart the server after changing it.

## Build a README

Open the [README builder](http://localhost:3000/#builder) for a profile by default. Choose **Repository** for a project README, or add a card with **+** in the gallery or **Add to README** in the editor. Each GitHub profile and repository has a separate draft in this browser. Drafts are stored in local storage, including your text and image settings. They do not sync across devices.

**Pull from GitHub** loads the README.md that is on GitHub now, for the profile or repository you opened. You can also type in the **Markdown** tab and click **Apply changes**. In both cases, ReadmeKit card images become cards again, and all other Markdown stays as text. **Undo** brings back your earlier draft.

Search **Card library** in the builder sidebar and click a thumbnail to append it to your README. The library shows all designs supported by the current source, with unlocked cards first. Select a lock to preview a premium design and see how to unlock it. On mobile, open the navigation drawer to access the library. On desktop, select **Expand preview** to hide the editor while adding cards, then **Show section editor** to edit or reorder them.

1. Choose from 14 profile starters and 8 repository starters, or start with **Blank**. Templates use free cards with available data. Undo restores the previous draft after changing templates.
2. Add **About Me**, **Tech Stack**, **Social Links**, **Featured Projects**, Markdown, cards or dividers. Edit your bio, type technologies or pick suggestions, and customize links and project descriptions. Featured projects can appear as a list or table. Drag a handle, press the up and down buttons, or focus a handle and press Space, arrow keys, then Space again. Use **Pair** for two columns and the pencil to customize each card.
3. Check **Preview** and **Markdown**. On a phone, select **View README** first. The preview supports GitHub Flavored Markdown. Custom HTML and external images in text blocks are omitted from the preview and preserved in the export.
4. Select **Copy Markdown** or download **README.md**. Paste into GitHub and review before committing. Locked or unavailable cards block export until removed or restored.

For **Tech Stack** and **Social Links**, choose **Badges** (default), **Icons**, **Mono**, **Dark** or **Text**. The editor detects social platforms from URLs and lets you override each icon. Social images remain clickable in exported Markdown. Unrecognized technologies and sites keep their labels. Logos are served locally from the bundled icon sets.

Localhost links work only on your machine. Use **Image host** to point the builder at your public HTTPS deployment. The host applies to every draft in this browser, including its logo URLs. Premium links need the same server signing key. Export includes public SVG URLs, so keep custom card text public.

## BoardUI design system

The gallery, card editor and README builder share a [BoardUI](https://github.com/BoardUI/boardui) dashboard shell and sidebar adapted in [components/application](../src/components/application). The mobile drawer, dialogs, tabs, inputs, selects, switches, color picker and other controls live in [components/base](../src/components/base). The app uses Inter, [BoardUI theme tokens](../src/styles/theme.css), [typography](../src/styles/typography.css) and the Next.js Tailwind loader. [src/app/style.css](../src/app/style.css) defines the responsive gallery, preview and editor layouts.

For additional controls, run `bunx boardui add <component>` and review the generated changes. Keep the app’s existing CSS entry point. The copied BoardUI source is covered by [its MIT license](../licenses/BoardUI.txt).

## GitHub sign-in and premium templates

The hosted gallery has **23 free card designs** (13 repository and 10 profile) and **93 star-locked designs**. All 13 styles and every README starter are available without sign-in. Unsigned embeds for designs that became premium need replacement with signed links. The list in [src/lib/access.ts](../src/lib/access.ts) controls the split. Locked thumbnails show the selected public data at preview resolution. Free downloads, paired exports and ZIPs exclude locked designs. A GitHub star grants access and does not collect payment. For financial support, set `NEXT_PUBLIC_SPONSOR_URL` to an active funding page before building.

Review [GitHub’s acceptable use policies](https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies#4-spam-and-inauthentic-activity) before a public launch. Conditioning access on stars risks being treated as incentivized engagement. ReadmeKit never stars repositories on anyone’s behalf.

### Configure a deployment

1. Create a PostgreSQL database. Set `DATABASE_URL` in the server environment or in an ignored `.env.local`. See [.env.example](../.env.example) for all variables. Run `bun run db:migrate` from the project root. Use `bun run db:generate` after editing [the Drizzle schema](../src/lib/schema.ts).
2. Set `BETTER_AUTH_URL` to the site origin, such as `https://readmekit.example`. Generate three separate values with `openssl rand -hex 32` for `BETTER_AUTH_SECRET`, `READMEKIT_SECRET` and `GITHUB_WEBHOOK_SECRET`. All instances need the same values. For existing deployments, reuse the original signing key. ReadmeKit still reads `BETTERGH_SECRET` when `READMEKIT_SECRET` is empty. Changing the key invalidates published premium embeds.
3. Register a [GitHub OAuth app](https://github.com/settings/applications/new) with that homepage and the callback URL `https://readmekit.example/api/auth/callback/github`. Set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`. Use separate credentials for localhost. [Better Auth](https://better-auth.com/docs/authentication/github) requests profile and email access. OAuth tokens are encrypted in PostgreSQL.
4. Deploy with a public HTTPS URL. Under **Settings → Webhooks** for the public repository `shahriyardx/readme-kit`, add `https://readmekit.example/api/webhooks/github`. Select `application/json`, enter the same `GITHUB_WEBHOOK_SECRET`, enable SSL verification, and subscribe to **Stars** only. GitHub cannot deliver directly to localhost. Use a development webhook forwarder for local testing. A fork targeting a different repository should change `project` in [src/lib/access.ts](../src/lib/access.ts) and use a separate database.
5. Restart the app. Check that `/api/auth/ok` returns `{"ok":true}` and that the webhook ping returned 204. Test a star before first sign-in, then remove it and return to the site. The account should lose access to new premium exports. A new star restores access. If login is unavailable, verify the server variables and hostname. The free gallery still works without a database.

### How access stays current

- The [Stars webhook](https://docs.github.com/en/webhooks/webhook-events-and-payloads#star) verifies the HMAC-SHA256 signature over the exact request body and checks the repository. It stores the numeric GitHub sender ID and star state even before signup. Delivery IDs prevent a duplicate event from reversing a later change.
- Better Auth links the account using the same numeric GitHub ID. If no state exists, the first authenticated gallery request calls [GitHub’s star check](https://docs.github.com/en/rest/activity/starring#check-if-a-repository-is-starred-by-the-authenticated-user) once. Both true and false results persist. Errors can be retried. Subsequent checks read PostgreSQL. A webhook arriving during that first lookup takes precedence.
- The unlock dialog refreshes from ReadmeKit while visible. Returning to the tab and downloading premium designs also refresh access. Card renders never call GitHub for membership. Star events are applied in delivery order. Monitor failed or out-of-order deliveries and [redeliver missed events](https://docs.github.com/en/webhooks/using-webhooks/handling-failed-webhook-deliveries) in order. GitHub does not retry failed deliveries automatically.
- Premium SVG routes require a signature scoped to a source and template. Use **Copy Markdown** to get a signed URL. Presentation options remain editable. Existing signed links stay public after sign-out or unstar so readers can keep viewing published READMEs. Unsigned URLs for newly premium templates return 403. Existing users of those URLs need to copy a new link. The open-source renderer and exported files can still be used independently.
- To run the integration test against a dedicated, migrated PostgreSQL database, set `TEST_DATABASE_URL` and run `bun run test`. The test exercises Better Auth with mocked GitHub responses, webhook delivery, concurrent first visits and revocation. It skips when no test database is specified.

## Embed a card

Open a card and choose **Copy Markdown**. Replace the example host below with your public deployment.

```md
![Stars earned by shadcn](https://readmekit.example/user/shadcn/stars.svg)
![Star history for shadcn-ui/ui](https://readmekit.example/image/shadcn-ui/ui/stars.svg)
```

**Dark mode cards** is on by default in the builder and the copy box. Cards in a light style (Paper, Mono, Print, Alpine and Bloom) export as a `<picture>` with a matching dark style, so GitHub shows the dark version to readers who use dark mode. Dark styles stay the same in both modes. The dark version uses its style's own accent. Turn the option off to export plain Markdown images.

Cards have rounded corners by default. **Corner radius** changes the SVG itself, including on GitHub, and carries through to PNGs, ZIPs and README pairs. Use `?radius=0` for square corners. The radius is in SVG viewBox units. Cards default to 18 with a maximum of 48, and badges default to 5 with a maximum of 14. You can apply the same radius to all cards or all badges in the gallery or the current README.

SVG URLs preserve custom text, accents and sizes. Readers see cached GitHub data as it refreshes. Downloaded files keep the numbers from when they were saved. Animated cards retain motion in SVG and use a static frame in PNG.

### Choose a design

Open **Layout** in the gallery or the README builder. Its thumbnails show your actual data. **Style** controls the palette, accent and corners. The 116 card types offer 634 card and layout combinations before choosing a theme or size.

| Card                  | Layouts | Example                                                          |
| --------------------- | ------: | ---------------------------------------------------------------- |
| Star history          |      10 | `/image/shahriyardx/easy-pil/stars.svg?layout=matrix&header=off` |
| Stars earned          |       8 | `/user/shadcn/stars.svg?layout=counter`                          |
| Repository stats      |       6 | `/image/shahriyardx/easy-pil/stats.svg?layout=ledger`            |
| Contribution calendar |       5 | `/user/shadcn/calendar.svg?layout=diamonds`                      |
| Repository card       |       4 | `/image/shahriyardx/easy-pil/repository.svg?layout=editorial`    |
| Profile card          |       4 | `/user/shadcn/profile.svg?layout=editorial`                      |
| Inline badges         |       5 | `/user/shadcn/followers-badge.svg?layout=dot`                    |

**Editorial** pairs the Fraunces serif typeface with the Espresso palette. The repository version shows stars, forks, available release details, language, license and a weekly commit chart. When weekly stats are missing, it falls back to star history or project details. The profile version shows followers, public repos and contributions. The data comes from GitHub.

Turn off the name and avatar in **Layout** or add `header=off` to a full-size card URL. The contents reflow. The same setting can be applied across a gallery or a draft. This hides the identity header only. Titles, quotes, URLs and other content can still identify the source. Existing links without a layout keep the original design. See [layout choices](../src/lib/layouts.ts) for supported values per card.

### Aspect ratios

| Format            | Output          | Query          |
| ----------------- | --------------- | -------------- |
| Landscape         | 1200 × 640      | Default        |
| Full-width README | 1800 × 600      | `?size=wide`   |
| Two columns       | 1200 × 900 each | `?size=pair`   |
| Square            | 1200 × 1200     | `?size=square` |
| Social preview    | 1280 × 640      | `?size=social` |

For a side-by-side README, choose **Two columns**, select a second graphic under **Pair with**, then click **Copy pair**. The one-line HTML sets each image to 49% width. Pair downloads contain both files. Badges have a separate compact layout.

The gallery always shows landscape thumbnails. The live preview, embed and downloads use your selected size. **All styles** compares Signal, Blueprint, Paper, Sunset, Pixel, Mono, Aurora, Print, Orbit, Alpine, Bloom, Terminal and Espresso using the same subject.

### Profile catalog

Use `/user/{login}/{name}.svg` without a repository. For example, `/user/shadcn/calendar.svg?theme=aurora&size=square` displays the account’s contribution calendar.

| Category | Template names                                                                                                                                                                                                   |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Profile  | `profile`, `banner`, `network`, `age`, `pass`, `signature`, `terminal`, `qr`, `focus`                                                                                                                            |
| Projects | `stars`, `languages`, `projects`, `stats`, `recent`, `tools`, `spotlight`, `forks`, `library`, `impact`, `podium`                                                                                                |
| Activity | `calendar`, `streak`, `city`, `weekdays`, `months`, `recap`, `pulse`, `rhythm`, `consistency`, `busiest`, `split`, `skyline`, `garden`, `30days`, `active-days`, `best-week`, `cumulative`, `pace`, `month-grid` |
| Badges   | `followers-badge`, `following-badge`, `repos-badge`, `gists-badge`, `stars-badge`, `contributions-badge`, `joined-badge`                                                                                         |

Profile activity uses daily counts from the public GitHub contribution calendar. The current streak ends on the last visible day. The profile card lists all public repositories. **Stars earned** sums current stars on public repositories the user owns, excluding forks. Languages count those repositories by primary language.

The **Tech stack** card starts with the first six primary languages from GitHub. Open **Stack** to search the icon library and add, remove or reorder up to 12 technologies. **Use GitHub** restores the automatic selection. The picker is available even when a profile has no public languages. The standalone README Tech Stack section also includes the searchable library.

- Choose **Add custom** to supply your own name. Unrecognized names use initials. Optionally paste a public GitHub file link for a custom logo. A card can include three such files, each a PNG, JPEG or WebP of up to 1 MB. Use a simple path without spaces or query parameters. The server loads public files from `raw.githubusercontent.com`, resizes them and embeds them in the SVG. File paths are visible in the public link.
- In **Icons**, choose **Mono** (default), **Brand** or **Original**. Mono uses a single-color mark where available. Brand adjusts colors for contrast. Custom image files retain their colors. Background choices include a soft tint, white, the accent, a custom color and no background. Toggle the technology names and the header and caption independently.
- Try `/user/shadcn/tools.svg?stack=React,Node.js,PostgreSQL,Docker&theme=signal&logos=brand&iconBg=none&labels=off&minimal=1`. Custom colors use six hex digits, for instance `iconBg=ffddee`. Select a circle or square with `iconShape=circle` or `iconShape=square`. All these options also work in README card rows.

**Best seven days** finds the highest rolling seven-day total. **Weekly pace** groups the last 112 days into 16 windows. **Monthly heatmap** shows up to 12 visible calendar months, including partial months. **Star distribution** shows the most-starred project's share of total stars. **Profile QR code** points to the user's public GitHub page.

Project totals require complete pagination. The server reads up to 20 pages of 100 repositories via REST or, when needed, up to 20 pages of 30 public source repositories on GitHub’s website. Missing data hides dependent cards. The public page fallback omits last-push dates. Profiles with partial data can refresh after five minutes.

### Repository catalog

Use `/image/{owner}/{repo}/{name}.svg`. The table lists names for each category. The gallery omits templates that depend on unavailable data.

| Category   | Template names                                                                                                                                                                                                                                     |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stars      | `stars`, `milestone`, `weekly-stars`, `milestones`, `goal`, `momentum`, `peak`                                                                                                                                                                     |
| Repository | `repository`, `languages`, `stats`, `stack`, `age`, `topics`, `branch`, `license`, `spectrum`                                                                                                                                                      |
| Activity   | `contributions`, `city`, `calendar`, `commits`, `skyline`, `days`, `streak`, `snake`, `code`, `history`, `pulse`, `rhythm`, `consistency`, `busiest`, `balance`                                                                                    |
| README     | `banner`, `typing`, `terminal`, `divider`, `markdown`, `footer`                                                                                                                                                                                    |
| Community  | `profile`, `contributors`, `pulls`, `thanks`, `team`, `community`, `reach`                                                                                                                                                                         |
| Sharing    | `social`, `recap`, `quote`, `launch`, `ticket`, `snippet`                                                                                                                                                                                          |
| Releases   | `release`, `changelog`, `version`, `cadence`                                                                                                                                                                                                       |
| Badges     | `stars-badge`, `forks-badge`, `watchers-badge`, `issues-badge`, `pulls-badge`, `language-badge`, `license-badge`, `contributors-badge`, `version-badge`, `commits-badge`, `branch-badge`, `tags-badge`, `last-badge`, `used-badge`, `custom-badge` |

For example, `?theme=blueprint&accent=c1f974&size=square` changes the theme, accent and shape. Use `labels=off` for a minimalist star chart. Templates with editable text support `title` and, where applicable, `subtitle`. Text in a shared URL is public.

## Data and limitations

- [GitHub’s star history API](https://docs.github.com/en/rest/activity/starring#get-repository-star-history) returns weekly counts. ReadmeKit requests all pages and sums each week directly. [GitHub excludes stars that have since been removed](https://github.blog/engineering/architecture-optimization/from-2500-requests-to-24-rebuilding-star-history-without-the-stargazers/). This chart shows when current stars were added. Milestone dates are week starts.
- When the history endpoint is unavailable or pagination fails, ReadmeKit uses a previously fetched snapshot if available. Otherwise it shows only the current star count. There is no synthetic history. A current count can differ from the end of a cached series.
- GitHub supplies metadata, languages, up to 52 weeks of daily commits, contributor previews, recent commits and releases. Some fields rely on GitHub's public page data and can change if GitHub updates its website. The contributor wall features up to 12 people. Owner photos and contributor avatars are embedded in the images when available.
- Successful public lookups are cached for one hour in memory and optionally on disk in `.next/cache/bettergh`. The app includes a public snapshot of `shadcn-ui/ui` for repository previews and fallback. Hosting layers and image proxies may cache responses longer.
- The renderer in `lib/draw.ts` is shared by previews, downloads and the live endpoint. The browser handles PNG conversion and ZIP creation. Gallery customizations last until reload or source change. Copy an embed URL to preserve a design.

## Test and self-host

```sh
bun run test
bun run typecheck
bun run build
bun run start
```

Use a Node.js host with a public HTTPS address and outbound access to GitHub and its avatar service. The app needs server routes for its JSON and SVG responses. Open the deployed site to copy links with its public hostname. For a high-traffic instance, set request limits and cache image responses at the reverse proxy, keeping the full query string in the cache key.

## License

[MIT](../LICENSE) for ReadmeKit code. Technology logos come from [Simple Icons](https://github.com/simple-icons/simple-icons) ([CC0](../licenses/Simple-Icons.md)) and [Devicon](https://github.com/devicons/devicon) ([MIT](../licenses/Devicon.txt)) and social icons from [Remix Icon](https://github.com/Remix-Design/RemixIcon) ([Apache 2.0](../licenses/Remix-Icon.txt)) via Iconify. Fonts are distributed by Fontsource under their respective licenses. Repository names, avatars, marks and content belong to their respective owners.
