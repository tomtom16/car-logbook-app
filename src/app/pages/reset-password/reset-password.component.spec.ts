import {ComponentFixture, TestBed} from '@angular/core/testing';
import {ActivatedRoute, Router} from '@angular/router';
import {of} from 'rxjs';
import {ResetPasswordComponent} from './reset-password.component';
import {AuthService} from '@app/services/auth.service';
import {mockRouter, pButton, pendingFn} from '../../../testing/mocks';
import {text} from '../../../testing/dom';

describe('ResetPasswordComponent', () => {
    let fixture: ComponentFixture<ResetPasswordComponent>;
    let el: HTMLElement;
    let router: ReturnType<typeof mockRouter>;
    let auth: {
        validateForgotPwToken: ReturnType<typeof pendingFn<any>>;
        resetPw: ReturnType<typeof pendingFn<any>>;
    };

    async function create(queryParams: Record<string, string>) {
        router = mockRouter();
        auth = {validateForgotPwToken: pendingFn<any>(), resetPw: pendingFn<any>()};
        vi.spyOn(console, 'log').mockImplementation(() => {});

        await TestBed.configureTestingModule({
            imports: [ResetPasswordComponent],
            providers: [
                {provide: AuthService, useValue: auth},
                {provide: Router, useValue: router},
                {provide: ActivatedRoute, useValue: {queryParams: of(queryParams)}},
            ],
        }).compileComponents();
        fixture = TestBed.createComponent(ResetPasswordComponent);
        el = fixture.nativeElement;
        await fixture.whenStable();
    }

    afterEach(() => vi.restoreAllMocks());

    const spinner = () => el.querySelector('p-progressspinner');
    const error = () => text(el.querySelector('p-message'));

    async function validToken() {
        await create({token: 'abc'});
        auth.validateForgotPwToken.last.succeed({});
        await fixture.whenStable();
    }

    it('checks the token from the link and shows a spinner meanwhile', async () => {
        await create({token: 'abc'});

        expect(auth.validateForgotPwToken).toHaveBeenCalledWith('abc');
        expect(spinner()).not.toBeNull();
        expect(el.querySelector('p-password')).toBeNull();
    });

    it('shows the new password form for a valid token', async () => {
        await validToken();

        expect(spinner()).toBeNull();
        expect(el.querySelector('p-password')).not.toBeNull();
        expect(pButton(el, 'Reset')!.disabled).toBe(true);
    });

    it('shows an error for an invalid token', async () => {
        await create({token: 'expired'});
        auth.validateForgotPwToken.last.fail();
        await fixture.whenStable();

        expect(spinner()).toBeNull();
        expect(error()).toBe('Invalid token');
        expect(el.querySelector('p-password')).toBeNull();
    });

    it('shows an error instead of a spinner when the link has no token', async () => {
        await create({});

        expect(auth.validateForgotPwToken).not.toHaveBeenCalled();
        expect(spinner()).toBeNull();
        expect(error()).toBe('Invalid token');
    });

    it('sets the new password and goes to the login page', async () => {
        await validToken();
        fixture.componentInstance.password = 'new-secret';
        fixture.changeDetectorRef.markForCheck();
        await fixture.whenStable();

        pButton(el, 'Reset')!.click();
        auth.resetPw.last.succeed({});

        expect(auth.resetPw).toHaveBeenCalledWith('abc', 'new-secret');
        expect(router.navigate).toHaveBeenCalledWith(['/']);
    });

    it('shows an error when setting the password fails', async () => {
        await validToken();
        fixture.componentInstance.password = 'new-secret';
        fixture.componentInstance.onSubmit();
        await fixture.whenStable(); // response arrives later, like a real request
        auth.resetPw.last.fail();
        await fixture.whenStable();

        expect(error()).toBe('Invalid credentials');
        expect(router.navigate).not.toHaveBeenCalled();
    });
});
