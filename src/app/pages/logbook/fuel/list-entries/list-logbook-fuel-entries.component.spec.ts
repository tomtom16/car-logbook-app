import {ComponentFixture, TestBed} from '@angular/core/testing';
import {Observable, of} from 'rxjs';
import {ListLogbookFuelEntriesComponent} from './list-logbook-fuel-entries.component';
import {ApiService} from '@app/services/api.service';
import {UpdateService} from '@app/services/update.service';
import {LogbookFuelEntry, LogbookFuelEntryResultList, SortDirection} from '@app/api/car-logbook';
import {APP_CONSTANTS} from '@app/app.constants';
import {Pending} from '../../../../../testing/mocks';
import {text} from '../../../../../testing/dom';

describe('ListLogbookFuelEntriesComponent', () => {
    let fixture: ComponentFixture<ListLogbookFuelEntriesComponent>;
    let el: HTMLElement;
    let api: { getLogbookFuelEntriesPaginated: ReturnType<typeof vi.fn> };

    const refuel: LogbookFuelEntry = {
        id: 'f1', date: '2026-03-17T18:05:00', mileage: 45210, trip: 612, units: 42.5,
        unit: LogbookFuelEntry.UnitEnum.Liter, price: {total: 70.1, perUnit: 1.65}, comment: 'full',
    };

    async function open(response: () => Observable<LogbookFuelEntryResultList>) {
        localStorage.clear();
        localStorage.setItem(APP_CONSTANTS.MISC.CURRENT_VEHICLE_ID, 'v1');
        api = {getLogbookFuelEntriesPaginated: vi.fn(response)};
        vi.spyOn(console, 'log').mockImplementation(() => {});

        await TestBed.configureTestingModule({
            imports: [ListLogbookFuelEntriesComponent],
            providers: [{provide: ApiService, useValue: api}],
        }).compileComponents();
        fixture = TestBed.createComponent(ListLogbookFuelEntriesComponent);
        el = fixture.nativeElement;
        await fixture.whenStable();
    }

    afterEach(() => vi.restoreAllMocks());

    const rows = () => Array.from(el.querySelectorAll('tbody tr'));
    const cells = (row: Element) => Array.from(row.querySelectorAll('td')).map((td) => text(td));
    const headers = () => Array.from(el.querySelectorAll('thead th')).map((th) => text(th));

    describe('with entries', () => {
        beforeEach(() => open(() => of({entries: [refuel], results: 7})));

        it('loads the first page of the current vehicle, highest mileage first', () => {
            expect(api.getLogbookFuelEntriesPaginated)
                .toHaveBeenCalledWith('v1', 0, 10, 'mileage', SortDirection.Desc, undefined);
        });

        it('loads the first page only once when opened', () => {
            expect(api.getLogbookFuelEntriesPaginated).toHaveBeenCalledTimes(1);
        });

        it('names the amount column after the fuel unit', () => {
            expect(headers()[4]).toBe('LITER');
        });

        it('shows each refueling with the price to two decimals', () => {
            const [date, ...rest] = cells(rows()[0]);
            expect(date).toMatch(/^17\.03\.2026 18:05 [+-]\d{4}$/);
            expect(rest).toEqual(['45210', '612.0', '70.10', '42.5', '1.65', 'full']);
        });

        it('requests the matching page when paging', () => {
            fixture.componentInstance.pageChange({first: 10, rows: 5});

            expect(api.getLogbookFuelEntriesPaginated)
                .toHaveBeenLastCalledWith('v1', 2, 5, 'mileage', SortDirection.Desc, undefined);
        });

        it('reloads when a refueling is added or the vehicle changes', () => {
            const updates = TestBed.inject(UpdateService);
            api.getLogbookFuelEntriesPaginated.mockClear();

            updates.triggerNewLogbookFuelEntryCreated({});
            updates.triggerCurrentVehicleIdChanged('v2');

            expect(api.getLogbookFuelEntriesPaginated).toHaveBeenCalledTimes(2);
        });
    });

    it('shows the table while the entries are still loading', async () => {
        await open(() => new Pending<LogbookFuelEntryResultList>());

        expect(headers()[0]).toBe('Date');
    });

    it('shows the table when the vehicle has no refuelings yet', async () => {
        await open(() => of({entries: [], results: 0}));

        expect(headers()[0]).toBe('Date');
        expect(rows().filter((r) => r.querySelectorAll('td').length > 1)).toHaveLength(0);
    });
});
