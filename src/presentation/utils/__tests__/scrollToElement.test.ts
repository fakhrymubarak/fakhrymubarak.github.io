import { scrollToElement } from '../scrollToElement';

describe('scrollToElement', () => {
  const originalResizeObserver = global.ResizeObserver;
  let growPage: () => void;

  const createTarget = () => {
    const element = document.createElement('section');
    element.scrollIntoView = jest.fn();
    return element;
  };

  beforeEach(() => {
    jest.useFakeTimers();
    const callbacks = new Set<() => void>();
    growPage = () => callbacks.forEach(callback => callback());
    global.ResizeObserver = class {
      constructor(private callback: () => void) {}
      observe() {
        callbacks.add(this.callback);
      }
      disconnect() {
        callbacks.delete(this.callback);
      }
      unobserve() {}
    } as unknown as typeof ResizeObserver;
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    global.ResizeObserver = originalResizeObserver;
  });

  it('scrolls again when the page height changes', () => {
    const target = createTarget();
    scrollToElement(target);
    expect(target.scrollIntoView).toHaveBeenCalledTimes(1);

    growPage();
    expect(target.scrollIntoView).toHaveBeenCalledTimes(2);
  });

  it.each(['wheel', 'touchstart', 'pointerdown', 'keydown'])(
    'stops following the target on %s',
    type => {
      const target = createTarget();
      scrollToElement(target);

      window.dispatchEvent(new Event(type));
      growPage();
      expect(target.scrollIntoView).toHaveBeenCalledTimes(1);
    }
  );

  it('stops following the target after five seconds', () => {
    const target = createTarget();
    scrollToElement(target);

    jest.advanceTimersByTime(5000);
    growPage();
    expect(target.scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it('only follows the latest target', () => {
    const first = createTarget();
    const second = createTarget();
    scrollToElement(first);
    scrollToElement(second);

    growPage();
    expect(first.scrollIntoView).toHaveBeenCalledTimes(1);
    expect(second.scrollIntoView).toHaveBeenCalledTimes(2);
  });
});
