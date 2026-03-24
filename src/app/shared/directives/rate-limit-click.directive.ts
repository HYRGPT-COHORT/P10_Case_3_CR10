import { Directive, ElementRef, EventEmitter, HostListener, Input, Output, Renderer2 } from '@angular/core';

@Directive({
  selector: '[appRateLimitClick]',
  standalone: true
})
export class RateLimitClickDirective {

   @Input() cooldownMs = 800;
  @Output() rateLimitedClick = new EventEmitter<MouseEvent>();

  private locked = false;
  private timerId: any;

  constructor(private el: ElementRef<HTMLElement>, private renderer: Renderer2) {}

  @HostListener('click', ['$event'])
  handleClick(event: MouseEvent) {
    if (this.locked) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }

    this.locked = true;
    this.setDisabled(true);

    this.rateLimitedClick.emit(event);

    clearTimeout(this.timerId);
    this.timerId = setTimeout(() => {
      this.locked = false;
      this.setDisabled(false);
    }, Math.max(0, Number(this.cooldownMs) || 0));
  }

  private setDisabled(disabled: boolean) {
    const node: any = this.el.nativeElement;
    if ('disabled' in node) {
      this.renderer.setProperty(node, 'disabled', disabled);
    } else if (disabled) {
      this.renderer.setAttribute(this.el.nativeElement, 'aria-disabled', 'true');
      this.renderer.setStyle(this.el.nativeElement, 'pointer-events', 'none');
    } else {
      this.renderer.removeAttribute(this.el.nativeElement, 'aria-disabled');
      this.renderer.removeStyle(this.el.nativeElement, 'pointer-events');
    }
  }

}
