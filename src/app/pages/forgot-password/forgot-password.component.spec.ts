import {ComponentFixture, TestBed} from '@angular/core/testing';
import {Router} from '@angular/router';
import {ForgotPasswordComponent} from './forgot-password.component';
import {AuthService} from '@app/services/auth.service';
import {mockRouter, pButton, pendingFn} from '../../../testing/mocks';

describe('ForgotPasswordComponent', () => {
    let fixture: ComponentFixture<ForgotPasswordComponent>;
    let el: HTMLElement;
    let router: ReturnType<typeof mockRouter>;
    let auth: { forgotPw: ReturnType<typeof pendingFn<any>> };

    beforeEach(async () => {
        router = mockRouter();
        auth = {forgotPw: pendingFn<any>()};
        vi.spyOn(console, 'log').mockImplementation(() => {});

        await TestBed.configureTestingModule({
            imports: [ForgotPasswordComponent],
            providers: [{provide: AuthService, useValue: auth}, {provide: Router, useValue: router}],
        }).compileComponents();
        fixture = TestBed.createComponent(ForgotPasswordComponent);
        el = fixture.nativeElement;
        await fixture.whenStable();
    });

    afterEach(() => vi.restoreAllMocks());

    async function enterUsername(username: string) {
        fixture.componentInstance.username = username;
        fixture.changeDetectorRef.markForCheck();
        await fixture.whenStable();
    }

    const resultPage = [['/forgot-password/result'], {queryParams: {username: 'thomas'}}] as const;

    it('disables Submit until a username is entered', async () => {
        expect(pButton(el, 'Submit')!.disabled).toBe(true);

        await enterUsername('thomas');
        expect(pButton(el, 'Submit')!.disabled).toBe(false);
    });

    it('requests a reset email and shows the result page', async () => {
        await enterUsername('thomas');

        pButton(el, 'Submit')!.click();
        auth.forgotPw.last.succeed({});

        expect(auth.forgotPw).toHaveBeenCalledWith('thomas');
        expect(router.navigate).toHaveBeenCalledWith(...resultPage);
    });

    it('shows the same result page when the request fails, so it does not reveal whether the user exists', async () => {
        await enterUsername('thomas');

        pButton(el, 'Submit')!.click();
        auth.forgotPw.last.fail();

        expect(router.navigate).toHaveBeenCalledWith(...resultPage);
    });
});
