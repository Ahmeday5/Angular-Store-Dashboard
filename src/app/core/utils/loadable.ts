import { signal, Signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import {
  catchError,
  combineLatest,
  distinctUntilChanged,
  map,
  Observable,
  of,
  scan,
  startWith,
  switchMap,
} from 'rxjs';
import { ApiError } from '../models/api-error.model';

export type LoadState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string; notFound: boolean }
  | { status: 'ready'; data: T; /** Newer data is on its way. */ refreshing?: boolean };

export interface Loadable<T> {
  state: Signal<LoadState<T>>;
  reload: () => void;
}

/**
 * Loads data whenever the value of `params` changes, cancelling any request still in flight.
 * With `keepPrevious`, the last data stays in place, marked `refreshing`, until the new data lands.
 * Call it from an injection context, such as a component field.
 */
export function loadable<P, T>(
  params: Signal<P>,
  load: (params: P) => Observable<T>,
  { keepPrevious = false } = {},
): Loadable<T> {
  const attempt = signal(0);

  const params$ = toObservable(params).pipe(
    distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
  );
  const state$ = combineLatest([params$, toObservable(attempt)]).pipe(
    switchMap(([value]) =>
      load(value).pipe(
        map((data): LoadState<T> => ({ status: 'ready', data })),
        catchError((error: unknown) => of(toErrorState(error))),
        startWith<LoadState<T>>({ status: 'loading' }),
      ),
    ),
    scan((previous, next) =>
      keepPrevious && next.status === 'loading' && previous.status === 'ready'
        ? { ...previous, refreshing: true }
        : next,
    ),
  );

  return {
    state: toSignal(state$, { initialValue: { status: 'loading' } }),
    reload: () => attempt.update((n) => n + 1),
  };
}

function toErrorState(error: unknown): LoadState<never> {
  return error instanceof ApiError
    ? { status: 'error', message: error.message, notFound: error.status === 404 }
    : { status: 'error', message: 'Something went wrong. Try again.', notFound: false };
}
