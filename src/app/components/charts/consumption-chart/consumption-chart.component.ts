import {Component, effect, inject, Input, OnChanges, untracked} from "@angular/core";
import {UIChart} from "primeng/chart";
import {DatePipe} from "@angular/common";
import {Card} from "primeng/card";
import {LogbookFuelEntry} from "@app/api/car-logbook";
import {APP_CONSTANTS} from "@app/app.constants";
import {Select} from "primeng/select";
import {FormsModule} from "@angular/forms";
import {ThemeService} from "@app/services/theme.service";

@Component({
    host: {class: 'col-12 md:col-6 xl:col-4'},
    selector: "app-consumption-chart",
    imports: [
        UIChart,
        Card,
        Select,
        FormsModule
    ],
    providers: [DatePipe],
    templateUrl: "./consumption-chart.component.html",
    styleUrl: "./consumption-chart.component.css",
})
export class ConsumptionChartComponent implements OnChanges {

    @Input() entries: LogbookFuelEntry[] = [];

    chartData: any;
    chartOptions: any;

    entriesOptions: any;
    selectedEntriesOption: any;

    private readonly themeService = inject(ThemeService);

    constructor(private datePipe: DatePipe) {
        // Rebuild the chart with the new colors whenever the theme is toggled
        effect(() => {
            this.themeService.theme();
            untracked(() => {
                if (this.entries?.length && this.selectedEntriesOption) {
                    this.setChartData();
                }
            });
        });
    }

    ngOnChanges() {
        if (!this.entries || this.entries.length === 0) return;

        this.entriesOptions = [
            {label: '5 entries', value: 5},
            {label: '10 entries', value: 10},
            {label: '20 entries', value: 20},
            {label: '50 entries', value: 50},
            {label: 'all entries', value: 0},
        ];

        this.selectedEntriesOption = this.entriesOptions[1];

        this.setChartData();
    }

    setChartData() {
        let unit = this.entries[0].unit;
        const colors = this.themeService.chartColors();

        const sorted = [...this.entries].filter(e => !!e.averageConsumption && !!e.averageConsumption.per100km ).reverse();

        const filtered = this.selectedEntriesOption.value > 0 ? sorted.slice(sorted.length - this.selectedEntriesOption.value, sorted.length) : sorted;

        const labels = filtered.map(e =>
            this.datePipe.transform(e.date, APP_CONSTANTS.MISC.DATEFORMAT_SIMPLE)
        );

        const data = filtered.map(e =>
            e.averageConsumption?.per100km ?? 0
        );

        const avg =
            data.reduce((a, b) => a + b, 0) / data.length;

        this.chartData = {
            labels,
            datasets: [
                {
                    label: `Consumption (${unit}/100km)`,
                    data,
                    fill: false,
                    tension: 0.3,
                    borderColor: colors.series,
                    backgroundColor: colors.series
                },
                {
                    label: 'Average',
                    data: Array(data.length).fill(avg),
                    borderDash: [5, 5],
                    borderColor: colors.textMuted,
                    backgroundColor: colors.textMuted,
                    pointRadius: 0
                }
            ]
        };

        this.chartOptions = {
            responsive: true,
            plugins: {
                legend: {
                    display: true,
                    labels: {color: colors.text}
                },
                tooltip: {
                    callbacks: {
                        label: (ctx: any) => `${ctx.raw} ${unit}/100km`
                    }
                }
            },
            scales: {
                y: {
                    ticks: {color: colors.textMuted},
                    grid: {color: colors.grid},
                    title: {
                        display: true,
                        color: colors.text,
                        text: `${unit}/100km`
                    }
                },
                x: {
                    ticks: {color: colors.textMuted},
                    grid: {color: colors.grid},
                    title: {
                        display: true,
                        color: colors.text,
                        text: 'Date'
                    }
                }
            }
        };
    }

    onChange(event: any) {
        this.setChartData();
    }
}