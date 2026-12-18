import {ComponentFixture, TestBed} from '@angular/core/testing';
import {ConsumptionChartComponent} from './consumption-chart.component';
import {LogbookFuelEntry} from '@app/api/car-logbook';

function entry(date: string, per100km?: number): LogbookFuelEntry {
    return {
        date,
        unit: LogbookFuelEntry.UnitEnum.Liter,
        averageConsumption: per100km === undefined ? undefined : {per100km},
    };
}

describe('ConsumptionChartComponent', () => {
    let fixture: ComponentFixture<ConsumptionChartComponent>;
    let component: ConsumptionChartComponent;

    beforeEach(async () => {
        await TestBed.configureTestingModule({imports: [ConsumptionChartComponent]}).compileComponents();
        fixture = TestBed.createComponent(ConsumptionChartComponent);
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

    it('plots consumption oldest first and skips entries without consumption', () => {
        load([
            entry('2026-03-01', 7.1),
            entry('2026-02-01'),
            entry('2026-01-01', 6.3),
        ]);

        const [consumption] = component.chartData.datasets;
        expect(consumption.data).toEqual([6.3, 7.1]);
        expect(consumption.label).toBe('Consumption (LITER/100km)');
        expect(component.chartData.labels).toEqual(['01.01.2026', '01.03.2026']);
    });

    it('draws the average as a flat line', () => {
        load([entry('2026-02-01', 8), entry('2026-01-01', 6)]);

        expect(component.chartData.datasets[1].data).toEqual([7, 7]);
    });

    it('limits the chart to the selected number of entries', () => {
        load(Array.from({length: 12}, (_, i) =>
            entry(`2026-01-${String(12 - i).padStart(2, '0')}`, 5 + i / 10)));

        expect(component.chartData.datasets[0].data).toHaveLength(10);

        component.selectedEntriesOption = {label: '5 entries', value: 5};
        component.onChange(null);
        expect(component.chartData.datasets[0].data).toHaveLength(5);
    });

    it('shows the unit on the axis and in the tooltip', () => {
        load([entry('2026-01-01', 6.2)]);

        expect(component.chartOptions.scales.y.title.text).toBe('LITER/100km');
        const label = component.chartOptions.plugins.tooltip.callbacks.label;
        expect(label({raw: 6.2})).toBe('6.2 LITER/100km');
    });
});
