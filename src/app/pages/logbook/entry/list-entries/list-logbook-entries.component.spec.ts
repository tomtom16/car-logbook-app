import {ComponentFixture, TestBed} from '@angular/core/testing';
import {of} from 'rxjs';
import {ListLogbookEntriesComponent} from './list-logbook-entries.component';
import {ApiService} from '@app/services/api.service';
import {UpdateService} from '@app/services/update.service';
import {LogbookEntry, LogbookEntryResultList, SortDirection} from '@app/api/car-logbook';
import {APP_CONSTANTS} from '@app/app.constants';
import {text} from '../../../../../testing/dom';

describe('ListLogbookEntriesComponent', () => {
    let fixture: ComponentFixture<ListLogbookEntriesComponent>;
    let el: HTMLElement;
    let api: { getLogbookEntriesPaginated: ReturnType<typeof vi.fn> };
    let page: LogbookEntryResultList;

    const trip = (id: string, km: number): LogbookEntry => ({
        id, startDate: '2026-03-17T08:00:00', endDate: '2026-03-17T09:00:00',
        kmStart: 1000, kmEnd: 1000 + km, trip: km, route: 'Vienna - Graz', comment: 'work',
    });

    beforeEach(async () => {
        localStorage.clear();
        localStorage.setItem(APP_CONSTANTS.MISC.CURRENT_VEHICLE_ID, 'v1');
        page = {entries: [trip('e1', 85)], results: 23};
        // answers right away; tests change `page` to control what comes back
        api = {getLogbookEntriesPaginated: vi.fn(() => of(page))};
        vi.spyOn(console, 'log').mockImplementation(() => {});

        await TestBed.configureTestingModule({
            imports: [ListLogbookEntriesComponent],
            providers: [{provide: ApiService, useValue: api}],
        }).compileComponents();
        fixture = TestBed.createComponent(ListLogbookEntriesComponent);
        el = fixture.nativeElement;
        await fixture.whenStable();
    });

    afterEach(() => vi.restoreAllMocks());

    const rows = () => Array.from(el.querySelectorAll('tbody tr'));
    const cells = (row: Element) => Array.from(row.querySelectorAll('td')).map((td) => text(td));

    it('loads the first page of the current vehicle, newest first', () => {
        expect(api.getLogbookEntriesPaginated).toHaveBeenCalledWith('v1', 0, 10, 'date', SortDirection.Desc, undefined);
    });

    it('loads the first page only once when opened', () => {
        expect(api.getLogbookEntriesPaginated).toHaveBeenCalledTimes(1);
    });

    it('shows each trip with formatted dates and distance', () => {
        expect(rows()).toHaveLength(1);
        const [start, end, ...rest] = cells(rows()[0]);
        expect(start).toMatch(/^17\.03\.2026 08:00 [+-]\d{4}$/);
        expect(end).toMatch(/^17\.03\.2026 09:00 [+-]\d{4}$/);
        expect(rest).toEqual(['1000', '1085', '85.0', 'Vienna - Graz', 'work']);
    });

    it('uses the total from the API for paging', () => {
        expect(fixture.componentInstance.total).toBe(23);
    });

    it('requests the matching page when paging', () => {
        fixture.componentInstance.pageChange({first: 20, rows: 10});

        expect(api.getLogbookEntriesPaginated).toHaveBeenLastCalledWith('v1', 2, 10, 'date', SortDirection.Desc, undefined);
    });

    it('reloads when an entry is created or the vehicle changes', () => {
        const updates = TestBed.inject(UpdateService);
        api.getLogbookEntriesPaginated.mockClear();

        updates.triggerNewLogbookEntryCreated({});
        updates.triggerCurrentVehicleIdChanged('v2');

        expect(api.getLogbookEntriesPaginated).toHaveBeenCalledTimes(2);
    });
});
