import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { VersionService } from '../../core/version/version.service';

/** « Version : application v0.1.3 · serveur v0.1.2 » (H2), en bas de Compte et des pages légales. */
@Component({
  selector: 'kp-versions',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="kp-versions">
      Version : application {{ versions.application }}@if (versions.serveur(); as serveur) { · serveur {{ serveur }}}
    </p>
  `,
  styles: [`
    .kp-versions { margin: 12px 0 0; text-align: center; color: var(--kp-text-muted); font-size: 13px; }
  `],
})
export class VersionsComponent implements OnInit {
  protected readonly versions = inject(VersionService);

  ngOnInit(): void {
    this.versions.charger();
  }
}
