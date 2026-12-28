import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  model,
} from '@angular/core';
import { SIDEBAR_WIDTH, SidebarStore } from '../sidebar.store';

const KEYBOARD_STEP = 16;

/** The sidebar's edge: drag it, use the arrow keys, or double click to collapse and expand. */
@Component({
  selector: 'app-sidebar-resizer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sidebar-resizer.html',
  styleUrl: './sidebar-resizer.scss',
  host: {
    role: 'separator',
    tabindex: '0',
    'aria-orientation': 'vertical',
    'aria-controls': 'admin-sidebar',
    '[attr.aria-label]': 'label()',
    '[attr.title]': 'hint()',
    '[attr.aria-valuemin]': '0',
    '[attr.aria-valuemax]': 'limits.max',
    '[attr.aria-valuenow]': 'state.collapsed() ? 0 : state.width()',
    '[class.dragging]': 'dragging()',
    '(pointerdown)': 'start($event)',
    '(pointermove)': 'move($event)',
    '(lostpointercapture)': 'finish()',
    '(dblclick)': 'state.toggle()',
    '(keydown)': 'useKeyboard($event)',
  },
})
export class SidebarResizer {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly state = inject(SidebarStore);
  protected readonly limits = SIDEBAR_WIDTH;

  readonly label = input.required<string>();
  readonly hint = input.required<string>();
  /** The element being resized. */
  readonly sidebar = input.required<HTMLElement>();
  readonly dragging = model(false);

  /** Distance from the pointer to the edge, so the edge does not jump when the drag starts. */
  private grabOffset = 0;

  protected start(event: PointerEvent): void {
    if (event.button !== 0) return;
    this.element.setPointerCapture(event.pointerId);
    this.grabOffset = this.sidebar().offsetWidth - this.distanceFromStart(event);
    this.dragging.set(true);
  }

  protected move(event: PointerEvent): void {
    if (this.dragging()) this.state.resizeTo(this.distanceFromStart(event) + this.grabOffset);
  }

  protected finish(): void {
    this.dragging.set(false);
    this.state.save();
  }

  protected useKeyboard(event: KeyboardEvent): void {
    const wider = this.isRightToLeft() ? 'ArrowLeft' : 'ArrowRight';
    const narrower = this.isRightToLeft() ? 'ArrowRight' : 'ArrowLeft';
    const { collapsed, width } = this.state;

    switch (event.key) {
      case wider:
        this.state.resizeTo(collapsed() ? SIDEBAR_WIDTH.min : width() + KEYBOARD_STEP);
        break;
      case narrower:
        // One more step at the narrowest width collapses it.
        this.state.resizeTo(
          collapsed() || width() === SIDEBAR_WIDTH.min ? 0 : width() - KEYBOARD_STEP,
        );
        break;
      case 'Home':
        this.state.resizeTo(0);
        break;
      case 'End':
        this.state.resizeTo(SIDEBAR_WIDTH.max);
        break;
      case 'Enter':
        this.state.toggle();
        break;
      default:
        return;
    }
    event.preventDefault();
    this.state.save();
  }

  private distanceFromStart({ clientX }: PointerEvent): number {
    const { left, right } = this.sidebar().getBoundingClientRect();
    return this.isRightToLeft() ? right - clientX : clientX - left;
  }

  private isRightToLeft(): boolean {
    return getComputedStyle(this.element).direction === 'rtl';
  }
}
