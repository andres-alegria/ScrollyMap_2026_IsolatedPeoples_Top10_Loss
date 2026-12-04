import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { panelSrcSet } from './panel-srcset';
import ScaleBar from './ScaleBar';
import LocatorGlobe from './LocatorGlobe';
import BeatIndicator from './BeatIndicator';
import './AreaReveal.css';

gsap.registerPlugin(ScrollTrigger);

// The drawn width of a ranked panel, and the slot it is laid out in: about
// 90vw on a phone, a little over 40vw once the copy moves alongside it.
const PANEL_W = 1200;
const PANEL_SIZES = '(max-width: 999px) 92vw, 45vw';

// One object for every section that sets no timings of its own. A fresh `{}`
// default is a new object on each draw, and as a dependency of the effect
// below it made nine of the ten sections tear down and rebuild their scroll
// logic whenever any chapter entered or left.
const NO_TIMINGS = {};

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ramp = (p, from, to) => (to <= from ? (p >= to ? 1 : 0) : clamp01((p - from) / (to - from)));

// ScrollTrigger measures each section once at mount; web fonts arriving later
// reflow the cards and leave those measurements stale.
let refreshQueued = false;
const refreshWhenSettled = () => {
  if (refreshQueued) return;
  refreshQueued = true;
  const go = () => ScrollTrigger.refresh();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => requestAnimationFrame(go));
  else window.addEventListener('load', go, { once: true });
};

/**
 * One ranked area as a full-viewport section, held in place by CSS sticky.
 *
 * The section used to be pinned by ScrollTrigger, which can only reposition it
 * from JavaScript: the browser scrolls and paints on the compositor thread
 * whether or not the main thread has caught up, so at every hand-over the
 * section travelled a frame too far before being put back. That is the hiccup,
 * and no amount of retiming removes it — the position has to stop being
 * JavaScript's job.
 *
 * position:sticky is resolved by the browser itself, in the same frame as the
 * scroll, so the section cannot lag. ScrollTrigger is left to do only what it
 * is good at here: reading progress and driving the crossfade and the recede,
 * neither of which is a position, so neither shows a frame of lag.
 *
 * The geometry that replaces the pin, per area, in screen-heights:
 *
 *   wrapper height   dwell + 2   (4.6)   how far the sticky element may travel
 *   wrapper margin   -1          (-1.0)  lets the next area overlap this one
 *   net advance      dwell + 1   (3.6)   scroll from one area's top to the next
 *   sticky duration  dwell + 1   (3.6)   wrapper height - one screen
 *
 * The last two being equal is the whole trick: the section stays stuck for
 * exactly as long as it takes the next one to climb over it, which is what the
 * pin used to do by occupying no space at all.
 */
const AreaReveal = ({
  areaId,
  panels = {},
  scale = {},
  locator,
  adm1,
  country,
  chapter = {},
  panelLabels = {},
  timings = NO_TIMINGS,
  dwell = 2.6,          // adjust: extra screen-heights each section holds
}) => {
  const { rank, title, description } = chapter;
  const sectionRef = useRef(null);
  const frameRef = useRef(null);
  const extentRef = useRef(null);
  const indRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !panels.loss) return undefined;

    // The next section climbs over this one on its own, and it starts doing so
    // at progress dwell / (dwell + 1) — nothing in the timeline below
    // controls that. So the last beat has to be established
    // well before that point, or the next panel covers the loss layer while
    // the reader is still taking it in. At dwell 2.6 the hand-over begins at
    // about 0.72, which is what recedeFrom is matched to. The crossfade is
    // finished by 0.46, leaving the loss layer a quarter of the section to be
    // read before anything starts moving.
    const {
      holdLoss = 0.14,            // adjust: how long the loss layer holds alone
      toExtent = 0.46,            // adjust: when the extent layer is fully in
      recedeFrom = 0.72,          // adjust: when the section starts giving way
      recedeTo = 1,               // adjust: when it has finished giving way
      fade = 0.45,                // adjust: how far it fades while giving way
      lead = 0,                   // adjust: px of scroll this section runs ahead (see config.js)
    } = timings;

    // The runway, and the overlap that lets the next area climb over this one.
    // Written here rather than in the stylesheet because both values derive
    // from `dwell`, which is a prop. Left in vh so the browser re-resolves
    // them on resize without a refresh.
    const wrap = section.parentElement;             // the sticky containing block
    if (wrap) {
      wrap.style.height = `${(dwell + 2) * 100}vh`;
      wrap.style.marginBottom = '-100vh';
    }
    section.style.marginBottom = '';

    // Anchor the recede's scale on the panel's own top edge.
    //
    // The scale below shrinks the whole section, so wherever its origin sits
    // decides which way the panel appears to travel. With the origin in the
    // middle of the card the panel slid about 15px DOWN as the section
    // receded, while the arriving section was sliding UP behind it and its own
    // panel came to rest at the height the old one had just left. Read as one
    // image rather than two, that is a reversal: the map sinks a few pixels,
    // then climbs back. It showed at every hand-over and at any scroll speed,
    // because it is geometry, not timing.
    //
    // Anchored on the panel's top edge the panel does not move at all: the
    // card shrinks and fades around a still image. Measured from layout
    // offsets, which transforms do not affect, and re-measured on refresh
    // because the title wraps to a second line at some widths.
    const anchorOrigin = () => {
      const frame = frameRef.current;
      if (!frame) return;
      let y = 0;
      for (let n = frame; n && n !== section; n = n.offsetParent) y += n.offsetTop;
      section.style.transformOrigin = `50% ${y}px`;
    };
    anchorOrigin();

    const preload = ScrollTrigger.create({
      trigger: section,
      start: 'top bottom+=120%',
      once: true,
      onEnter: () => {
        // Ask for the same candidate the <img> below will pick. A bare `src`
        // always fetched the full-size file, so every screen that shows the
        // 800 px copy downloaded both: 5.7 MB over the ten areas, never shown.
        // srcset and sizes go on before src, or the fetch starts without them.
        [panels.loss, panels.extent].forEach((src) => {
          if (!src) return;
          const im = new Image();
          im.sizes = PANEL_SIZES;
          im.srcset = panelSrcSet(src, PANEL_W);
          im.src = src;
        });
      },
    });

    let promoted = false;
    const st = ScrollTrigger.create({
      // The wrapper, not the section: the section is sticky, so from the
      // moment it sticks its own top stops moving and would report no further
      // progress. The wrapper keeps scrolling the whole way.
      trigger: wrap || section,
      start: lead ? `top top+=${lead}` : 'top top',
      end: () => `+=${window.innerHeight * (dwell + 1)}`,
      // No pin. See the note at the top of this file.
      scrub: true,
      invalidateOnRefresh: true,
      onRefresh: anchorOrigin,
      onUpdate: (self) => {
        const p = self.progress;
        // One crossfade: the loss layer underneath, the 2025 extent growing
        // over it. Loss first on purpose — the reader sees what was taken
        // before seeing what is left, rather than the other way round.
        const toExtentNow = ramp(p, holdLoss, toExtent);
        if (extentRef.current) extentRef.current.style.opacity = toExtentNow;
        // label units: 0 at the first box, 1 at the second
        if (indRef.current) indRef.current.setProgress(toExtentNow);
        // recede as the next section climbs over this one
        const r = ramp(p, recedeFrom, recedeTo);
        // Promote only while this is actually moving. Left on permanently it
        // costs a full-viewport layer per section, ten of them at once.
        const wantsLayer = r > 0;
        if (wantsLayer !== promoted) {
          promoted = wantsLayer;
          section.style.willChange = wantsLayer ? 'transform, opacity' : '';
        }
        section.style.transform = `scale(${1 - 0.08 * r})`;
        section.style.opacity = String(1 - fade * r);
      },
    });

    refreshWhenSettled();
    return () => { st.kill(); preload.kill(); };
  }, [areaId, panels, timings, dwell]);

  // First-level division and country. A sibling of the name rather than a
  // child of it: the title is a column flex, so a sibling becomes its own row
  // — which is exactly the third line this wants to be.
  const place = [adm1, country].filter(Boolean).join(', ');

  return (
    <section className="area-section" ref={sectionRef}>
      <div className="area-section__body">
        <div className="area-section__panel">
          <div className="area-reveal__frame" ref={frameRef}>
            {/* Every area loads on approach, #10 included. All ten were once
                fetched at page load: 5.6 MB of imagery for areas the reader
                had not reached, competing with the intro for a narrow
                connection. #10 then stayed eager as the one the countdown
                opens on, but it sits nine screens down, and its two panels
                were still racing the map library on a phone. The fetch above
                starts 1.2 screens ahead of every section, this one too. */}
            <img
              className="area-reveal__img"
              src={panels.loss}
              srcSet={panelSrcSet(panels.loss, PANEL_W)}
              sizes={PANEL_SIZES}
              alt=""
              loading="lazy"
              decoding="async"
            />
            <img
              className="area-reveal__img"
              ref={extentRef}
              src={panels.extent}
              srcSet={panelSrcSet(panels.extent, PANEL_W)}
              sizes={PANEL_SIZES}
              alt=""
              loading="lazy"
              decoding="async"
              style={{ opacity: 0 }}
            />
            <ScaleBar {...scale} />
            <LocatorGlobe center={locator} />
          </div>
        </div>

        <div className="area-section__card">
          {/* The heading sits in this column rather than across the top of
              the section. Above the map it cost 113px of the section's
              height, and because the section is exactly one viewport tall
              with its content centred, that pushed the map's lower edge off
              the bottom of the frame wherever the host page's header had
              pushed the frame down. Here it costs nothing: the column was
              the shorter of the two. */}
          <h3 className="area-section__title font-lora">
            {rank && <span className="area-section__rank">{rank}</span>}
            <span className="area-section__name">{title || ''}</span>
            {place && <span className="area-section__place">({place})</span>}
          </h3>
          <BeatIndicator
            ref={indRef}
            beats={panelLabels.beats || []}
            note={panelLabels.note}
            idleColor={panelLabels.idleColor}
          />
          {/* A div, not a p: the copy is a lead sentence plus a list of
              figures, and the parser would hoist those straight out of an
              enclosing p. */}
          {description && (
            <div className="area-section__text"
                 dangerouslySetInnerHTML={{ __html: description }} />
          )}
        </div>
      </div>
    </section>
  );
};

export default AreaReveal;
