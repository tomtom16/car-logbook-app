import {ComponentFixture, TestBed} from '@angular/core/testing';
import {ListVehiclesComponent} from './list-vehicles.component';
import {ApiService} from '@app/services/api.service';
import {UpdateService} from '@app/services/update.service';
import {Gasoline, Vehicle} from '@app/api/car-logbook';
import {pendingFn} from '../../../../testing/mocks';
import {text} from '../../../../testing/dom';

describe('ListVehiclesComponent', () => {
    let fixture: ComponentFixture<ListVehiclesComponent>;
    let el: HTMLElement;
    let api: { getVehicles: ReturnType<typeof pendingFn<Vehicle[]>> };

    const skoda: Vehicle = {
        id: 'v1', make: 'Skoda', model: 'Octavia', licensePlate: 'W-1', yearOfConstruction: '2019-05-01',
        gasoline: Gasoline.Diesel, power: {kw: 110, hp: 150}, currentAge: 7, currentMileage: 123456, primary: true,
    };

    beforeEach(async () => {
        api = {getVehicles: pendingFn<Vehicle[]>()};
        vi.spyOn(console, 'log').mockImplementation(() => {});

        await TestBed.configureTestingModule({
            imports: [ListVehiclesComponent],
            providers: [{provide: ApiService, useValue: api}],
        }).compileComponents();
        fixture = TestBed.createComponent(ListVehiclesComponent);
        el = fixture.nativeElement;
        await fixture.whenStable();
    });

    afterEach(() => vi.restoreAllMocks());

    async function respond(vehicles: Vehicle[]) {
        api.getVehicles.last.succeed(vehicles);
        await fixture.whenStable();
    }

    const rows = () => Array.from(el.querySelectorAll('tbody tr'));
    const cells = (row: Element) => Array.from(row.querySelectorAll('td')).map((td) => text(td));

    it('shows one row per vehicle with its details', async () => {
        await respond([skoda]);

        expect(rows()).toHaveLength(1);
        expect(cells(rows()[0]).slice(0, 8)).toEqual([
            'Skoda', 'Octavia', 'W-1', '2019-05-01', 'DIESEL', '110 / 150', '7', '123456',
        ]);
    });

    it('colors the gasoline badge by type', async () => {
        await respond([skoda]);

        expect(rows()[0].querySelector('p-badge')?.className).toContain('p-badge-contrast');
    });

    it('reloads the list when a vehicle is created', async () => {
        await respond([skoda]);

        TestBed.inject(UpdateService).triggerNewVehicleCreated({});
        await respond([skoda, {...skoda, id: 'v2', make: 'Tesla'}]);

        expect(api.getVehicles).toHaveBeenCalledTimes(2);
        expect(rows()).toHaveLength(2);
    });

    it('shows an error when the vehicles cannot be loaded', async () => {
        api.getVehicles.last.fail();
        await fixture.whenStable();

        expect(text(el.querySelector('p-message'))).toBe('Failed to load vehicles');
    });

    it('shows no error when the vehicles load', async () => {
        await respond([skoda]);

        expect(el.querySelector('p-message')).toBeNull();
    });

    it('shows a vehicle without power data', async () => {
        await respond([{...skoda, power: undefined}]);

        expect(cells(rows()[0])[0]).toBe('Skoda');
    });
});
