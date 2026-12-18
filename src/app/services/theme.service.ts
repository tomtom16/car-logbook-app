import {Injectable, signal} from '@angular/core';

export type Theme = 'light' | 'dark';

export interface ChartColors {
    text: string;
    textMuted: string;
    grid: string;
    primary: string;
    /** Main data series color (blue, lighter in dark mode) */
    series: string;
}

const STORAGE_KEY = 'theme';
const DARK_CLASS = 'app-dark';

@Injectable({
    providedIn: 'root'
})
export class ThemeService {

    readonly theme = signal<Theme>(this.initialTheme());

    constructor() {
        this.apply(this.theme());
    }

    isDark(): boolean {
        return this.theme() === 'dark';
    }

    toggle(): void {
        this.set(this.isDark() ? 'light' : 'dark');
    }

    set(theme: Theme): void {
        this.theme.set(theme);
        localStorage.setItem(STORAGE_KEY, theme);
        this.apply(theme);
    }

    /**
     * Colors for Chart.js, read from the active PrimeNG theme tokens.
     * Read this inside an effect that tracks `theme()` so charts update on toggle.
     */
    chartColors(): ChartColors {
        const style = getComputedStyle(document.documentElement);
        const token = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
        const dark = this.isDark();
        return {
            text: token('--p-text-color', dark ? '#ffffff' : '#334155'),
            textMuted: token('--p-text-muted-color', dark ? '#a1a1aa' : '#64748b'),
            grid: token('--p-content-border-color', dark ? '#3f3f46' : '#e2e8f0'),
            primary: token('--p-primary-color', '#10b981'),
            series: dark ? token('--p-blue-400', '#60a5fa') : token('--p-blue-500', '#3b82f6'),
        };
    }

    private initialTheme(): Theme {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored === 'light' || stored === 'dark') {
            return stored;
        }
        return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    private apply(theme: Theme): void {
        document.documentElement.classList.toggle(DARK_CLASS, theme === 'dark');
    }
}
