import {TestBed} from '@angular/core/testing';
import {firstValueFrom} from 'rxjs';
import {SidebarService} from './sidebar.service';

describe('SidebarService', () => {
    let service: SidebarService;
    const originalWidth = window.innerWidth;

    function setWidth(width: number) {
        Object.defineProperty(window, 'innerWidth', {value: width, configurable: true, writable: true});
    }

    beforeEach(() => {
        service = TestBed.inject(SidebarService);
    });

    afterEach(() => {
        setWidth(originalWidth);
    });

    const collapsed = () => firstValueFrom(service.collapsed$);
    const mobileVisible = () => firstValueFrom(service.mobileVisible$);

    it('starts expanded and with the mobile menu hidden', async () => {
        expect(await collapsed()).toBe(false);
        expect(await mobileVisible()).toBe(false);
    });

    it('treats widths below 768px as mobile', () => {
        setWidth(767);
        expect(service.isMobile()).toBe(true);

        setWidth(768);
        expect(service.isMobile()).toBe(false);
    });

    it('collapses and expands the sidebar on desktop', async () => {
        setWidth(1280);

        service.toggle();
        expect(await collapsed()).toBe(true);
        expect(await mobileVisible()).toBe(false);

        service.toggle();
        expect(await collapsed()).toBe(false);
    });

    it('opens and closes the mobile menu on small screens', async () => {
        setWidth(400);

        service.toggle();
        expect(await mobileVisible()).toBe(true);
        expect(await collapsed()).toBe(false);

        service.toggle();
        expect(await mobileVisible()).toBe(false);
    });

    it('closeMobile hides the mobile menu', async () => {
        setWidth(400);
        service.toggle();

        service.closeMobile();

        expect(await mobileVisible()).toBe(false);
    });
});
