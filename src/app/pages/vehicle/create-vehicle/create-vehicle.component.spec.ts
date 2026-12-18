import {ComponentFixture, TestBed} from '@angular/core/testing';
import {Router} from '@angular/router';
import {CreateVehicleComponent} from './create-vehicle.component';
import {ApiService} from '@app/services/api.service';
import {UpdateService} from '@app/services/update.service';
import {Gasoline, Vehicle} from '@app/api/car-logbook';
import {APP_CONSTANTS} from '@app/app.constants';
import {mockRouter, pButton, pendingFn} from '../../../../testing/mocks';
import {text} from '../../../../testing/dom';

describe('CreateVehicleComponent', () => {
    let fixture: ComponentFixture<CreateVehicleComponent>;
    let component: CreateVehicleComponent;
    let el: HTMLElement;
    let router: ReturnType<typeof mockRouter>;
    let api: { createVehicle: ReturnType<typeof pendingFn<Vehicle>> };

    beforeEach(async () => {
        localStorage.clear();
        router = mockRouter();
        api = {createVehicle: pendingFn<Vehicle>()};
        vi.spyOn(console, 'log').mockImplementation(() => {});

        await TestBed.configureTestingModule({
            imports: [CreateVehicleComponent],
            providers: [{provide: ApiService, useValue: api}, {provide: Router, useValue: router}],
        }).compileComponents();
        fixture = TestBed.createComponent(CreateVehicleComponent);
        component = fixture.componentInstance;
        el = fixture.nativeElement;
        await fixture.whenStable();
    });

    afterEach(() => vi.restoreAllMocks());

    function fillForm() {
        Object.assign(component, {
            make: 'Skoda',
            model: 'Octavia',
            licensePlate: 'W-1',
            yearOfConstruction: new Date(2019, 4, 1),
            powerKw: 110,
            gasoline: {label: 'Diesel', value: Gasoline.Diesel},
            primary: true,
        });
    }

    it('offers every gasoline type', () => {
        expect(component.gasolineOptions.map((o) => o.value)).toEqual(Object.values(Gasoline));
    });

    it('sends the vehicle with the year as yyyy-MM-dd and the power in kW', () => {
        fillForm();

        pButton(el, 'Create')!.click();

        expect(api.createVehicle).toHaveBeenCalledWith({
            make: 'Skoda',
            model: 'Octavia',
            yearOfConstruction: '2019-05-01',
            licensePlate: 'W-1',
            power: {kw: 110},
            gasoline: Gasoline.Diesel,
            primary: true,
        });
    });

    it('sends no power and no year when they are left empty', () => {
        fillForm();
        component.powerKw = null;
        component.yearOfConstruction = undefined;

        component.onCreate();

        const sent = api.createVehicle.mock.calls[0][0] as Vehicle;
        expect(sent.power).toBeUndefined();
        expect(sent.yearOfConstruction).toBeUndefined();
    });

    it('makes the first vehicle the current one, notifies the app and opens the dashboard', () => {
        const created = vi.fn();
        TestBed.inject(UpdateService).newVehicleCreated$.subscribe(created);
        fillForm();

        component.onCreate();
        api.createVehicle.last.succeed({id: 'v1', make: 'Skoda'});

        expect(localStorage.getItem(APP_CONSTANTS.MISC.CURRENT_VEHICLE_ID)).toBe('v1');
        expect(created).toHaveBeenCalledWith({id: 'v1', make: 'Skoda'});
        expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
    });

    it('keeps the current vehicle when another one is created', () => {
        localStorage.setItem(APP_CONSTANTS.MISC.CURRENT_VEHICLE_ID, 'v1');
        fillForm();

        component.onCreate();
        api.createVehicle.last.succeed({id: 'v2'});

        expect(localStorage.getItem(APP_CONSTANTS.MISC.CURRENT_VEHICLE_ID)).toBe('v1');
    });

    it('shows an error when creating fails', async () => {
        fillForm();

        pButton(el, 'Create')!.click();
        await fixture.whenStable(); // response arrives later, like a real request
        api.createVehicle.last.fail();
        await fixture.whenStable();

        expect(text(el.querySelector('p-message'))).toBe('Error creating vehicle');
        expect(router.navigate).not.toHaveBeenCalled();
    });

    it('asks for the gasoline type instead of failing when none is selected', async () => {
        fillForm();
        component.gasoline = undefined;

        expect(() => component.onCreate()).not.toThrow();
        fixture.changeDetectorRef.markForCheck();
        await fixture.whenStable();

        expect(api.createVehicle).not.toHaveBeenCalled();
        expect(el.querySelector('p-message')).not.toBeNull();
    });

    it('goes back to the start page', () => {
        pButton(el, 'Home')!.click();
        expect(router.navigate).toHaveBeenCalledWith(['/']);
    });
});
