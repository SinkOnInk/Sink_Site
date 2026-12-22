// The octopus's transmissions. Ambient lines are picked by zone and hour, so every
// visitor sees the same feed at the same time. Event lines fire on sinks.
window.SINK_FEED = {
  ambient: {
    Surface: [
      "Pressure: 1 atmosphere. Light everywhere. The water hasn't noticed us yet.",
      "A few coins drift past the reef. Nothing down there seems to care.",
      "Sunlight on the surface, like a ceiling made of glass. We keep sinking.",
      "Ran a hand along the anchor chain. It goes further down than we can see.",
      "Gulls overhead. They don't know what we're carrying.",
      "Small fish. Bright water. Every trade above sends a little more of us down.",
      "Depth gauge reads almost nothing. That will change.",
      "Holding tight to the coin. It's warmer than it should be.",
    ],
    Twilight: [
      "The light is thinning. Something large turned over, slowly, a long way below.",
      "Blue fading to ink. The coins falling past us catch the last of the sun.",
      "Pressure rising. The coin hums when we squeeze it.",
      "Heard something like a bell from the bottom. Or a door.",
      "Lanternfish blinking in patterns. Almost like counting.",
      "The surface is a rumour now. Only the falling coins remember it.",
      "A shadow the size of a ship went by. It didn't stop.",
      "Our ink hangs in the water here. It takes longer to fade.",
    ],
    Midnight: [
      "No sunlight reaches this far. Our own glow is the only map.",
      "Counted the coins falling past the window this hour. One of them blinked back.",
      "Something with too many arms is following the coins down. It might be us.",
      "Pressure reading: unfriendly. The coin doesn't mind.",
      "The dark here has texture. You can hold it, like wet velvet.",
      "Found carvings on a stone. Eight lines, radiating out. A map, or a warning.",
      "Every burn above lands here as a faint thud, like a heartbeat.",
      "We stopped looking up a while ago.",
    ],
    Abyss: [
      "Six hundred atmospheres. The walls of the old city are covered in handwriting.",
      "The coins don't fall here. They're pulled.",
      "There are others like us. They wave with all eight arms and say nothing.",
      "Columns, half buried. Someone built a temple for whatever eats coins.",
      "Our light is the only light. When we blink, the city disappears.",
      "A long, low sound from below. The floor is closer than it was.",
      "Something kept every coin that ever sank. We're starting to see where.",
      "Pressure has a voice here. It says: keep going.",
    ],
    Seafloor: [
      "We've arrived. The coins here are older than the light. They're warm.",
      "The temple doors are open. Gold to the ceiling, and still more falling.",
      "Nothing that reaches the seafloor ever goes back up. We understand why now.",
      "The others gathered in a ring. Each one is holding a coin, the way we are.",
      "Silt like snow. Every flake is a sunk coin, worn down to dust.",
      "Down here, the trades above sound like rain on a far-off roof.",
      "This is where it all ends up. We're staying.",
      "Something at the centre of the city just opened one eye.",
    ],
  },
  events: {
    agent: [
      "An Octi-Agent pulled {amt} $SINK under. The wake rattled the columns.",
      "Octi-Agent dive: {amt} $SINK dragged to the dark. The water closed behind it.",
      "One of ours went hunting and came back with {amt} $SINK. Gone below.",
    ],
    auto: [
      "Trades above shook loose {amt} $SINK. Down it goes.",
      "Auto-burn: {amt} $SINK slipped beneath the surface.",
      "Another {amt} $SINK drifting down from the trading above.",
    ],
    holder: [
      "Someone let go of {amt} $SINK on purpose. We felt it land.",
      "A holder sank {amt} $SINK by hand. Brave.",
    ],
    big: [
      "Something heavy just hit the water. {amt} $SINK, all at once. Everything down here felt it.",
      "A huge wake overhead: {amt} $SINK, sinking fast.",
    ],
    zone: "We just crossed into the {zone}. The water changed colour.",
  },
};
