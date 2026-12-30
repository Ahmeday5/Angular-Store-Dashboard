import { HttpClient, HttpContext } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { AssistantReply, ProductSummary } from '@contract/api';
import { API_URL } from '@core/config/api';
import { messageKeyOf } from '@core/http/api-error';
import { SKIP_QUEUE } from '@core/http/write-queue.interceptor';

export interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  /** Products the assistant recommends. */
  products: readonly ProductSummary[];
}

/** The server takes no more than this. */
const MAX_MESSAGES = 8;
export const MAX_LENGTH = 500;

/** The conversation with the shopping assistant. It lasts until the page is closed. */
@Injectable({ providedIn: 'root' })
export class AssistantStore {
  private readonly http = inject(HttpClient);
  private readonly list = signal<readonly ChatMessage[]>([]);
  private nextId = 0;

  readonly messages = this.list.asReadonly();
  readonly waiting = signal(false);
  /** Translation key. The last question can be sent again. */
  readonly problem = signal('');
  readonly isEmpty = computed(() => this.list().length === 0);

  ask(question: string): void {
    const content = question.trim().slice(0, MAX_LENGTH);
    if (!content || this.waiting()) return;
    // A question that was never answered is replaced by the new one.
    if (this.list().at(-1)?.role === 'user') this.list.update((messages) => messages.slice(0, -1));
    this.add({ role: 'user', content, products: [] });
    this.send();
  }

  send(): void {
    this.waiting.set(true);
    this.problem.set('');
    const messages = this.list()
      .slice(-MAX_MESSAGES)
      .map(({ role, content }) => ({ role, content: content.slice(0, MAX_LENGTH) }));
    // Slow, and changes nothing, so the cart does not wait for it.
    const context = new HttpContext().set(SKIP_QUEUE, true);
    this.http.post<AssistantReply>(`${API_URL}/assistant`, { messages }, { context }).subscribe({
      next: ({ reply, products }) => {
        this.waiting.set(false);
        this.add({ role: 'assistant', content: reply, products });
      },
      error: (error: unknown) => {
        this.waiting.set(false);
        this.problem.set(messageKeyOf(error));
      },
    });
  }

  private add(message: Omit<ChatMessage, 'id'>): void {
    this.list.update((messages) => [...messages, { ...message, id: this.nextId++ }]);
  }
}
