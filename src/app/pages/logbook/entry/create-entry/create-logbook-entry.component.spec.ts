import {ComponentFixture, TestBed} from '@angular/core/testing';
import {Router} from '@angular/router';
import {CreateLogbookEntryComponent} from './create-logbook-entry.component';
import {ApiService} from '@app/services/api.service';
import {UpdateService} from '@app/services/update.service';
import {LogbookEntry, Vehicle} from '@app/api/car-logbook';
import {APP_CONSTANTS} from '@app/app.constants';
import {mockRouter, pButton, pendingFn} from '../../../../../testing/mocks';
import {text} from '../../../../../testing/dom';

describe('CreateLogbookEntryComponent', () => {
    let fixture: ComponentFixture<CreateLogbookEntryComponent>;
    let component: CreateLogbookEntryComponent;
    let el: HTMLElement;
    let router: ReturnType<typeof mockRouter>;
    let api: {
        getVehicle: ReturnType<typeof pendingFn<Vehicle>>;
        createLogbookEntry: ReturnType<typeof pendingFn<LogbookEntry>>;
    };

    beforeEach(async () => {
        // fix "now" so the default start/end times are predictable
        vi.useFakeTimers({toFake: ['Date']});
        vi.setSystemTime(new Date(2026, 2, 17, 10, 30));
        localStorage.clear();
        localStorage.setItem(APP_CONSTANTS.MISC.CURRENT_VEHICLE_ID, 'v1');
        router = mockRouter();
        api = {getVehicle: pendingFn<Vehicle>(), createLogbookEntry: pendingFn<LogbookEntry>()};
        vi.spyOn(console, 'log').mockImplementation(() => {});

        await TestBed.configureTestingModule({
            imports: [CreateLogbookEntryComponent],
            providers: [{provide: ApiService, useValue: api}, {provide: Router, useValue: router}],
        }).compileComponents();
        fixture = TestBed.createComponent(CreateLogbookEntryComponent);
        component = fixture.componentInstance;
        el = fixture.nativeElement;
        await fixture.whenStable();
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    const isoLocal = /^2026-03-17T(\d\d):(\d\d):00[+-]\d{4}$/;

    it('starts with a trip from one hour ago until now', () => {
        expect(component.startDate).toEqual(new Date(2026, 2, 17, 9, 30));
        expect(component.endDate).toEqual(new Date(2026, 2, 17, 10, 30));
    });

    it('fills in the start mileage from the current vehicle', async () => {
        expect(api.getVehicle).toHaveBeenCalledWith('v1');

        api.getVehicle.last.succeed({id: 'v1', currentMileage: 45210});
        await fixture.whenStable();

        expect(component.kmStart).toBe(45210);
    });

    it('sends the entry for the current vehicle with local ISO dates', () => {
        Object.assign(component, {kmStart: 1000, kmEnd: 1085, trip: 85, route: 'Vienna - Graz', comment: 'work'});

        pButton(el, 'Create')!.click();

        const [vehicleId, entry] = api.createLogbookEntry.mock.calls[0] as [string, LogbookEntry];
        expect(vehicleId).toBe('v1');
        expect(entry).toMatchObject({vehicle: 'v1', kmStart: 1000, kmEnd: 1085, trip: 85, route: 'Vienna - Graz', comment: 'work'});
        expect(entry.startDate).toMatch(isoLocal);
        expect(entry.startDate!.slice(11, 16)).toBe('09:30');
        expect(entry.endDate!.slice(11, 16)).toBe('10:30');
    });

    it('notifies the app and opens the logbook after saving', () => {
        const created = vi.fn();
        TestBed.inject(UpdateService).newLogbookEntryCreated$.subscribe(created);

        component.onCreate();
        api.createLogbookEntry.last.succeed({id: 'e1'});

        expect(created).toHaveBeenCalledWith({id: 'e1'});
        expect(router.navigate).toHaveBeenCalledWith(['/logbook']);
    });

    it('sends no end date when it is cleared', () => {
        component.endDate = null as unknown as Date;

        expect(() => component.onCreate()).not.toThrow();
        expect((api.createLogbookEntry.mock.calls[0][1] as LogbookEntry).endDate).toBeUndefined();
    });

    it('shows an error when saving fails', async () => {
        pButton(el, 'Create')!.click();
        await fixture.whenStable(); // response arrives later, like a real request
        api.createLogbookEntry.last.fail();
        await fixture.whenStable();

        expect(text(el.querySelector('p-message'))).toBe('Error creating logbook entry');
        expect(router.navigate).not.toHaveBeenCalled();
    });
});
