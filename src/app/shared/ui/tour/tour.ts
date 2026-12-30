import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { NumberPipe } from '@core/i18n/format.pipes';

export interface TourStep {
  /** The element to point at is marked `data-tour` with this name. */
  target: string;
  /** Translation keys. */
  title: string;
  body: string;
}

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

const CARD_WIDTH = 320;
/** Enough for the longest step, so the card never leaves the screen. */
const CARD_HEIGHT = 230;
const GAP = 12;

/** Walks through parts of the page, lighting up one at a time. Remove it when `closed` fires. */
@Component({
  selector: 'app-tour',
  imports: [NumberPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tour.html',
  styleUrl: './tour.scss',
  host: { '(window:resize)': 'measure()' },
})
export class Tour {
  readonly steps = input.required<readonly TourStep[]>();
  readonly closed = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly page = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.ownerDocument;

  /** Steps whose element is on screen. A phone hides some of them. */
  protected readonly shown = signal<readonly TourStep[]>([]);
  protected readonly index = signal(0);
  protected readonly step = computed(() => this.shown().at(this.index()));
  protected readonly isLast = computed(() => this.index() === this.shown().length - 1);

  protected readonly box = signal<Box>({ top: 0, left: 0, width: 0, height: 0 });
  /** Under the element when there is room, and over it otherwise. */
  protected readonly card = computed(() => {
    const { top, left, width, height } = this.box();
    const view = this.page.documentElement;
    const below = top + height + GAP;
    const fits = below + CARD_HEIGHT <= view.clientHeight;
    const cardWidth = Math.min(CARD_WIDTH, view.clientWidth - 2 * GAP);
    const middle = left + width / 2 - cardWidth / 2;
    return {
      width: cardWidth,
      top: fits ? below : Math.max(GAP, top - CARD_HEIGHT - GAP),
      left: Math.min(Math.max(GAP, middle), view.clientWidth - cardWidth - GAP),
    };
  });

  constructor() {
    afterNextRender(() => {
      this.shown.set(this.steps().filter(({ target }) => this.find(target)));
      if (this.shown().length === 0) {
        this.closed.emit();
        return;
      }
      this.dialog().nativeElement.showModal();
      this.goTo(0);
    });
  }

  protected goTo(index: number): void {
    if (index >= this.shown().length) {
      this.dialog().nativeElement.close();
      return;
    }
    this.index.set(index);
    const { target } = this.shown()[index];
    this.find(target)?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    this.measure();
  }

  protected measure(): void {
    const step = this.step();
    const element = step && this.find(step.target);
    if (!element) return;
    const { top, left, width, height } = element.getBoundingClientRect();
    this.box.set({ top, left, width, height });
  }

  private find(target: string): HTMLElement | undefined {
    return Array.from(this.page.querySelectorAll<HTMLElement>(`[data-tour=${target}]`)).find(
      (element) =>
        element.checkVisibility({ visibilityProperty: true }) &&
        element.getBoundingClientRect().width > 0,
    );
  }
}
