import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-icon-user-link',
  standalone: true,
  imports: [],
  templateUrl: './icon-user-link.component.html',
  styleUrl: './icon-user-link.component.scss',
})
export class IconUserLinkComponent {
  @Input() color: string = '#292D32';
  @Input() size: string = '24px';
}
