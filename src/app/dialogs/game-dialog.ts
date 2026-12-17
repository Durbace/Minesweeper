import { Component, input, viewChild, ElementRef } from '@angular/core';

@Component({
  selector: 'app-game-dialog',
  host: { class: 'contents' },
  templateUrl: './game-dialog.html',
})
export class GameDialog {
  readonly kind = input.required<string>();
  readonly heading = input.required<string>();
  readonly description = input.required<string>();
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  open() {
    this.dialog().nativeElement.showModal();
  }
}
