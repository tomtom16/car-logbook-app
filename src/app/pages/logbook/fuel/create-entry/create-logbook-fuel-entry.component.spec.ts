import {ComponentFixture, TestBed} from '@angular/core/testing';
import {Router} from '@angular/router';
import {CreateLogbookFuelEntryComponent} from './create-logbook-fuel-entry.component';
import {ApiService} from '@app/services/api.service';
import {UpdateService} from '@app/services/update.service';
import {LogbookFuelEntry} from '@app/api/car-logbook';
import {APP_CONSTANTS} from '@app/app.constants';
import {mockRouter, pButton, pendingFn} from '../../../../../testing/mocks';
import {text} from '../../../../../testing/dom';

describe('CreateLogbookFuelEntryComponent', () => {
    let fixture: ComponentFixture<CreateLogbookFuelEntryComponent>;
    let component: CreateLogbookFuelEntryComponent;
    let el: HTMLElement;
    let router: ReturnType<typeof mockRouter>;
    let api: { createLogbookFuelEntry: ReturnType<typeof pendingFn<LogbookFuelEntry>> };

    beforeEach(async () => {
        localStorage.clear();
        localStorage.setItem(APP_CONSTANTS.MISC.CURRENT_VEHICLE_ID, 'v1');
        router = mockRouter();
        api = {createLogbookFuelEntry: pendingFn<LogbookFuelEntry>()};
        vi.spyOn(console, 'log').mockImplementation(() => {});

        await TestBed.configureTestingModule({
            imports: [CreateLogbookFuelEntryComponent],
            providers: [{provide: ApiService, useValue: api}, {provide: Router, useValue: router}],
        }).compileComponents();
        fixture = TestBed.createComponent(CreateLogbookFuelEntryComponent);
        component = fixture.componentInstance;
        el = fixture.nativeElement;
        await fixture.whenStable();
    });

    afterEach(() => vi.restoreAllMocks());

    const sent = () => api.createLogbookFuelEntry.mock.calls[0] as [string, LogbookFuelEntry];

    it('offers liter and kWh, with liter preselected', () => {
        expect(component.unitOptions.map((o) => o.value)).toEqual(['LITER', 'KWH']);
        expect(component.unit.value).toBe('LITER');
    });

    it('sends the refueling for the current vehicle', () => {
        Object.assign(component, {
            date: new Date(2026, 2, 17, 18, 5),
            mileage: 45210, trip: 612, units: 42.5, totalPrice: 70.13, comment: 'full',
            unit: {label: 'Kwh', value: 'KWH'},
        });

        pButton(el, 'Create')!.click();

        const [vehicleId, entry] = sent();
        expect(vehicleId).toBe('v1');
        expect(entry).toMatchObject({mileage: 45210, trip: 612, units: 42.5, unit: 'KWH', price: {total: 70.13}, comment: 'full'});
        expect(entry.date).toMatch(/^2026-03-17T18:05:00[+-]\d{4}$/);
    });

    it('sends no price when the total is left empty', () => {
        component.totalPrice = null;

        component.onCreate();

        expect(sent()[1].price).toBeUndefined();
    });

    it('notifies the app and opens the fuel history after saving', () => {
        const created = vi.fn();
        TestBed.inject(UpdateService).newLogbookFuelEntryCreated$.subscribe(created);

        component.onCreate();
        api.createLogbookFuelEntry.last.succeed({id: 'f1'});

        expect(created).toHaveBeenCalledWith({id: 'f1'});
        expect(router.navigate).toHaveBeenCalledWith(['/logbook/fuel']);
    });

    it('shows an error when saving fails', async () => {
        pButton(el, 'Create')!.click();
        await fixture.whenStable(); // response arrives later, like a real request
        api.createLogbookFuelEntry.last.fail();
        await fixture.whenStable();

        expect(text(el.querySelector('p-message'))).toBe('Error creating logbook fuel entry');
        expect(router.navigate).not.toHaveBeenCalled();
    });
});
