import {ComponentFixture, TestBed} from '@angular/core/testing';
import {ThemeToggleComponent} from './theme-toggle.component';
import {ThemeService} from '@app/services/theme.service';

describe('ThemeToggleComponent', () => {
    let fixture: ComponentFixture<ThemeToggleComponent>;
    let theme: ThemeService;

    beforeEach(async () => {
        localStorage.clear();
        document.documentElement.classList.remove('app-dark');
        await TestBed.configureTestingModule({imports: [ThemeToggleComponent]}).compileComponents();

        fixture = TestBed.createComponent(ThemeToggleComponent);
        theme = TestBed.inject(ThemeService);
        await fixture.whenStable();
    });

    function button(): HTMLButtonElement {
        return fixture.nativeElement.querySelector('button');
    }

    it('shows a moon icon in light mode', () => {
        expect(button().querySelector('.pi-moon')).not.toBeNull();
        expect(button().getAttribute('aria-label')).toBe('Switch to dark mode');
    });

    it('switches to dark mode on click and shows a sun icon', async () => {
        button().click();
        await fixture.whenStable();

        expect(theme.isDark()).toBe(true);
        expect(button().querySelector('.pi-sun')).not.toBeNull();
        expect(button().getAttribute('aria-label')).toBe('Switch to light mode');
    });
});
