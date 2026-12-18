import {ComponentFixture, TestBed} from '@angular/core/testing';
import {Subject} from 'rxjs';
import {VehiclePickerComponent} from './vehicle-picker.component';
import {ApiService} from '@app/services/api.service';
import {UpdateService} from '@app/services/update.service';
import {Vehicle} from '@app/api/car-logbook';
import {APP_CONSTANTS} from '@app/app.constants';
import {text} from '../../../../testing/dom';

describe('VehiclePickerComponent', () => {
    let fixture: ComponentFixture<VehiclePickerComponent>;
    let el: HTMLElement;
    let response: Subject<Vehicle[]>;
    let api: { getVehicles: ReturnType<typeof vi.fn> };
    let updates: UpdateService;

    const skoda: Vehicle = {id: 'v1', make: 'Skoda', model: 'Octavia', licensePlate: 'W-1'};
    const tesla: Vehicle = {id: 'v2', make: 'Tesla', model: 'Model 3', licensePlate: 'W-2'};

    beforeEach(async () => {
        localStorage.clear();
        // each call returns a stream the test completes later, like a real HTTP response
        api = {getVehicles: vi.fn(() => (response = new Subject<Vehicle[]>()))};

        await TestBed.configureTestingModule({
            imports: [VehiclePickerComponent],
            providers: [{provide: ApiService, useValue: api}],
        }).compileComponents();

        fixture = TestBed.createComponent(VehiclePickerComponent);
        el = fixture.nativeElement;
        updates = TestBed.inject(UpdateService);
        await fixture.whenStable();
    });

    async function respond(vehicles: Vehicle[]) {
        response.next(vehicles);
        response.complete();
        await fixture.whenStable();
    }

    it('shows a spinner while loading', () => {
        expect(el.querySelector('p-progressspinner')).not.toBeNull();
    });

    it('shows a hint when there are no vehicles', async () => {
        await respond([]);

        expect(text(el)).toBe('No vehicles found!');
    });

    it('shows the only vehicle as text instead of a dropdown', async () => {
        await respond([skoda]);

        expect(text(el)).toBe('Skoda Octavia (W-1)');
        expect(el.querySelector('p-select')).toBeNull();
    });

    it('offers a dropdown when there are several vehicles', async () => {
        await respond([skoda, tesla]);

        expect(el.querySelector('p-select')).not.toBeNull();
        expect(fixture.componentInstance.options).toEqual([
            {label: 'Skoda Octavia (W-1)', value: 'v1'},
            {label: 'Tesla Model 3 (W-2)', value: 'v2'},
        ]);
    });

    it('preselects the vehicle stored as current vehicle', async () => {
        localStorage.setItem(APP_CONSTANTS.MISC.CURRENT_VEHICLE_ID, 'v2');

        await respond([skoda, tesla]);

        expect(fixture.componentInstance.selectedOption).toEqual({label: 'Tesla Model 3 (W-2)', value: 'v2'});
    });

    it('stores the chosen vehicle and notifies the rest of the app', async () => {
        await respond([skoda, tesla]);
        const changed = vi.fn();
        updates.currentVehicleIdChanged$.subscribe(changed);

        fixture.componentInstance.onChange({label: 'Tesla Model 3 (W-2)', value: 'v2'});

        expect(localStorage.getItem(APP_CONSTANTS.MISC.CURRENT_VEHICLE_ID)).toBe('v2');
        expect(changed).toHaveBeenCalledWith('v2');
    });

    it('reloads the list when a new vehicle is created', async () => {
        await respond([skoda]);

        updates.triggerNewVehicleCreated(tesla);
        await respond([skoda, tesla]);

        expect(api.getVehicles).toHaveBeenCalledTimes(2);
        expect(el.querySelector('p-select')).not.toBeNull();
    });

    it('shows an error message when loading fails', async () => {
        response.error(new Error('network down'));
        await fixture.whenStable();

        expect(text(el)).toContain('Failed to load vehicles');
        expect(el.querySelector('p-progressspinner')).toBeNull();
    });
});
