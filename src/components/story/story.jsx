import React from 'react';
import cx from 'classnames';
import Chapter from '../chapter/chapter';
import Credits from '../credits/credits';
import SocialIcons from '../social-icons/social-icons';
import Logos from '../logos/logos';
import AreaMenu from '../area-menu/area-menu';
import './story.scss';

const Story = ({ title, subtitle, byline, theme, chapters, alignment, currentChapterId, footer, credits, social, logos, hasIntro, setCurrentChapter, setCurrentAction, panelLabels }) => {

  return (
    <div id="story" className={cx({ "withIntro": hasIntro })}>
      {title && (
        <div id="header" className={theme}>
          <h1>{title}</h1>
          {subtitle && <h2>{subtitle}</h2>}
          {byline && <p>{byline}</p>}
        </div>
      )}
      {/* NOT a flex container: ScrollTrigger pins insert a pin-spacer, and as a
          flex item that spacer makes the container re-solve its layout every time
          a pin engages or releases - which shows up as the panel snapping.
          Block stacking gives the same result without that. */}
      {/* Full width, not 90%: every chapter inside either centres its own
          content or caps its own measure, so the outer inset only stopped
          full-bleed chapters from reaching the edge of the screen. */}
      {/* Jump bar for the ranked areas, in config order (#10 first). Fixed
          positioning, so where it sits in the DOM only affects stacking. */}
      <AreaMenu
        items={(chapters || [])
          .filter((c) => c.areaId && c.id)
          .map((c) => ({ id: c.id, rank: c.rank, title: c.title,
                         menuName: c.menuName, country: c.country }))}
        showAfter="chapter 06"
        hideAt="chapter 07"
        // Arrives and withdraws 160px of scroll before those two edges. That
        // is the timing the bar was tuned with; see the note on the 160px
        // lead above globeWindows in config.js.
        lead={160}                               // adjust the bar's lead here
      />

      <div id="features" className="w-full block">
        {chapters.map((chapter) => (
          <Chapter
            key={chapter.id}
            theme={theme}
            {...chapter}
            panelLabels={panelLabels}
            currentChapterId={currentChapterId}
            setCurrentChapter={setCurrentChapter}
            setCurrentAction={setCurrentAction}
          />
        ))}
      </div>
      <Credits credits={credits} />
      {/* Credits moved into their own section above; the footer is now just the
          dark strip the fixed logo sits on, so it renders whether or not there
          is any text left to put in it. */}
      <div id="footer" className={`footer-${theme} p-4 pb-16 w-full text-center text-base`}>
        {footer && <p>{footer}</p>}
        <div className="footer__row">
          <SocialIcons social={social} className="social-icons--footer" />
          <Logos logos={logos} inline />
        </div>
      </div>
    </div>
  );
}

export default Story;