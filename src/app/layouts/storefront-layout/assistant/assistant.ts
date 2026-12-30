import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { AssistantStore, MAX_LENGTH } from '@domain/assistant/assistant.store';
import { Price } from '@shared/catalog/price/price';
import { ImageFallback } from '@shared/directives/image-fallback';

/** A chat that recommends products, in a corner of every storefront page. */
@Component({
  selector: 'app-assistant',
  imports: [ImageFallback, Price, RouterLink, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './assistant.html',
  styleUrl: './assistant.scss',
  host: { '[class.raised]': 'raised()', '(keydown.escape)': 'close()' },
})
export class Assistant {
  protected readonly chat = inject(AssistantStore);

  /** Leaves room for the bar of compared products on small screens. */
  readonly raised = input(false);

  protected readonly open = signal(false);
  protected readonly maxLength = MAX_LENGTH;
  /** Translation keys. */
  protected readonly ideas = [
    'assistant.ideas.gift',
    'assistant.ideas.skin',
    'assistant.ideas.phone',
  ];

  private readonly log = viewChild<ElementRef<HTMLElement>>('log');
  private readonly field = viewChild<ElementRef<HTMLInputElement>>('field');
  private readonly opener = viewChild.required<ElementRef<HTMLButtonElement>>('opener');

  constructor() {
    afterRenderEffect(() => this.field()?.nativeElement.focus());
    // The latest message stays in view.
    afterRenderEffect(() => {
      this.chat.messages();
      this.chat.waiting();
      this.chat.problem();
      const log = this.log()?.nativeElement;
      log?.scrollTo({ top: log.scrollHeight });
    });
  }

  protected close(): void {
    this.open.set(false);
    this.opener().nativeElement.focus();
  }

  protected ask(event: Event, field: HTMLInputElement): void {
    event.preventDefault();
    if (this.chat.waiting()) return;
    this.chat.ask(field.value);
    field.value = '';
  }
}
