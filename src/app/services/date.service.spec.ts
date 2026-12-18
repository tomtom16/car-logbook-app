import {TestBed} from '@angular/core/testing';
import {DateService} from './date.service';

describe('DateService', () => {
    let service: DateService;

    beforeEach(() => {
        service = TestBed.inject(DateService);
        // convertDate logs its result; keep the test output clean
        vi.spyOn(console, 'log').mockImplementation(() => {});
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    // A date without a time zone is read as local time, so the clock time is the
    // same on every machine. Only the zone suffix (e.g. "GMT+1", "UTC") differs.
    // Node puts a narrow no-break space before AM/PM, which \s matches.
    it('formats a date as a readable US-style string with weekday and time zone', () => {
        const result = service.convertDate('2026-03-17T15:30:05');

        expect(result).toMatch(/^Tuesday, March 17, 2026 at 3:30:05\sPM \S+$/);
    });

    it('uses 12-hour time for morning hours', () => {
        const result = service.convertDate('2026-12-01T09:05:00');

        expect(result).toMatch(/^Tuesday, December 1, 2026 at 9:05:00\sAM \S+$/);
    });

    it('formats midnight as 12 AM', () => {
        const result = service.convertDate('2026-01-01T00:00:00');

        expect(result).toMatch(/^Thursday, January 1, 2026 at 12:00:00\sAM \S+$/);
    });

    it('returns "Invalid Date" for an unparsable string', () => {
        expect(service.convertDate('not a date')).toBe('Invalid Date');
    });
});
