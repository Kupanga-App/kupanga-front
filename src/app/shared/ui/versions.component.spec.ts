import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../environments/environment';
import { VersionsComponent } from './versions.component';

describe('VersionsComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [VersionsComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('affiche la version du front puis celle de l’API', () => {
    const fixture = TestBed.createComponent(VersionsComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('application dev');
    expect(fixture.nativeElement.textContent).not.toContain('serveur');

    http.expectOne(`${environment.apiUrl}/version`).flush({ version: 'v0.1.2' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('serveur v0.1.2');
  });

  it('n’affiche que la version du front si l’API ne répond pas', () => {
    const fixture = TestBed.createComponent(VersionsComponent);
    fixture.detectChanges();
    http.expectOne(`${environment.apiUrl}/version`).flush('', { status: 503, statusText: 'Indisponible' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('application dev');
    expect(fixture.nativeElement.textContent).not.toContain('serveur');
  });
});
