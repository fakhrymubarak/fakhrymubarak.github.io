const FOLLOW_MS = 5000;
const USER_INPUT = ['wheel', 'touchstart', 'pointerdown', 'keydown'];

let stopFollowing = () => {};

/**
 * Smooth-scrolls to an element and re-aims while the page height changes:
 * `content-visibility` placeholders and late articles grow above the target,
 * but the browser fixes the destination when the scroll starts.
 */
export const scrollToElement = (element: Element): void => {
  stopFollowing();

  const aim = () => element.scrollIntoView({ behavior: 'smooth' });
  const observer = new ResizeObserver(aim);
  const stop = () => {
    observer.disconnect();
    clearTimeout(timer);
    USER_INPUT.forEach(type => window.removeEventListener(type, stop));
  };
  const timer = setTimeout(stop, FOLLOW_MS);
  stopFollowing = stop;

  // Never pull visitors back once they scroll or click themselves.
  USER_INPUT.forEach(type =>
    window.addEventListener(type, stop, { passive: true })
  );
  observer.observe(document.body);
  aim();
};
