import {ComponentFixture, TestBed} from '@angular/core/testing';
import {LogbookentryComponent} from './logbookentry.component';
import {LogbookEntry} from '@app/api/car-logbook';
import {rowValue} from '../../../../testing/dom';

describe('LogbookentryComponent', () => {
    let fixture: ComponentFixture<LogbookentryComponent>;
    let el: HTMLElement;

    async function render(data: LogbookEntry) {
        fixture.componentRef.setInput('data', data);
        await fixture.whenStable();
    }

    beforeEach(async () => {
        await TestBed.configureTestingModule({imports: [LogbookentryComponent]}).compileComponents();
        fixture = TestBed.createComponent(LogbookentryComponent);
        el = fixture.nativeElement;
    });

    it('lays itself out as a grid column', () => {
        expect(el.classList).toContain('col-12');
        expect(el.classList).toContain('xl:col-4');
    });

    it('shows mileage, trip, route and comment', async () => {
        await render({kmStart: 12000, kmEnd: 12085, trip: 85, route: 'Vienna - Graz', comment: 'business'});

        expect(rowValue(el, 'Mileage start:')).toBe('12000');
        expect(rowValue(el, 'Mileage end:')).toBe('12085');
        expect(rowValue(el, 'Trip:')).toBe('85');
        expect(rowValue(el, 'Route:')).toBe('Vienna - Graz');
        expect(rowValue(el, 'Comment:')).toBe('business');
    });

    it('formats start and end dates as dd.MM.yyyy HH:mm with the UTC offset', async () => {
        // no time zone in the input → local time, so the clock time is the same everywhere
        await render({startDate: '2026-03-17T08:15:00', endDate: '2026-03-17T09:40:00'});

        expect(rowValue(el, 'From date:')).toMatch(/^17\.03\.2026 08:15 [+-]\d{4}$/);
        expect(rowValue(el, 'To date:')).toMatch(/^17\.03\.2026 09:40 [+-]\d{4}$/);
    });

    it('renders empty cells when the entry has no data', async () => {
        await render({});

        expect(rowValue(el, 'Trip:')).toBe('');
        expect(rowValue(el, 'From date:')).toBe('');
    });

    it('links to the logbook', () => {
        expect(el.querySelector('a')?.getAttribute('href')).toBe('/logbook');
    });
});
