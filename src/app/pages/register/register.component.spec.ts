import {ComponentFixture, TestBed} from '@angular/core/testing';
import {Router} from '@angular/router';
import {RegisterComponent} from './register.component';
import {AuthService} from '@app/services/auth.service';
import {mockRouter, pButton, pendingFn} from '../../../testing/mocks';
import {text} from '../../../testing/dom';

describe('RegisterComponent', () => {
    let fixture: ComponentFixture<RegisterComponent>;
    let el: HTMLElement;
    let router: ReturnType<typeof mockRouter>;
    let auth: { register: ReturnType<typeof pendingFn<any>> };

    beforeEach(async () => {
        router = mockRouter();
        auth = {register: pendingFn<any>()};
        vi.spyOn(console, 'log').mockImplementation(() => {});

        await TestBed.configureTestingModule({
            imports: [RegisterComponent],
            providers: [{provide: AuthService, useValue: auth}, {provide: Router, useValue: router}],
        }).compileComponents();
        fixture = TestBed.createComponent(RegisterComponent);
        el = fixture.nativeElement;
        await fixture.whenStable();
    });

    afterEach(() => vi.restoreAllMocks());

    async function fill(username: string, email: string, password: string) {
        Object.assign(fixture.componentInstance, {username, email, password});
        fixture.changeDetectorRef.markForCheck();
        await fixture.whenStable();
    }

    const error = () => text(el.querySelector('p-message'));

    it('disables Register until username and password are entered', async () => {
        expect(pButton(el, 'Register')!.disabled).toBe(true);

        await fill('thomas', 'thomas@example.com', 'secret');
        expect(pButton(el, 'Register')!.disabled).toBe(false);
    });

    it('registers and opens the login page', async () => {
        await fill('thomas', 'thomas@example.com', 'secret');

        pButton(el, 'Register')!.click();
        auth.register.last.succeed({id: 'u1'});

        expect(auth.register).toHaveBeenCalledWith('thomas', 'secret', 'thomas@example.com');
        expect(router.navigate).toHaveBeenCalledWith(['/login']);
    });

    it('shows no error when all fields are filled in', async () => {
        await fill('thomas', 'thomas@example.com', 'secret');

        pButton(el, 'Register')!.click();
        await fixture.whenStable();

        expect(el.querySelector('p-message')).toBeNull();
    });

    it('asks for the missing email instead of sending the request', async () => {
        await fill('thomas', '', 'secret');

        pButton(el, 'Register')!.click();
        await fixture.whenStable();

        expect(error()).toBe('Missing credentials');
        expect(auth.register).not.toHaveBeenCalled();
    });

    it('shows an error when registration fails', async () => {
        await fill('thomas', 'thomas@example.com', 'secret');

        pButton(el, 'Register')!.click();
        await fixture.whenStable(); // response arrives later, like a real request
        auth.register.last.fail();
        await fixture.whenStable();

        expect(error()).toBe('Invalid credentials');
        expect(router.navigate).not.toHaveBeenCalled();
    });

    it('goes back to the start page', () => {
        pButton(el, 'Home')!.click();
        expect(router.navigate).toHaveBeenCalledWith(['/']);
    });
});
