import {Component, inject} from '@angular/core';
import {ButtonModule} from 'primeng/button';
import {TooltipModule} from 'primeng/tooltip';
import {ThemeService} from '@app/services/theme.service';

@Component({
    selector: 'app-theme-toggle',
    standalone: true,
    imports: [ButtonModule, TooltipModule],
    template: `
        <p-button
                [icon]="themeService.isDark() ? 'pi pi-sun' : 'pi pi-moon'"
                [rounded]="true"
                [text]="true"
                severity="secondary"
                [pTooltip]="themeService.isDark() ? 'Switch to light mode' : 'Switch to dark mode'"
                tooltipPosition="bottom"
                [ariaLabel]="themeService.isDark() ? 'Switch to light mode' : 'Switch to dark mode'"
                (onClick)="themeService.toggle()">
        </p-button>
    `,
})
export class ThemeToggleComponent {
    readonly themeService = inject(ThemeService);
}
