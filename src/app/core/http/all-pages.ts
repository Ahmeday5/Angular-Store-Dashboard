import { EMPTY, expand, map, Observable, reduce } from 'rxjs';

/** The most the API gives at once. */
const PAGE_SIZE = 1000;

/** Everything in a paged list, however many requests that takes. */
export function allPages<P extends { total: number }, T>(
  load: (page: number, pageSize: number) => Observable<P>,
  itemsOf: (answer: P) => readonly T[],
): Observable<T[]> {
  return load(1, PAGE_SIZE).pipe(
    expand((answer, index) =>
      (index + 1) * PAGE_SIZE < answer.total ? load(index + 2, PAGE_SIZE) : EMPTY,
    ),
    map(itemsOf),
    reduce((all: T[], items) => [...all, ...items], []),
  );
}
