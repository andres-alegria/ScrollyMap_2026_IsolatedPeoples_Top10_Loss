import React, { useRef } from 'react';
import cx from 'classnames';
import './chapter.scss';
import { Waypoint } from 'react-waypoint';
import LegendIcon from '../icons/legend-icon';
import { STAGES } from "../stages/stage-registry";


  
// Resolve legend entry from a live Mapbox layer if `fromLayer` is provided
const resolveLegendItem = (l) => {
  const map = typeof window !== 'undefined' ? window.__MAP__ : undefined;
  if (!map || !l?.fromLayer) return l;

  const layer = map.getLayer(l.fromLayer);
  if (!layer) return l;

  const get = (prop) => {
    try { return map.getPaintProperty(l.fromLayer, prop); } catch { return undefined; }
  };

  if (layer.type === 'line') {
    return {
      ...l,
      symbol: 'line',
      color: get('line-color') ?? l.color ?? '#000',
      width: get('line-width') ?? l.width ?? 3,
      dasharray: get('line-dasharray') ?? l.dasharray,
    };
  }
  if (layer.type === 'fill') {
    return {
      ...l,
      symbol: 'fill',
      color: get('fill-color') ?? l.color ?? '#000',
      border: get('fill-outline-color') ?? l.border,
    };
  }
  if (layer.type === 'circle') {
    return {
      ...l,
      symbol: 'circle',
      color: get('circle-color') ?? l.color ?? '#000',
      width: get('circle-radius') ?? l.width ?? 6,
    };
  }
  return l;
};

const getPatternStyles = (l) => {
  if (!l.pattern) return { backgroundColor: l.color };

  // Allow both object or flat fields
  const p = typeof l.pattern === 'object' ? l.pattern : {};
  const angle     = p.angle     ?? l.patternAngle     ?? 45; // deg
  const thickness = p.thickness ?? l.patternThickness ?? 3;  // px
  const gap       = p.gap       ?? l.patternGap       ?? 6;  // px
  const bg        = p.bg        ?? l.patternBg        ?? 'transparent'; // <- background color
  const t = Math.max(1, Number(thickness));
  const g = Math.max(1, Number(gap));

  return {
    // base fill under the stripes
    backgroundColor: bg,
    // stripes on top
    backgroundImage: `repeating-linear-gradient(${angle}deg, ${l.color} 0 ${t}px, transparent ${t}px ${t+g}px)`,
  };
};

const ALIGNMENTS = {
  left: 'w-full lg:w-1/3 m-left-chapter',
  fully: 'w-full lg:w-1/2 mx-auto',
  right: 'w-full lg:w-1/3 self-end m-right-chapter',
};

function Chapter({
  id,
  theme,
  type,
  stage,
  rank,
  title,
  homeTo,
  image,
  images,
  description,
  content,
  html,
  currentChapterId,
  legend,
  sources,
  card,
  displayText,
  globeOnly,
  alignment,
  setCurrentChapter,
  setCurrentAction,
  pinned,
  ...stageProps
}) {

 const isStage = type === "stage" && stage;
const StageComponent = isStage ? STAGES[stage] : null;
 



  const stepClasses = cx(
    isStage
      ? "step w-full opacity-100"
      // card chapters sit over the globe: wider measure, and no inactive fade,
      // which would show the globe straight through the card
      : cx("step", card ? "step--card w-full" : "max-w-md opacity-50"),
    isStage && "step-stage",
    stageProps?.tight && "step--tight",
    displayText && "step--display",
    globeOnly && "step--globe-only"
  );
  const classList = id === currentChapterId ? `${stepClasses} active` : stepClasses;
  const renderImage = (img) => (
    <figure key={img.src} className="relative">
      <img
        key={img.src}
        src={img.src}
        alt={img.alt || img.title || ''}
        className="image w-full aspect-square object-cover"
      />
      {img.title && (
        <figcaption
          className={
            'absolute top-0 mt-1 p-1 flex uppercase tracking-wider bg-black bg-opacity-50 text-white text-xs'
          }
        >
          <div className="flex mr-1">{img.title}</div>-
          <div className="font-bold ml-1">{img.author}</div>
        </figcaption>
      )}
    </figure>
  );

 const renderLegend = (legend, sources) => (
  <div className="text-base leading-6">
    {(legend ?? []).map((raw) => {
      const l = resolveLegendItem(raw);
      return (
        <div key={l.title} className="flex items-center gap-4 mb-4">
          {l.icon ? (
            <LegendIcon icon={l.icon} />
          ) : l.symbol === 'line' ? (
            <svg width="28" height="16" aria-hidden="true" style={{ marginRight: 16 }} role="img" aria-label={l.title}>
              <line
                x1="0" y1="8" x2="28" y2="8"
                stroke={l.color}
                strokeWidth={l.width ?? 3}
                strokeDasharray={Array.isArray(l.dasharray) ? l.dasharray.join(' ') : undefined}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          ) : (
            <span
              className="legendItem w-8 h-8 mr-4"
              style={{
                ...getPatternStyles(l),
                border: l.border ? `solid 2px ${l.border}` : 'none',
              }}
            />
          )}
          <span>{l.title}</span>
        </div>
      );
    })}
    {sources && <div className="ml-12">Sources: {sources}</div>}
  </div>
);

  const onEnter = () => {
    setCurrentChapter(id);
    setCurrentAction('enter');
  };
  const onLeave = () => {
    setCurrentChapter(id);
    setCurrentAction('leave');
  };

  const chapterRef = useRef(null);
  const chapterHeight = chapterRef.current?.offsetHeight;
  // Add some marging to the chapter if it's too small so it works correctly with the scrolling
  //
  // Not for card chapters: this is measured from a ref, so it is empty on the
  // first render and only becomes 'my-40' once a re-render has happened —
  // moving the card 160px down mid-session. Those chapters drive the globe's
  // timing, which cannot be tuned against a position that shifts. They carry
  // their own band padding and sit in a 120vh step, so they don't need it.
  //
  // A globe-only chapter is empty, so it is always short: it takes the margin
  // from the first draw. Left to the measurement it got it one draw late, at
  // the reader's first scroll, and everything below it then moved down 160px
  // under scroll positions that had already been measured. Which positions
  // were measured before and which after depended on whether the map had
  // loaded yet, so fast and slow connections saw two different timings.
  const extraHeight = !card && (globeOnly || (chapterHeight && chapterHeight < 400)) ? 'my-40' : '';

  return (
  <div id={id} className={cx(classList, isStage || card ? "w-full" : ALIGNMENTS[alignment])}>
      <Waypoint
        onEnter={onEnter}
        onLeave={onLeave}
        topOffset="-20%"
        bottomOffset="40%"
      />
      
      {isStage && StageComponent ? (
<div className={cx("stage-chapter w-full", theme)}>
<StageComponent
  chapter={{ id, rank, title, homeTo, description, content, html, legend }}
  image={image}
  {...stageProps}
/>
  </div>
) : (
  <div
    ref={chapterRef}
    className={cx(
      theme,
      card ? "chapter-card" : "rounded-lg p-6 space-y-4",
      pinned && "lg:sticky lg:top-[10vh] z-10",
      extraHeight
    )}
  >
    <div className={cx(card && "chapter-card__inner space-y-4",
                       displayText && "chapter-card__inner--display")}>
      {/* existing normal chapter rendering stays exactly as-is */}
      {images && images.filter((i) => i.position === "top").map((i) => renderImage(i))}
      {/* Chapters with no heading set title to a single space, because the copy
          used to render only inside this block. Keyed off either now, so a
          blank title no longer has to be faked — and no longer leaves an empty
          h3 taking up its line-height and padding, which pushed the copy off
          centre in the chapters that centre it. */}
      {(title || description) && (
        <div className="text-base leading-6">
          {title && title.trim() && <h3 className="font-lora text-2xl leading-8 pb-4">{title}</h3>}
          {/* A div, not a p: the intro copy is several paragraphs and the
              parser would hoist a nested <p> straight out of an enclosing one,
              breaking the block apart. */}
          {description && (
            <div
              className="chapter-copy text-base leading-6"
              dangerouslySetInnerHTML={{ __html: description }}
            />
          )}
        </div>
      )}
      {legend && renderLegend(legend, sources)}
      {image && renderImage({ src: image })}
      {images && images.filter((i) => i.position === "bottom").map((i) => renderImage(i))}
    </div>
  </div>
)}

    </div>
  );
}

export default Chapter;
