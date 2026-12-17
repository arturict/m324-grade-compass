import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { environment } from '../../environments/environment';
import { Subjects } from './subjects';

describe('Subjects', () => {
  const url = new URL('/api/subjects', environment.apiUrl).href;
  const maths = { id: 7, name: 'Mathe' };
  let http: HttpTestingController;
  let fixture: ComponentFixture<Subjects>;
  let page: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Subjects],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Subjects);
    page = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    http.verify();
  });

  async function load(subjects = [maths]) {
    http.expectOne({ method: 'GET', url }).flush(subjects);
    await fixture.whenStable();
  }

  function button(label: string) {
    const match = Array.from(page.querySelectorAll('button')).find(
      (element) => element.textContent.trim() === label,
    );
    if (!match) throw new Error('Missing button: ' + label);
    return match;
  }

  async function enterName(name: 'newName' | 'editName', value: string) {
    const input = page.querySelector<HTMLInputElement>(`input[name="${name}"]`);
    if (!input) throw new Error('Missing input: ' + name);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    return input;
  }

  it('rejects blank names, trims the new name and refreshes the list', async () => {
    await load([]);
    expect(page.textContent).toContain('Noch keine Fächer');
    await enterName('newName', '   ');
    expect(button('Hinzufügen').disabled).toBe(true);

    const input = await enterName('newName', '  Mathe  ');
    button('Hinzufügen').click();
    const request = http.expectOne({ method: 'POST', url });
    expect(request.request.body).toEqual({ name: 'Mathe' });
    request.flush(maths);
    await load();
    expect(input.value).toBe('');
    expect(page.querySelector('li .name')?.textContent).toBe('Mathe');
  });

  it('saves a renamed subject and closes the editor', async () => {
    await load();
    button('Bearbeiten').click();
    await fixture.whenStable();
    await enterName('editName', '  Sport ');
    button('Speichern').click();
    const request = http.expectOne({ method: 'PUT', url: url + '/7' });
    expect(request.request.body).toEqual({ name: 'Sport' });
    const renamed = { id: 7, name: 'Sport' };
    request.flush(renamed);
    await load([renamed]);
    expect(page.querySelector('input[name="editName"]')).toBeNull();
    expect(page.querySelector('li .name')?.textContent).toBe('Sport');
  });

  it('discards an edit without sending a request', async () => {
    await load();
    button('Bearbeiten').click();
    await fixture.whenStable();
    await enterName('editName', 'Sport');
    button('Abbrechen').click();
    await fixture.whenStable();
    expect(page.querySelector('li .name')?.textContent).toBe('Mathe');
  });

  it('only deletes a subject after confirmation', async () => {
    await load();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    button('Löschen').click();
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('Mathe'));
    http.expectNone({ method: 'DELETE', url: url + '/7' });

    button('Löschen').click();
    http.expectOne({ method: 'DELETE', url: url + '/7' }).flush(null);
    await load([]);
    expect(page.querySelector('li')).toBeNull();
  });

  it('shows a duplicate-name error and keeps the input for correction', async () => {
    await load();
    const input = await enterName('newName', 'Mathe');
    button('Hinzufügen').click();
    http.expectOne({ method: 'POST', url }).flush(null, { status: 409, statusText: 'Conflict' });
    await fixture.whenStable();
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('existiert bereits');
    expect(input.value).toBe('Mathe');
  });
});
