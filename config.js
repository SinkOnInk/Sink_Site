// =====================================================================
// $SINK site settings. Edit this file, commit, and the site updates.
// =====================================================================
window.SINK_CONFIG = {
  // The $SINK token address on Ink. While it's empty, the site shows sample data.
  token: "",

  // Wallets the Octi-Agents burn from. Their burns are labelled "Octi-Agent".
  agentWallets: [],

  // Hookit contracts that run Auto-Burn for $SINK (from the coin's Hookit page).
  // Their burns are labelled "Auto-burn". Anything else is labelled "Holder".
  autoBurnSources: [],

  links: {
    buy: "https://www.hookit.fun/",          // replace with the coin's Hookit page
    x: "https://x.com/SinkOnInk",
    github: "https://github.com/SinkOnInk/Sink_Site",
  },

  rpc: "https://rpc-gel.inkonchain.com",
  explorer: "https://explorer.inkonchain.com",
  supply: 1_000_000_000,

  // How far back the sink log reads, in blocks (Ink makes about one block a second).
  fallbackBlocks: 3_000,  // only used if the explorer is down (RPC allows 1,000 blocks per query)
  blockSeconds: 1,

  // A burn this large (in $SINK) counts as a big sink: a bigger splash and its own feed line.
  bigSink: 1_000_000,

  // Depth zones, by share of total supply burned (%). Tune these after launch.
  zones: [
    { name: "Surface",  from: 0 },
    { name: "Twilight", from: 0.5 },
    { name: "Midnight", from: 2 },
    { name: "Abyss",    from: 5 },
    { name: "Seafloor", from: 10 },
  ],
};
