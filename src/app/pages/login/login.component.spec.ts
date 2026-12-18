import {ComponentFixture, TestBed} from '@angular/core/testing';
import {Router} from '@angular/router';
import {LoginComponent} from './login.component';
import {AuthService} from '@app/services/auth.service';
import {mockRouter, pButton, pendingFn} from '../../../testing/mocks';
import {text} from '../../../testing/dom';

describe('LoginComponent', () => {
    let fixture: ComponentFixture<LoginComponent>;
    let el: HTMLElement;
    let router: ReturnType<typeof mockRouter>;
    let auth: {
        login: ReturnType<typeof pendingFn<any>>;
        saveTokens: ReturnType<typeof vi.fn>;
        saveUsername: ReturnType<typeof vi.fn>;
    };

    beforeEach(async () => {
        router = mockRouter();
        auth = {login: pendingFn<any>(), saveTokens: vi.fn(), saveUsername: vi.fn()};
        vi.spyOn(console, 'log').mockImplementation(() => {});

        await TestBed.configureTestingModule({
            imports: [LoginComponent],
            providers: [{provide: AuthService, useValue: auth}, {provide: Router, useValue: router}],
        }).compileComponents();
        fixture = TestBed.createComponent(LoginComponent);
        el = fixture.nativeElement;
        await fixture.whenStable();
    });

    afterEach(() => vi.restoreAllMocks());

    async function fill(username: string, password: string) {
        fixture.componentInstance.username = username;
        fixture.componentInstance.password = password;
        fixture.changeDetectorRef.markForCheck();
        await fixture.whenStable();
    }

    it('disables Login until username and password are entered', async () => {
        expect(pButton(el, 'Login')!.disabled).toBe(true);

        await fill('thomas', '');
        expect(pButton(el, 'Login')!.disabled).toBe(true);

        await fill('thomas', 'secret');
        expect(pButton(el, 'Login')!.disabled).toBe(false);
    });

    it('logs in, stores the session and opens the dashboard', async () => {
        await fill('thomas', 'secret');

        pButton(el, 'Login')!.click();
        auth.login.last.succeed({token: 'access', refreshToken: 'refresh', user: {username: 'thomas'}});

        expect(auth.login).toHaveBeenCalledWith('thomas', 'secret');
        expect(auth.saveTokens).toHaveBeenCalledWith('access', 'refresh');
        expect(auth.saveUsername).toHaveBeenCalledWith('thomas');
        expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
    });

    it('logs in when Enter is pressed in the username field', async () => {
        await fill('thomas', 'secret');

        el.querySelector('#username')!.dispatchEvent(new KeyboardEvent('keyup', {key: 'Enter'}));

        expect(auth.login).toHaveBeenCalledWith('thomas', 'secret');
    });

    it('shows an error for wrong credentials', async () => {
        await fill('thomas', 'wrong');

        pButton(el, 'Login')!.click();
        await fixture.whenStable(); // response arrives later, like a real request
        auth.login.last.fail();
        await fixture.whenStable();

        expect(text(el.querySelector('p-message'))).toBe('Invalid credentials');
        expect(router.navigate).not.toHaveBeenCalled();
    });

    it('opens the register page', () => {
        pButton(el, 'Register')!.click();
        expect(router.navigate).toHaveBeenCalledWith(['/register']);
    });

    it('opens the forgot password page', () => {
        pButton(el, 'Forgot Password')!.click();
        expect(router.navigate).toHaveBeenCalledWith(['/forgot-password']);
    });
});
