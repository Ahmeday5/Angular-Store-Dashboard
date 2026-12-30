import { Injectable, signal, Signal, WritableSignal } from '@angular/core';
import { filter, map, Observable, Subject } from 'rxjs';

export type DataTopic = 'cart' | 'catalog' | 'coupons' | 'orders' | 'session' | 'wishlist';

interface Message {
  topic: DataTopic;
  detail?: unknown;
}

/** Tells everything on screen that saved data has changed, in this tab and in the other ones. */
@Injectable({ providedIn: 'root' })
export class DataChanges {
  private readonly versions = new Map<DataTopic, WritableSignal<number>>();
  private readonly received = new Subject<Message>();
  private readonly channel =
    typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('halden');

  constructor() {
    this.channel?.addEventListener('message', ({ data }: MessageEvent<Message>) => {
      this.raise(data.topic);
      this.received.next(data);
    });
  }

  /** Goes up with every change. Use it as a parameter of `loadable` to load again. */
  version(topic: DataTopic): Signal<number> {
    return this.counter(topic).asReadonly();
  }

  announce(topic: DataTopic, detail?: unknown): void {
    this.raise(topic);
    this.channel?.postMessage({ topic, detail } satisfies Message);
  }

  fromOtherTabs(topic: DataTopic): Observable<unknown> {
    return this.received.pipe(
      filter((message) => message.topic === topic),
      map(({ detail }) => detail),
    );
  }

  private raise(topic: DataTopic): void {
    this.counter(topic).update((version) => version + 1);
  }

  private counter(topic: DataTopic): WritableSignal<number> {
    let counter = this.versions.get(topic);
    if (!counter) this.versions.set(topic, (counter = signal(0)));
    return counter;
  }
}
