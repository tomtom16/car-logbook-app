import {Component, Input} from '@angular/core';
import {LogbookEntry} from '@app/api/car-logbook';
import {Card} from 'primeng/card';
import {DateService} from '@app/services/date.service';
import {DatePipe} from '@angular/common';
import {APP_CONSTANTS} from "@app/app.constants";

@Component({
    host: {class: 'col-12 md:col-6 xl:col-4'},
    selector: 'app-logbookentry',
    imports: [Card, DatePipe],
    templateUrl: './logbookentry.component.html',
    styleUrl: './logbookentry.component.css',
})
export class LogbookentryComponent {
    CONSTANTS = APP_CONSTANTS;

    @Input() data: LogbookEntry = {};

    constructor(protected dateService: DateService) {
    }
}
