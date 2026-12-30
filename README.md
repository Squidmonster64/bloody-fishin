# 🎣 Bloody Dave's Fishing Planner

> *"If he looks like me all the better."*

A production-grade fishing and boating conditions planner for serious anglers. Combines SL20 boating safety ratings with solunar fishing scores, moon phases, tides, and a **Sickie Forecast** — so you always know the perfect excuse to call in sick.

![Bloody Dave's Fishing Planner](client/public/bloody-dave-logo.svg)

---

## Features

| Feature | Description |
|---|---|
| **SL20 Ratings** | Excellent / Go / Marginal / Avoid — based on wind speed and effective swell height |
| **Hourly Fishing %** | Solunar-based score combining moon phase, moon transit, solar events, tide rate, and wind |
| **Zoomable Charts** | Chart.js with pinch-to-zoom, scroll-to-zoom, and drag-to-pan |
| **Sickie Forecast** | Dedicated tab listing all upcoming windows where SL20 ≥ Go AND fishing ≥ 4★ |
| **Moon Phases** | Phase name, emoji, illumination %, and transit/underfoot times |
| **Tide Extremes** | Detected from hourly sea level data |
| **International** | Works anywhere in the world — auto-detects timezone from lat/lon |
| **Saved Spots** | Pre-loaded with Fremantle Offshore, Johnny Big Boy (Shark Bay), and 30+ locations |
| **Current Location** | One tap reads GPS, suggests a name and saves the spot |
| **Location Search** | Type a town, harbour, ramp, reef or coordinates (decimal or degrees/minutes); star any result to save it |
| **iPhone SE Optimised** | Responsive down to 375px — all touch targets ≥ 44px |
| **Public LLM Briefing URLs** | Plain-English Markdown and JSON forecasts for browsing-enabled LLMs—no app key required |

---

## Tech Stack

- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS 4
- **Charts**: Chart.js 4 + chartjs-plugin-zoom + Hammer.js (touch)
- **Data**: [Open-Meteo](https://open-meteo.com/) weather + marine models. The public API is keyless for qualifying non-commercial use; commercial distribution requires an appropriate Open-Meteo plan and attribution.
- **Timezone**: returned by the repository backend with each Open-Meteo-derived forecast; packaged clients make no separate timezone-provider request.
- **Server**: Express (serves static build in production)
- **Native shell**: Capacitor 8 with a versioned universal iPhone/iPad Xcode project
- **Package Manager**: pnpm

---

## Quick Start

### Prerequisites

- Node.js ≥ 18
- pnpm ≥ 8

### Local Development

```bash
# Clone
git clone https://github.com/Squidmonster64/bloody-fishin.git
cd bloody-fishin

# Install dependencies (verify this succeeds from a clean clone)
pnpm install

# Start dev server
pnpm dev
# → http://localhost:3000
```

### Production Build

```bash
# Verify build succeeds from a clean clone
pnpm install --frozen-lockfile
pnpm build

# Start production server
pnpm start
```

---

## Environment Variables

Copy `.env.example` to `.env` for local development:

```bash
cp .env.example .env
```

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | Server port (default: 3000). Railway injects this automatically. |
| `NODE_ENV` | No | Set to `production` in deployment. |
| `APP_STAGE` | No | Deployment label returned by health checks, for example `staging`. |
| `OPEN_METEO_*_URL` | No | Server-only provider endpoints used when a commercial Open-Meteo account is configured. |
| `OPEN_METEO_API_KEY` | No | Optional server-only provider key. Never expose this as a `VITE_` variable. |
| `VITE_API_ORIGIN` | No | Explicit backend origin for a packaged build; native defaults to `https://boating.bloodydaves.com`. |
**The current non-commercial deployment does not require API keys.** This is a technical statement, not a perpetual licence grant: re-check provider terms and provision the commercial Open-Meteo endpoint before any paid, ad-supported or otherwise commercial release. The only current runtime environment variable is Railway's standard `PORT`; see [DEPLOYMENT.md](DEPLOYMENT.md) and [docs/ios-packaging-and-store-readiness.md](docs/ios-packaging-and-store-readiness.md).

---

## Deploy to Railway

### One-click via GitHub

1. Push this repo to GitHub.
2. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo**.
3. Select your repository.
4. Railway auto-detects the `railway.json` config and runs:
   - **Build**: `pnpm install --frozen-lockfile && pnpm build`
   - **Start**: `node dist/index.js`
5. Set any optional environment variables in the Railway dashboard → **Variables**.
6. Done — Railway provides a public URL automatically.

For the custom-domain handoff and independent-deployment details, see [DEPLOYMENT.md](DEPLOYMENT.md).

## iOS project

The repository owns the Capacitor configuration and generated Xcode project under `ios/`; Floot is not required to reproduce the package.

```bash
pnpm install --frozen-lockfile
pnpm ios:sync
pnpm ios:open
```

The target uses bundle identifier `com.bloodydaves.fishin`, supports iPhone and iPad, and is eligible to run as an iPhone/iPad app on Apple-silicon Macs. A full Xcode installation plus Apple signing is required to archive; generating the project does not upload anything to TestFlight or the App Store.

---

## Ask an LLM About a Forecast

After Railway is connected to this repository, paste one of these public URLs into ChatGPT, Claude, or another LLM with web browsing enabled. The Markdown route is the best default because it contains a plain-English window summary and an hourly table.

| Need | URL pattern |
|---|---|
| Built-in spot | `/brief?spot=freo&days=5` or `/brief?spot=johnny&days=5` |
| Worldwide place | `/brief?place=Fremantle%20WA&days=5` |
| Named coordinates | `/brief?name=My%20Reef&lat=-32.0600&lon=115.6500&days=5` |
| Next 3-hour window ≤5 kt | `/brief?place=Fremantle%20WA&mode=wind&maxWind=5&minHours=3&days=7` (add `&daylight=true` if required) |
| Machine-readable result | Replace `/brief` with `/brief.json` |

The briefing supports up to 14 days. Boating and Sickie assessment is limited to the first eight days because that is the marine-data horizon. For days 9–14, `dailyOutlook` retains weather and fishing stars and sets `weatherAndFishingOnly: true`; it is an outlook, not a vessel decision.

For example, use `https://weather.bloodydaves.com/brief?place=Fremantle%20WA&mode=wind&maxWind=5&minHours=3&days=7`, then ask: “Which is the first qualifying window, and is it daylight?”

Personal spots saved in **My Spots** remain private in that browser's local storage. To ask an LLM about one, use its saved coordinates in the `name`, `lat`, and `lon` version of the URL.

### Manual Railway CLI

```bash
npm install -g @railway/cli
railway login
railway link
railway up
```

---

## Project Structure

```
bloody-daves-fishing-planner/
├── client/
│   ├── index.html
│   └── src/
│       ├── components/
│       │   ├── Controls.tsx       # Location/days selector + custom lat/lon
│       │   ├── ErrorState.tsx
│       │   ├── GraphView.tsx      # Chart.js with zoom/pan
│       │   ├── Header.tsx         # Bloody Dave logo + title
│       │   ├── LoadingState.tsx
│       │   ├── SickieView.tsx     # Sickie Forecast tab
│       │   ├── SummaryView.tsx    # Daily cards with hourly strips
│       │   ├── TabBar.tsx
│       │   └── TableView.tsx      # Frozen-column hourly table
│       ├── hooks/
│       │   └── useFishingData.ts  # App state + data loading
│       ├── lib/
│       │   └── fishingEngine.ts   # SL20, fishing score, moon, tides, API
│       └── pages/
│           └── Home.tsx
├── server/
│   └── index.ts                   # Express static server
├── .env.example
├── railway.json                   # Railway deployment config
├── package.json
├── pnpm-lock.yaml
└── README.md
```

---

## SL20 Rating System

| Rating | Wind | Effective Swell | Colour |
|---|---|---|---|
| **Excellent** | ≤ 8kt | ≤ 0.5m | 🟢 Green |
| **Go** | ≤ 15kt | ≤ 1.0m | 🟢 Green |
| **Marginal** | ≤ 20kt | ≤ 1.5m | 🟡 Amber |
| **Avoid** | > 20kt | > 1.5m | 🔴 Red |

Effective swell is adjusted for swell period — long-period swells (≥ 14s) are less dangerous than short-period chop.

---

## Fishing Score

The hourly fishing percentage (0–100%) is calculated from:

- **Moon phase** (new/full moon = +20 pts)
- **Moon transit / underfoot** (within 30 min = +22 pts)
- **Solar events** (sunrise/sunset within 30 min = +15 pts)
- **Tide rate of change** (fast moving tide = +12 pts)
- **Wind speed** (calm to moderate = bonus; strong = penalty)
- **Rain probability** (high rain = small penalty)

Stars: 5★ ≥ 82%, 4★ ≥ 70%, 3★ ≥ 55%, 2★ ≥ 40%, 1★ < 40%.

---

## Sickie Forecast

A "Sickie" is any window where **SL20 is Go or better** AND **fishing is 4★ or higher**. The Sickie Forecast tab groups consecutive golden hours into windows and lists them chronologically — so you can plan your "sick days" weeks in advance.

---

## Licence

MIT — go fish.
