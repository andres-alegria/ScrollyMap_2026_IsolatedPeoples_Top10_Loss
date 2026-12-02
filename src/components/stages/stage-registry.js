// Stage registry
//
// Add / remove stage "types" here.
// Each key in STAGES is a stage "type" you can reference from config.js.
// Example (in config.js):
//   { type: "stage", stage: "WatchArea", ... }
//
// Only the stages this piece uses are registered. The template's gallery,
// plain-text and plain-image stages were removed from this fork; copy them
// back from ScrollyMap_Template if a later chapter needs one.

import AreaReveal from "./AreaReveal";
import WatchArea from "./WatchArea";
import WorldLosses from "./WorldLosses";
import CompanionCard from "./CompanionCard";

export const STAGES = {
  // One ranked area: pinned mid-screen, three-beat raster reveal
  AreaReveal,

  // One of the closing "other lands to watch" chapters: copy left, map right
  WatchArea,

  // The closing world map: worst-hit land per country, Robinson projection
  WorldLosses,

  // The hand-off to the companion story, after the last land
  CompanionCard,
};
