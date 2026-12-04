import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { VERSION_APPLICATION } from './version';

/** Versions affichées dans Compte et en bas des pages légales (H2) : celle du front et celle de l'API. */
@Injectable({ providedIn: 'root' })
export class VersionService {
  private readonly http = inject(HttpClient);
  private demande = false;

  readonly application = VERSION_APPLICATION;
  /** Version de l'API (GET /version, publique) ; null tant qu'elle n'est pas connue ou si l'API ne répond pas. */
  readonly serveur = signal<string | null>(null);

  /** Lit la version de l'API une seule fois par session. */
  charger(): void {
    if (this.demande) return;
    this.demande = true;
    this.http.get<{ version: string }>(`${environment.apiUrl}/version`).subscribe({
      next: r => this.serveur.set(typeof r?.version === 'string' ? r.version.slice(0, 20) : null),
      error: () => { this.demande = false; },
    });
  }
}
