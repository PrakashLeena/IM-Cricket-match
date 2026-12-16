# IM Cricket — Tournament & Live Scorecard

A single Next.js 16 (App Router) project holding the public site, the API routes, the admin panel, and a remote **MCP server** that lets Gemini CLI (or any MCP client) run the whole tournament.

| Layer | Tech |
|---|---|
| UI | Next.js App Router, React 19, **[Astryx](https://github.com/meta/astryx) design system** + Tailwind CSS v4 (token bridge), Lucide icons, SWR polling |
| Data | MongoDB Atlas + Mongoose (cached connection pool for serverless) |
| Auth | Firebase Auth (Google + email/password) for admins and captains; email OTP for captains |
| Email | Nodemailer (Gmail / Zoho / any SMTP) with branded HTML templates |
| AI | `/api/mcp` (Streamable HTTP, Bearer-secured) + Gemini assistant drawer in `/admin` |
| Hosting | Vercel |

---

## 1. Quick start (local)

```bash
npm install
cp .env.example .env.local     # fill in the values (see section 3)
npm run dev                    # http://localhost:3000
```

For local testing without SMTP, set `EMAIL_DEV_LOG=true`: OTP codes are printed in the terminal instead of being emailed.

### Logos & branding
- `public/logo.png`: the IM MATCH logo with a transparent background, generated from the original `logo.jpeg`. Every logo sits on a white, rounded tile (the `logo-tile` utility in `globals.css`), never on black and never in a coloured ring.
- `public/logos/imssa-logo.png`, `mit-it-logo.png`, `uok-crest.png`: the official IMSSA, MIT/IT and University of Kelaniya logos. They appear in the footer ("In association with") and, on wider screens, in the header. Change the list in `site.officialLogos` (`src/lib/site.ts`).
- `src/app/icon.png` / `apple-icon.png`: the favicon and home-screen icon (the logo on white).
- Tournament name, squad limits and default overs: `src/lib/site.ts`.

### Design system (Astryx)
The UI is built with [Astryx](https://github.com/meta/astryx) components: Button, Card, ClickableCard, TabList, SegmentedControl, Table, Selector, TextInput, NumberInput, DateTimeInput, Stepper, Drawer, AlertDialog, Banner, Avatar, Badge, StatusDot, Skeleton and others. Tailwind utilities are mapped onto Astryx tokens.

- **Theme:** `src/themes/pitch/pitchTheme.ts` extends Astryx's neutral theme with the IM MATCH navy accent. After editing it, run:
  ```bash
  npx astryx theme build src/themes/pitch/pitchTheme.ts
  ```
  `src/astryx-themes.ts` is generated, so don't edit it by hand.
- **CSS layer order:** `src/app/globals.css` must stay the first stylesheet that `layout.tsx` imports.
- **Dark/light mode:** dark is the default. The header toggle saves the choice in `localStorage`. The scoreboard and home hero stay navy in both modes through a nested dark `<Theme>` (`DarkSurface`).
- **Component docs:** run `npx astryx component <Name>`. `AGENTS.md` and `GEMINI.md` hold the Astryx guide for AI coding agents.

### Preloader
`public/preloader.mp4` is your logo animation, re-encoded to 123 KB with the audio removed. It plays full-screen on white when someone first opens the site:
- It plays once per browser session. Later page loads and route changes skip it before the first paint.
- The page loads and hydrates underneath it, so it never blocks the app.
- It closes when the video ends, when the visitor taps or presses Esc, or after 7 seconds at most. Visitors with reduced motion get a short static frame instead.
- Set `NEXT_PUBLIC_ENABLE_PRELOADER=false` to turn it off. To change it, replace `public/preloader.mp4` and `public/preloader-poster.jpg`.

---

## 2. Folder structure

```
src/
├─ app/
│  ├─ page.tsx, LiveHome.tsx            Live Scores (home)
│  ├─ fixtures/                         Fixtures & clashes (All / Live / Upcoming / Results)
│  ├─ matches/[id]/                     Match centre: Live · Scorecard · Squads · Info
│  ├─ stats/                            Leaderboard (SR w/ min-balls filter, 6s, 4s, runs, wickets, economy)
│  ├─ teams/                            Public team list + squads
│  ├─ register/                         Team registration with email OTP
│  ├─ manage/                           Captain: edit squad / delete team (OTP or Google)
│  ├─ admin/                            Firebase-protected admin panel + scoring console
│  └─ api/
│     ├─ teams, matches, matches/[id], stats            public, CDN-cached (s-maxage)
│     ├─ register/send-otp, register/verify             registration flow
│     ├─ manage/send-otp, manage/verify, manage/teams   captain self-service
│     ├─ admin/*                                        admin CRUD, scoring, Gemini assistant
│     └─ mcp                                            ← remote MCP server
├─ components/   layout (Header, BottomNav, Footer, BrandLogo), match (cards, scorecard), forms, admin, ui, Preloader
├─ themes/pitch/ Astryx brand theme (source + built CSS)
├─ astryx-themes.ts  generated theme registry
├─ lib/
│  ├─ db.ts                 cached Mongoose connection
│  ├─ scoring.ts            ball-by-ball engine (SR, economy, overs, CRR/RRR, boundaries, maidens, results)
│  ├─ tools.ts              MCP / Gemini tool definitions (single source of truth)
│  ├─ services/             teams, matches, stats, otp
│  ├─ email/                template.ts (HTML emails) + mailer.ts (Nodemailer)
│  ├─ auth.ts               Firebase token verification, admin check, OTP hashing, manage tokens
│  └─ validation.ts         zod schemas
└─ models/                  Team, Match, Otp (TTL-indexed)
```

---

## 3. Configuration

### MongoDB Atlas
1. Create a free cluster, add a database user, and copy the connection string into `MONGODB_URI`.
2. In **Network Access**, allow `0.0.0.0/0`. Vercel functions don't have fixed IPs.

### Firebase
1. Create a Firebase project, add a **Web app**, and copy `apiKey`, `authDomain`, `projectId` and `appId` into the `NEXT_PUBLIC_FIREBASE_*` variables.
2. Go to **Authentication → Sign-in method** and enable **Google** and **Email/Password**.
3. Go to **Authentication → Settings → Authorized domains** and add your Vercel domain, e.g. `im-cricket.vercel.app`.
4. Put the organiser emails in `ADMIN_EMAILS`. Accounts that use email/password must have a verified email.

### SMTP
- **Gmail:** turn on 2-Step Verification, create an **App Password**, and use it as `SMTP_PASS`.
- **Zoho:** use `smtp.zoho.com` (or `smtp.zoho.in`) on port 465 with an app-specific password.
- The email logo comes from `EMAIL_LOGO_URL`, falling back to `APP_URL/logo.jpeg`. Email clients need a public URL, so set `APP_URL` to your live domain.

### Secrets
```bash
openssl rand -hex 32   # → ADMIN_MCP_SECRET
openssl rand -hex 32   # → SESSION_SECRET
```

---

## 4. Deploy to Vercel

1. Push the repo to GitHub, then go to **vercel.com → Add New Project** and import it. The framework is detected automatically.
2. Paste every variable from `.env.example` into **Settings → Environment Variables**, with `APP_URL` set to the production URL.
3. Deploy, then sign in at `/admin` with an email listed in `ADMIN_EMAILS`.

**Match-day traffic:** the public JSON endpoints send `Cache-Control: s-maxage=3, stale-while-revalidate`, so Vercel's CDN serves most viewers and the database sees roughly one read every few seconds per match, however many fans are watching. Clients poll every 4–5 s while a match is live and every 30–60 s otherwise. SWR also pauses polling in background tabs.

---

## 5. Connect the MCP server to Gemini CLI

The endpoint is `https://YOUR-DOMAIN/api/mcp` (stateless Streamable HTTP). Every request must send `Authorization: Bearer <ADMIN_MCP_SECRET>`.

### Option A: one command
```bash
gemini mcp add --scope user --transport http \
  --header "Authorization: Bearer YOUR_ADMIN_MCP_SECRET" \
  cricket https://YOUR-DOMAIN/api/mcp
```

### Option B: edit `~/.gemini/settings.json` (or `.gemini/settings.json` in a project)
```json
{
  "mcpServers": {
    "cricket": {
      "httpUrl": "https://YOUR-DOMAIN/api/mcp",
      "headers": { "Authorization": "Bearer YOUR_ADMIN_MCP_SECRET" },
      "timeout": 30000
    }
  }
}
```

### Verify
```bash
gemini mcp list          # ✓ cricket … Connected
gemini                   # then type /mcp to see the 9 tools
```

Example prompts:
- *"List pending teams and approve Kelaniya Kings."*
- *"Schedule Kelaniya Kings vs Colombo Strikers on Dec 20 at 9:30am Colombo time, 10 overs, venue Main Ground."*
- *"Colombo Strikers won the toss and chose to bowl. Start the innings with Kasun Perera and Nimal Silva opening, Arun Kumar bowling."*
- *"Four, dot, wide, six, Kasun caught by Chamod off Arun."*
- *"Show the tournament stats: who has the highest strike rate with at least 15 balls?"*

Test it without Gemini:
```bash
curl -s -X POST https://YOUR-DOMAIN/api/mcp \
  -H "Authorization: Bearer YOUR_ADMIN_MCP_SECRET" \
  -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

Other clients such as Claude Desktop or Cursor can connect with the same URL and header.

### MCP tools

| Tool | What it does |
|---|---|
| `list_teams` | Teams with captain contact, squad and status (filter / search) |
| `edit_team` | Rename, change captain/phone/status, replace squad, or add / remove / update players |
| `delete_team` | Delete a team (destructive; `force` if it already played) |
| `list_matches` | Fixtures with score and result |
| `create_match_clash` | Schedule Team A vs Team B (ids or names, ISO time) |
| `update_match_status` | Status, toss, venue, time, overs, result, summary |
| `update_live_score` | `ball` (runs / extras / wicket), `set_crease`, `set` (absolute corrections for team, batters and bowlers), `start_innings`, `swap_strike`, `end_innings`, `undo`, `finish`. SR, economy, overs, run rate and team 4s/6s are recalculated on every change |
| `get_match_scorecard` | Full scorecard (defaults to the only live match) |
| `get_tournament_stats` | Highest SR (min balls), most 6s/4s (players and teams), top runs and wickets, best economy, plus live scorecards |

The admin **AI assistant** drawer (needs `GEMINI_API_KEY`) uses the same tool definitions through Gemini function calling.

---

## 6. Scoring rules implemented
- **Wide:** 1 run plus any runs taken, charged to the bowler. It doesn't count as a ball.
- **No-ball:** 1 run plus bat runs. It counts as a ball faced by the batter but isn't a legal delivery.
- **Byes / leg byes:** go to extras and count as a legal ball. They aren't charged to the bowler.
- **Strike:** rotates on odd runs and at the end of each over. The same bowler can't bowl two overs in a row.
- **Bowler wickets:** bowled, caught, lbw, stumped and hit wicket. Run outs aren't credited to the bowler. Retired hurt isn't a wicket.
- **Maidens:** an over where the bowler concedes no runs, including wides and no-balls.
- **Auto end of innings:** all out (`playersPerSide − 1` wickets), overs complete, or target reached. The result ("won by N wickets/runs", tie) is calculated automatically.
- **Undo:** the last 20 scoring actions can be undone.
- **Concurrency:** saves are optimistic, so two scorers can't overwrite each other.

