import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { environment } from '../../environments/environment';
import { Grade } from './grade.model';
import { Grades } from './grades';

describe('Grades', () => {
  const subjectsUrl = new URL('/api/subjects', environment.apiUrl).href;
  const gradesUrl = new URL('/api/grades', environment.apiUrl).href;
  const subjects = [
    { id: 7, name: 'Mathe' },
    { id: 9, name: 'Sport' },
  ];
  let fixture: ComponentFixture<Grades>;
  let page: HTMLElement;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Grades],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Grades);
    page = fixture.nativeElement;
  });

  afterEach(() => http.verify());

  async function load(grades: Grade[] = [], availableSubjects = subjects) {
    fixture.detectChanges();
    http.expectOne({ method: 'GET', url: subjectsUrl }).flush(availableSubjects);
    http.expectOne({ method: 'GET', url: gradesUrl }).flush(grades);
    await fixture.whenStable();
  }

  async function enterGrade(value: string) {
    const input = page.querySelector('input');
    const submit = page.querySelector('button');
    if (!input || !submit) throw new Error('Missing grade form');
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    return { input, submit };
  }

  it('links to subject creation instead of showing a form without subjects', async () => {
    await load([], []);
    expect(page.querySelector('form')).toBeNull();
    expect(page.querySelector('a[href="/subjects"]')).toBeTruthy();
  });

  it('groups grades by subject and marks failing grades', async () => {
    await load([
      { id: 1, subjectId: 7, value: 3 },
      { id: 2, subjectId: 7, value: 5 },
    ]);
    const [maths, sport] = page.querySelectorAll('section');
    expect(maths.querySelector('.avg')?.textContent).toContain('4.00');
    expect(maths.querySelector('li.fail')?.textContent).toBe('3.0');
    expect(sport.textContent).toContain('Noch keine Note erfasst');
  });

  it('enables submission only for grades between 1 and 6 inclusive', async () => {
    await load();
    for (const value of ['', '0.99', '6.01']) {
      expect((await enterGrade(value)).submit.disabled).toBe(true);
    }
    for (const value of ['1', '6']) {
      expect((await enterGrade(value)).submit.disabled).toBe(false);
    }
  });

  it('preselects the linked subject, saves the grade and refreshes the list', async () => {
    await TestBed.inject(Router).navigateByUrl('/?subject=9');
    await load();
    const { input, submit } = await enterGrade('5.5');
    submit.click();
    const request = http.expectOne({ method: 'POST', url: gradesUrl });
    expect(request.request.body).toEqual({ subjectId: 9, value: 5.5 });
    const saved = { id: 1, subjectId: 9, value: 5.5 };
    request.flush(saved);
    http.expectOne({ method: 'GET', url: gradesUrl }).flush([saved]);
    await fixture.whenStable();
    expect(input.value).toBe('');
    expect(submit.disabled).toBe(true);
    expect(page.querySelectorAll('section')[1].querySelector('li')?.textContent).toBe('5.5');
  });

  it('falls back to the first subject and preserves a failed submission for retry', async () => {
    await TestBed.inject(Router).navigateByUrl('/?subject=99');
    await load();
    const { input, submit } = await enterGrade('4');
    submit.click();
    const request = http.expectOne({ method: 'POST', url: gradesUrl });
    expect(request.request.body).toEqual({ subjectId: 7, value: 4 });
    request.flush(null, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('nicht gespeichert');
    expect(input.value).toBe('4');
    expect(submit.disabled).toBe(false);

    submit.click();
    const saved = { id: 2, subjectId: 7, value: 4 };
    http.expectOne({ method: 'POST', url: gradesUrl }).flush(saved);
    http.expectOne({ method: 'GET', url: gradesUrl }).flush([saved]);
    await fixture.whenStable();
    expect(page.querySelector('[role="alert"]')).toBeNull();
    expect(input.value).toBe('');
  });
});
