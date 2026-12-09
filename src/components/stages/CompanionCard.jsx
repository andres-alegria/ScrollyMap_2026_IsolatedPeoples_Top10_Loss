import React from 'react';
import './CompanionCard.css';

/**
 * The hand-off to the companion story, after the last land and before the
 * credits.
 *
 * Copied from the companion piece, which carries the mirror of this card
 * pointing back here, so the two stories hand off to each other. Art on one
 * side, a short block of copy on the other, the whole thing one link.
 *
 * `target="_blank"`, the same as every other outbound link in the piece.
 *
 * It was `_top` first, and the reasoning still holds in the abstract: the
 * piece sits in an iframe in a Mongabay post, a link left at its default
 * would open the companion story inside that frame — a 49-screen scrolly in
 * a window a few hundred pixels tall — and taking over the whole tab is what
 * a link in an article does.
 *
 * The published embed will not allow it. That frame is sandboxed without
 * `allow-top-navigation-by-user-activation`, so the browser refuses the
 * navigation, logs "Unsafe attempt to initiate navigation" to a console no
 * reader has open, and the click does nothing whatever. Popups are permitted
 * in the same frame, which is why the footer's social icons and the Mongabay
 * logo — both `_blank` — have always worked from inside it. So the card opens
 * a tab as they do. `_top` would read better if the embed ever stopped being
 * sandboxed, but that is not ours to decide from inside the frame.
 *
 * Config (chapter keys; everything but title/description reaches this as a
 * stage prop):
 *
 *   href      where it goes
 *   eyebrow   the small label above the headline
 *   heading   the companion story's title
 *   deck      one or two lines on what is in it
 *   meta      the line under the deck
 *   cta       the button's words
 *   art       { ground, alt, pieces: [{ src, left/right, top/bottom, width }] }
 *
 * The art is a collage of the companion story's own intro pieces, placed the
 * way that story places them — percentages of the box, so the arrangement
 * holds as the card reshapes. They are flat halftones carrying that piece's
 * green band, which is also this card's accent: the card is a door into the
 * other piece and is coloured like it, not like this one.
 */
const CompanionCard = ({
  chapter,
  href = '#',
  eyebrow = '',
  heading = '',
  deck = '',
  meta = '',
  cta = '',
  art = {},
}) => {
  const tr = (s) => s || '';

  return (
    <div className="companion">
      <a
        className="companion__card"
        href={href}
        target="_blank"
        rel="noopener"
        // The card is one link, so the art must not be announced twice and
        // the arrow must not be read at all.
        aria-label={`${tr(heading)} — ${tr(cta)}`}
      >
        {Array.isArray(art.pieces) && art.pieces.length > 0 && (
          <div
            className="companion__art"
            style={art.ground ? { backgroundColor: art.ground } : undefined}
            // One picture made of several files: the group carries the
            // description and each piece is marked decorative, so a screen
            // reader hears it once.
            role="img"
            aria-label={art.alt || ''}
          >
            {art.pieces.map((piece, i) => (
              <img
                key={piece.src}
                className="companion__piece"
                src={piece.src}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                style={{
                  left: piece.left,
                  right: piece.right,
                  top: piece.top,
                  bottom: piece.bottom,
                  width: piece.width,
                  zIndex: i,
                }}
              />
            ))}
          </div>
        )}

        <div className="companion__copy">
          {eyebrow && <span className="companion__eyebrow">{tr(eyebrow)}</span>}
          {heading && <h2 className="companion__heading">{tr(heading)}</h2>}
          {deck && <p className="companion__deck">{tr(deck)}</p>}
          {meta && <span className="companion__meta">{tr(meta)}</span>}
          {cta && (
            <span className="companion__go">
              {tr(cta)}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
                   strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h13M12 5l7 7-7 7" />
              </svg>
            </span>
          )}
        </div>
      </a>
      {chapter?.title && chapter.title.trim() ? null : null}
    </div>
  );
};

export default CompanionCard;
