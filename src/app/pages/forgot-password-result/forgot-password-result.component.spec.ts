import {ComponentFixture, TestBed} from '@angular/core/testing';
import {ActivatedRoute, Router} from '@angular/router';
import {of} from 'rxjs';
import {ForgotPasswordResultComponent} from './forgot-password-result.component';
import {AuthService} from '@app/services/auth.service';
import {mockRouter, pButton, pendingFn} from '../../../testing/mocks';
import {text} from '../../../testing/dom';

describe('ForgotPasswordResultComponent', () => {
    let fixture: ComponentFixture<ForgotPasswordResultComponent>;
    let el: HTMLElement;
    let auth: { resendForgotPwMail: ReturnType<typeof pendingFn<any>> };

    async function create(queryParams: Record<string, string>) {
        auth = {resendForgotPwMail: pendingFn<any>()};
        vi.spyOn(console, 'log').mockImplementation(() => {});

        await TestBed.configureTestingModule({
            imports: [ForgotPasswordResultComponent],
            providers: [
                {provide: AuthService, useValue: auth},
                {provide: Router, useValue: mockRouter()},
                {provide: ActivatedRoute, useValue: {queryParams: of(queryParams)}},
            ],
        }).compileComponents();
        fixture = TestBed.createComponent(ForgotPasswordResultComponent);
        el = fixture.nativeElement;
        await fixture.whenStable();
    }

    afterEach(() => vi.restoreAllMocks());

    it('tells the user that an email is on its way', async () => {
        await create({username: 'thomas'});

        expect(text(el)).toContain('an email with instructions will be sent');
    });

    it('resends the email for the username from the link', async () => {
        await create({username: 'thomas'});

        pButton(el, 'Resend')!.click();

        expect(auth.resendForgotPwMail).toHaveBeenCalledWith('thomas');
    });

    it('disables Resend when the link has no username', async () => {
        await create({});

        expect(pButton(el, 'Resend')!.disabled).toBe(true);
    });
});
