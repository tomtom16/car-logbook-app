import {ComponentFixture, TestBed} from '@angular/core/testing';
import {PriceChartComponent} from './price-chart.component';
import {LogbookFuelEntry} from '@app/api/car-logbook';

function entry(date: string, perUnit?: number): LogbookFuelEntry {
    return {date, unit: LogbookFuelEntry.UnitEnum.Liter, price: perUnit === undefined ? undefined : {perUnit}};
}

describe('PriceChartComponent', () => {
    let fixture: ComponentFixture<PriceChartComponent>;
    let component: PriceChartComponent;

    beforeEach(async () => {
        await TestBed.configureTestingModule({imports: [PriceChartComponent]}).compileComponents();
        fixture = TestBed.createComponent(PriceChartComponent);
        component = fixture.componentInstance;
    });

    // Entries come from the API newest first
    function load(entries: LogbookFuelEntry[]) {
        component.entries = entries;
        component.ngOnChanges();
    }

    it('builds no chart without entries', () => {
        load([]);
        expect(component.chartData).toBeUndefined();
    });

    it('plots prices oldest first and skips entries without a price', () => {
        load([
            entry('2026-03-01', 1.8),
            entry('2026-02-01'),
            entry('2026-01-01', 1.6),
        ]);

        const [prices] = component.chartData.datasets;
        expect(prices.data).toEqual([1.6, 1.8]);
        expect(component.chartData.labels).toEqual(['01.01.2026', '01.03.2026']);
    });

    it('draws the average as a flat line', () => {
        load([entry('2026-02-01', 2.0), entry('2026-01-01', 1.0)]);

        const average = component.chartData.datasets[1];
        expect(average.data).toEqual([1.5, 1.5]);
    });

    it('limits the chart to the selected number of entries', () => {
        load(Array.from({length: 15}, (_, i) =>
            entry(`2026-01-${String(15 - i).padStart(2, '0')}`, i + 1)));

        // default selection is the last 10 entries
        expect(component.chartData.datasets[0].data).toHaveLength(10);

        component.selectedEntriesOption = {label: 'all entries', value: 0};
        component.onChange(null);
        expect(component.chartData.datasets[0].data).toHaveLength(15);
    });

    it('shows the unit in the tooltip', () => {
        load([entry('2026-01-01', 1.65)]);

        const label = component.chartOptions.plugins.tooltip.callbacks.label;
        expect(label({raw: 1.65})).toBe('1.65 EUR/LITER');
    });
});
