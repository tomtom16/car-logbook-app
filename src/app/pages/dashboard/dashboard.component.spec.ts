import {ComponentFixture, TestBed} from '@angular/core/testing';
import {DashboardComponent} from './dashboard.component';
import {ApiService} from '@app/services/api.service';
import {AuthService} from '@app/services/auth.service';
import {UpdateService} from '@app/services/update.service';
import {LogbookEntryResultList, LogbookFuelEntryResultList, SortDirection, Vehicle} from '@app/api/car-logbook';
import {APP_CONSTANTS} from '@app/app.constants';
import {pendingFn} from '../../../testing/mocks';
import {rowValue, text} from '../../../testing/dom';

describe('DashboardComponent', () => {
    let fixture: ComponentFixture<DashboardComponent>;
    let el: HTMLElement;
    let api: {
        getVehicle: ReturnType<typeof pendingFn<Vehicle>>;
        getPrimaryVehicle: ReturnType<typeof pendingFn<Vehicle | null>>;
        getVehiclePhoto: ReturnType<typeof pendingFn<Blob>>;
        getLogbookEntriesForCurrentMonth: ReturnType<typeof pendingFn<LogbookEntryResultList>>;
        getLogbookFuelEntries: ReturnType<typeof pendingFn<LogbookFuelEntryResultList>>;
        setVehiclePhoto: ReturnType<typeof pendingFn<unknown>>;
        deleteVehiclePhoto: ReturnType<typeof pendingFn<unknown>>;
    };

    const skoda: Vehicle = {id: 'v1', make: 'Skoda', model: 'Octavia', licensePlate: 'W-1'};

    async function open(currentVehicleId?: string) {
        // the 20th, so "average distance per day" divides by 20
        vi.useFakeTimers({toFake: ['Date']});
        vi.setSystemTime(new Date(2026, 2, 20, 12, 0));
        localStorage.clear();
        if (currentVehicleId) {
            localStorage.setItem(APP_CONSTANTS.MISC.CURRENT_VEHICLE_ID, currentVehicleId);
        }
        api = {
            getVehicle: pendingFn(), getPrimaryVehicle: pendingFn(), getVehiclePhoto: pendingFn(),
            getLogbookEntriesForCurrentMonth: pendingFn(), getLogbookFuelEntries: pendingFn(),
            setVehiclePhoto: pendingFn(), deleteVehiclePhoto: pendingFn(),
        };
        // jsdom implements neither object URLs nor console noise control
        Object.assign(URL, {createObjectURL: vi.fn(() => 'blob:photo'), revokeObjectURL: vi.fn()});
        vi.spyOn(console, 'log').mockImplementation(() => {});

        await TestBed.configureTestingModule({
            imports: [DashboardComponent],
            providers: [
                {provide: ApiService, useValue: api},
                {provide: AuthService, useValue: {getUsername: () => 'thomas'}},
            ],
        }).compileComponents();
        fixture = TestBed.createComponent(DashboardComponent);
        el = fixture.nativeElement;
        await fixture.whenStable();
    }

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    /** Answers the vehicle request and, if asked, the follow-up requests it triggers. */
    async function vehicleLoaded(vehicle: Vehicle, month?: LogbookEntryResultList) {
        api.getVehicle.last.succeed(vehicle);
        await fixture.whenStable();
        if (month) {
            api.getLogbookEntriesForCurrentMonth.last.succeed(month);
            await fixture.whenStable();
        }
    }

    it('greets the user', async () => {
        await open('v1');

        expect(text(el.querySelector('h2'))).toBe('Welcome thomas');
    });

    it('shows a spinner until the vehicle is loaded', async () => {
        await open('v1');
        expect(el.querySelector('p-progressspinner')).not.toBeNull();

        await vehicleLoaded(skoda);
        expect(el.querySelector('p-progressspinner')).toBeNull();
    });

    it('loads the stored current vehicle and its data', async () => {
        await open('v1');
        await vehicleLoaded(skoda);

        expect(api.getVehicle).toHaveBeenCalledWith('v1');
        expect(api.getPrimaryVehicle).not.toHaveBeenCalled();
        expect(api.getLogbookEntriesForCurrentMonth).toHaveBeenCalledWith('v1', 0, 100, 'date', SortDirection.Desc, undefined);
        expect(api.getLogbookFuelEntries).toHaveBeenCalledWith('v1');
        expect(el.querySelector('app-vehicle-details')).not.toBeNull();
    });

    it('falls back to the primary vehicle and makes it the current one', async () => {
        await open();
        const changed = vi.fn();
        TestBed.inject(UpdateService).currentVehicleIdChanged$.subscribe(changed);

        api.getPrimaryVehicle.last.succeed(skoda);
        await fixture.whenStable();

        expect(localStorage.getItem(APP_CONSTANTS.MISC.CURRENT_VEHICLE_ID)).toBe('v1');
        expect(changed).toHaveBeenCalledWith('v1');
    });

    it('invites the user to create a vehicle when there is none', async () => {
        await open();

        api.getPrimaryVehicle.last.succeed(null);
        await fixture.whenStable();

        expect(text(el)).toContain('No vehicles yet!');
        expect(el.querySelector('a[href="/vehicle/create"]')).not.toBeNull();
    });

    it('summarizes the trips of the current month', async () => {
        await open('v1');
        await vehicleLoaded(skoda, {entries: [{trip: 10}, {trip: 25.5}, {}, {trip: 4.5}]});

        expect(rowValue(el, 'Number of trips:')).toBe('4');
        expect(rowValue(el, 'Total Distance covered:')).toBe('40.0 km');
        expect(rowValue(el, 'Longest single trip:')).toBe('25.5 km');
        expect(rowValue(el, 'Average distance per trip:')).toBe('10.00 km');
        expect(rowValue(el, 'Average distance per day:')).toBe('2.00 km');
    });

    it('hides the month summary when there are no trips this month', async () => {
        await open('v1');
        await vehicleLoaded(skoda, {entries: []});

        expect(rowValue(el, 'Number of trips:')).toBeUndefined();
    });

    it('shows the latest logbook and fuel entries of the vehicle', async () => {
        await open('v1');
        await vehicleLoaded({...skoda, lastLogbookEntry: {trip: 12}, lastLogbookFuelEntry: {mileage: 100}});

        expect(el.querySelector('app-logbookentry')).not.toBeNull();
        expect(el.querySelector('app-logbookfuelentry')).not.toBeNull();
    });

    describe('vehicle photo', () => {
        it('offers an upload when the vehicle has no photo', async () => {
            await open('v1');
            await vehicleLoaded(skoda);

            expect(api.getVehiclePhoto).not.toHaveBeenCalled();
            expect(el.querySelector('app-vehicle-image-upload')).not.toBeNull();
        });

        it('loads and shows the photo when the vehicle has one', async () => {
            await open('v1');
            await vehicleLoaded({...skoda, photo: 'photo.jpg'});

            api.getVehiclePhoto.last.succeed(new Blob(['img']));
            await fixture.whenStable();

            expect(api.getVehiclePhoto).toHaveBeenCalledWith('v1');
            expect(el.querySelector('app-vehicle-image img')?.getAttribute('src')).toBe('blob:photo');
        });

        it('uploads a photo and reloads the dashboard', async () => {
            await open('v1');
            await vehicleLoaded(skoda);
            const file = new File(['img'], 'car.png', {type: 'image/png'});

            fixture.componentInstance.onUploadConfirmed(file);
            api.setVehiclePhoto.last.succeed({});

            expect(api.setVehiclePhoto).toHaveBeenCalledWith('v1', file);
            expect(api.getVehicle).toHaveBeenCalledTimes(2);
        });

        it('deletes the photo and reloads the dashboard', async () => {
            await open('v1');
            await vehicleLoaded({...skoda, photo: 'photo.jpg'});

            fixture.componentInstance.onDeletePhoto(undefined);
            api.deleteVehiclePhoto.last.succeed({});

            expect(api.deleteVehiclePhoto).toHaveBeenCalledWith('v1');
            expect(api.getVehicle).toHaveBeenCalledTimes(2);
        });
    });

    it('reloads when another vehicle is selected', async () => {
        await open('v1');
        await vehicleLoaded(skoda);

        localStorage.setItem(APP_CONSTANTS.MISC.CURRENT_VEHICLE_ID, 'v2');
        TestBed.inject(UpdateService).triggerCurrentVehicleIdChanged('v2');

        expect(api.getVehicle).toHaveBeenLastCalledWith('v2');
    });

    it('shows an error when the vehicle cannot be loaded', async () => {
        await open('v1');

        api.getVehicle.last.fail();
        await fixture.whenStable();

        expect(el.querySelector('p-progressspinner')).toBeNull();
        expect(text(el.querySelector('p-message'))).toBe('Failed to load primary vehicle data');
    });
});
