import {ComponentFixture, TestBed} from '@angular/core/testing';
import {LogbookfuelentryComponent} from './logbookfuelentry.component';
import {LogbookFuelEntry} from '@app/api/car-logbook';
import {rowValue} from '../../../../testing/dom';

describe('LogbookfuelentryComponent', () => {
    let fixture: ComponentFixture<LogbookfuelentryComponent>;
    let el: HTMLElement;

    const entry: LogbookFuelEntry = {
        date: '2026-03-17T18:05:00',
        mileage: 45210,
        trip: 612,
        units: 42.5,
        unit: LogbookFuelEntry.UnitEnum.Liter,
        comment: 'full tank',
        daysSinceLastRefuel: 14,
        averageConsumption: {per100km: 6.9, perDay: 3.04},
        price: {total: 70.13, perUnit: 1.65, per100km: 11.46, perDay: 5.01},
    };

    beforeEach(async () => {
        await TestBed.configureTestingModule({imports: [LogbookfuelentryComponent]}).compileComponents();
        fixture = TestBed.createComponent(LogbookfuelentryComponent);
        el = fixture.nativeElement;
        fixture.componentRef.setInput('data', entry);
        await fixture.whenStable();
    });

    it('shows the refueling details', () => {
        expect(rowValue(el, 'Date:')).toMatch(/^17\.03\.2026 18:05 [+-]\d{4}$/);
        expect(rowValue(el, 'Mileage:')).toBe('45210');
        expect(rowValue(el, 'Trip:')).toBe('612');
        expect(rowValue(el, 'Price:')).toBe('70.13');
        expect(rowValue(el, 'Comment:')).toBe('full tank');
        expect(rowValue(el, 'Days since last refueling:')).toBe('14');
    });

    it('labels amounts with the fuel unit', () => {
        expect(rowValue(el, 'LITER:')).toBe('42.5');
        expect(rowValue(el, 'Average (LITER/100km):')).toBe('6.9');
        expect(rowValue(el, 'Average LITER per day:')).toBe('3.04');
        expect(rowValue(el, 'Price per LITER:')).toBe('1.65');
    });

    it('shows the price breakdown', () => {
        expect(rowValue(el, 'Price per 100km:')).toBe('11.46');
        expect(rowValue(el, 'Price per day:')).toBe('5.01');
    });

    it('renders without consumption and price data', async () => {
        fixture.componentRef.setInput('data', {mileage: 100, unit: LogbookFuelEntry.UnitEnum.Kwh});
        await fixture.whenStable();

        expect(rowValue(el, 'Mileage:')).toBe('100');
        expect(rowValue(el, 'Average (KWH/100km):')).toBe('');
        expect(rowValue(el, 'Price per 100km:')).toBe('');
    });
});
