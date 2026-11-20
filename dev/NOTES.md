# Embedding this scrolly in a Mongabay post

`embed-shortcode.txt` holds the shortcode. `shortcode-test.html` is a stand-in
post for checking it, built from the live theme's CSS.

**The brief, as of 20 Nov 2026:** the scrolly is the whole story. The post's
body is the embed and nothing else — no paragraphs above it, none below. That
is what the shortcode and the harness are now built for.

## The public URL

**`https://scrollymap2026isolatedpeoplestop10l.vercel.app`** — confirmed
public on 27 Oct 2026: 200, no SSO redirect, serving the current build.
Vercel truncates the project name for the alias, which is why it ends `top10l`
rather than `top10loss`; the untruncated spelling 404s.

The per-deployment URLs (`…-305bhpj3k.vercel.app` and the rest) all redirect
to `vercel.com/sso-api` and change on every push. **Never put one in a post.**

## What was measured

Checked in `shortcode-test.html`, which reproduces the theme: `html {
box-sizing: border-box }`, `body { overflow-x: hidden }`, the `.container`
1280 px flex wrapper, `.ph--40` padding and the 780 px `.inner` column.

| | desktop 1024 | phone 390 |
|---|---|---|
| frame | 1024 x 768 | 390 x 844 |
| gap left / right | 0 / 0 | 0 / 0 |
| horizontal scrollbar | none | none |
| text column beside it | 780 | 349 |

Sized in `svh`, not `vh` or `dvh`. On a phone `100vh` is the chrome-hidden
height, so the frame would be taller than the screen; `dvh` fits but changes
as the URL bar hides and shows, and each change resizes the frame and makes
the piece re-measure its scroll triggers mid-scroll.

The piece inside measures **37,031 px of scroll at a 768 px viewport — 49.2
screens**. Scrolling past its end chains out into the article as it should:
with the frame's content at its end, one wheel gesture took the parent page
from 0 to its own maximum. The reader cannot get stuck in it.

## Why the whole-story brief makes this work

A browser gives the wheel to whichever scrollable thing sits under the pointer,
so a frame that scrolls internally starts eating the scroll the moment its top
edge passes the cursor — while it is still only half on screen. With an article
running above and below, that is the whole problem with embedding a scrolly:
the story plays in a half-visible frame for all 49 screens.

With the embed as the entire body, it mostly dissolves. There is nothing above
the frame to read, so the reader's first gesture lands on the headline, the
page scrolls the chrome away, and from then on the frame is flush and fills the
screen. Measured in the harness: with 196 px of stand-in chrome above it, one
scroll of 196 px put the frame at top 0, bottom 768, side gaps 0 and 0.

What still cannot be done from a shortcode is the proper fix for the
half-visible case — `pointer-events: none` on the frame until it covers the
viewport, with the frame `position: sticky` inside a taller wrapper so there is
a band of scroll where it engages. That needs CSS and a wrapper element, and
WordPress strips both. Ghost's HTML card would take it; Mongabay's editor will
not.

Scrolling past the end of the piece chains out into the rest of the page as it
should, which is what lets the reader reach the footer: checked, one wheel
gesture took the parent from 0 to its own maximum. It works because these
builds set no `overscroll-behavior` — worth not changing.

## Still to check in a real post

- **The chrome above the post body.** `embed-shortcode.txt` has the one-line
  console snippet that measures it. The harness uses a stand-in 196 px, which
  is a guess — news.mongabay.com cannot be opened from this machine, so the
  real number has to come from a draft post.
- Whether the header is sticky. If it is, the frame wants
  `calc(100svh - <header>)`; if it scrolls away, subtracting leaves a
  permanent strip of white.
- On Windows with classic scrollbars the rightmost ~17 px of a 100vw child is
  clipped by `body { overflow-x: hidden }`. Nothing of this piece's furniture
  sits that close to the right edge, but worth a look in the test post.

## Running the harness

Two local servers, both configured in the GitHub folder's `.claude/launch.json`:

- `isolated-top10-dist` — port 3004, serves `dist/` (the built piece)
- `isolated-top10-embed` — port 3005, serves `dev/`

Then open `http://localhost:3005/shortcode-test.html`. The readout bottom-right
gives window and frame size, the side gaps and whether a horizontal scrollbar
appeared; the red rules sit on the window edges for the bleed to be read
against. For anything needing to script the frame, copy the harness into
`dist/` first so the two are same-origin.
