import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { SubjectService } from './subject.service';

describe('SubjectService', () => {
  const url = new URL('/api/subjects', environment.apiUrl).href;
  const subject = { id: 7, name: 'Mathe' };
  let service: SubjectService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(SubjectService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads all subjects', async () => {
    const result = firstValueFrom(service.getAll());
    http.expectOne({ method: 'GET', url }).flush([subject]);
    expect(await result).toEqual([subject]);
  });

  it('posts just the name and returns the assigned ID', async () => {
    const result = firstValueFrom(service.create({ name: 'Mathe' }));
    const request = http.expectOne({ method: 'POST', url });
    expect(request.request.body).toEqual({ name: 'Mathe' });
    request.flush(subject);
    expect(await result).toEqual(subject);
  });

  it('updates the subject at its own URL', async () => {
    const result = firstValueFrom(service.update(7, { name: 'Sport' }));
    const request = http.expectOne({ method: 'PUT', url: url + '/7' });
    expect(request.request.body).toEqual({ name: 'Sport' });
    request.flush({ id: 7, name: 'Sport' });
    expect(await result).toEqual({ id: 7, name: 'Sport' });
  });

  it('deletes a subject without a request body', async () => {
    const result = firstValueFrom(service.delete(7));
    const request = http.expectOne({ method: 'DELETE', url: url + '/7' });
    expect(request.request.body).toBeNull();
    request.flush(null, { status: 204, statusText: 'No Content' });
    await result;
  });
});
