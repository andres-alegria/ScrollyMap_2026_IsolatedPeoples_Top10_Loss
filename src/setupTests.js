import '@testing-library/jest-dom/vitest';

// jsdom doesn't implement matchMedia, but GSAP's ScrollTrigger calls it at
// module-registration time (see the stage components) and the intro collage
// reads it on first render — stub it so neither crashes in tests.
if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  });
}
