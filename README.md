# The Descent: $SINK on Ink

The site for $SINK. It reads everything straight from the Ink chain in the visitor's browser. Nobody connects a wallet.

- **Depth meter**: reads `totalSupply()` and shows how much of the 1B supply has been burned. The whole page darkens as it crosses each zone: Surface → Twilight → Midnight → Abyss → Seafloor.
- **Sink log**: the latest burns from the Ink explorer (transfers to `0x0` or `0xdead`), labeled Auto-burn, Octi-Agent, Holder or Big sink, with a falling-coin column.
- **Transmissions**: the octopus's feed. In v1 these are pre-written lines picked by depth and hour (everyone sees the same ones), plus lines reacting to real sinks.
- **Sonar Boost tracker**: active boosts from `data/boosts.json` with a live countdown.
- **How it works and fees**: the 2.9% split.

Until `token` is set in `config.js`, the site runs on clearly labeled sample data. While it's in preview, add `?depth=6` (any burned %) to the URL to see that zone.

## After launch: fill in `config.js`

```js
token: "0x...",              // the $SINK contract
agentWallets: ["0x..."],     // Octi-Agent wallet(s), so their burns get labeled
autoBurnSources: ["0x..."],  // the address burns come FROM on auto-burn (check one on the explorer)
links: { buy: "https://www.hookit.fun/...", ... }  // the coin's Hookit page
```

To find `autoBurnSources`: open any auto-burn on explorer.inkonchain.com and copy the "from" address of the transfer to `0x0`/`0xdead`. Any burn whose sender isn't listed shows as a Holder burn.

Other settings: `fallbackBlocks` (how far back the sink log looks if the explorer is down; the RPC only allows 1,000 blocks per query), `bigSink` (tokens that count as a big sink), `zones` (burned % where each zone starts).

## Sonar Boosts: `data/boosts.json`

Add one entry per approved boost and push. It disappears from the site on its own when the 6 hours are up.

```json
[
  { "x": "handle", "wallet": "0x...", "post": "https://x.com/handle/status/...", "start": "2027-01-05T18:00:00Z", "hours": 6 }
]
```

## Hosting on Cloudflare

Live at **https://sink-site.sinkonink.workers.dev**

A small Cloudflare Worker (`worker/index.js`, deployed as `sink-site`) serves the files straight from this repo's `main` branch. Push a change and it's live within about 5 minutes; `data/boosts.json` refreshes within about 30 seconds. Nothing to build.

To use your own domain later: Cloudflare dashboard → Workers & Pages → sink-site → Settings → Domains & Routes → Add → Custom domain.

## Files

| File | What it is |
|---|---|
| `index.html` | Home: the Octi-Agent, wordmark, Buy and Descend |
| `seafloor.html` | The Seafloor: live depth, transmissions, sink log, Sonar Boosts (sinkit.fun/seafloor) |
| `how.html` | How it works: steps, fee split, staying safe (sinkit.fun/how) |
| `styles.css` | look and zone palettes |
| `app.js` | chain reads and rendering |
| `config.js` | addresses, links, zone thresholds |
| `feed.js` | the octopus's lines (edit freely) |
| `data/boosts.json` | active Sonar Boosts |
| `assets/octopus.js` | the mascot drawing |
| `assets/octi.js` | the animated Octi-Agent (neon on the site, cartoon in clips) |
| `assets/fx.js` | atmosphere: film grain, marine snow, particle wordmark, cursor light, optional sound |
| `worker/index.js` | the Cloudflare Worker that serves the site |

## v2 ideas

- A Cloudflare Worker on a cron that writes the octopus's feed with an LLM from live chain events.
- Public Drops: moderated messages from holders, shown only after the AI rewrites them, never touching any wallet.
- Sound, more depth unlocks, and an archive of past Seafloor transmissions.
