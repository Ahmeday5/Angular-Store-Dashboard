import { HttpContextToken, HttpInterceptorFn } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { defer, finalize, from, switchMap } from 'rxjs';

/** For slow requests that change nothing, so they do not hold up the others. */
export const SKIP_QUEUE = new HttpContextToken(() => false);

@Injectable({ providedIn: 'root' })
class WriteQueue {
  last = Promise.resolve();
}

/**
 * Sends changes one after the other, in the order they were made. The first one creates the
 * visitor's workspace, and two at once would create two.
 */
export const writeQueueInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.method === 'GET' || req.context.get(SKIP_QUEUE)) return next(req);
  const queue = inject(WriteQueue);
  return defer(() => {
    const turn = queue.last;
    let release: () => void;
    queue.last = new Promise((resolve) => (release = resolve));
    return from(turn).pipe(
      switchMap(() => next(req)),
      // Also when cancelled while waiting: the ones before it still go first.
      finalize(() => void turn.then(() => release())),
    );
  });
};
