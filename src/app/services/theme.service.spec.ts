import {TestBed} from '@angular/core/testing';
import {ThemeService} from './theme.service';

describe('ThemeService', () => {
    const root = document.documentElement;

    beforeEach(() => {
        localStorage.clear();
        root.classList.remove('app-dark');
    });

    function create(): ThemeService {
        return TestBed.inject(ThemeService);
    }

    it('uses the stored theme on startup', () => {
        localStorage.setItem('theme', 'dark');

        const service = create();

        expect(service.theme()).toBe('dark');
        expect(root.classList.contains('app-dark')).toBe(true);
    });

    it('falls back to light when nothing is stored and the OS has no dark preference', () => {
        const service = create();

        expect(service.theme()).toBe('light');
        expect(root.classList.contains('app-dark')).toBe(false);
    });

    it('ignores an invalid stored value', () => {
        localStorage.setItem('theme', 'purple');

        expect(create().theme()).toBe('light');
    });

    it('toggles between light and dark, updating the class and storage', () => {
        const service = create();

        service.toggle();
        expect(service.isDark()).toBe(true);
        expect(root.classList.contains('app-dark')).toBe(true);
        expect(localStorage.getItem('theme')).toBe('dark');

        service.toggle();
        expect(service.isDark()).toBe(false);
        expect(root.classList.contains('app-dark')).toBe(false);
        expect(localStorage.getItem('theme')).toBe('light');
    });

    it('returns chart colors with fallbacks when theme tokens are not loaded', () => {
        const colors = create().chartColors();

        expect(colors.series).toBe('#3b82f6');
        expect(colors.text).toBeTruthy();
        expect(colors.grid).toBeTruthy();
    });
});
