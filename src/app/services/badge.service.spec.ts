import {TestBed} from '@angular/core/testing';
import {BadgeService, GASOLINE_SEVERITY_MAP} from './badge.service';
import {Gasoline} from '@app/api/car-logbook';

describe('BadgeService', () => {
    let service: BadgeService;

    beforeEach(() => {
        service = TestBed.inject(BadgeService);
    });

    it.each([
        [Gasoline.Diesel, 'contrast'],
        [Gasoline.Gasoline, 'danger'],
        [Gasoline.Hybrid, 'warn'],
        [Gasoline.Electric, 'success'],
    ])('maps %s to the "%s" badge', (gasoline, severity) => {
        expect(service.getSeverity(gasoline)).toBe(severity);
    });

    it('has a severity for every gasoline type the API defines', () => {
        // fails when the API adds a type that the map does not handle yet
        for (const gasoline of Object.values(Gasoline)) {
            expect(GASOLINE_SEVERITY_MAP[gasoline]).toBeDefined();
        }
    });

    it('falls back to "secondary" when no gasoline type is set', () => {
        expect(service.getSeverity(undefined)).toBe('secondary');
    });

    it('falls back to "secondary" for an unknown gasoline type', () => {
        expect(service.getSeverity('HYDROGEN' as Gasoline)).toBe('secondary');
    });
});
