type Callback = () => void;

const callbacks = new WeakMap<Element, Callback>();

// One observer serves every element on the page.
const observer = new IntersectionObserver(
  (entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      callbacks.get(target)?.();
      stopWaiting(target);
    }
  },
  { rootMargin: '0px 0px -6% 0px' },
);

/** Runs `callback` once, the first time the element scrolls into view. */
export function whenVisible(element: Element, callback: Callback): () => void {
  callbacks.set(element, callback);
  observer.observe(element);
  return () => stopWaiting(element);
}

function stopWaiting(element: Element): void {
  callbacks.delete(element);
  observer.unobserve(element);
}
