import {TestBed} from '@angular/core/testing';
import {ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot, UrlTree} from '@angular/router';
import {authGuard} from './auth-guard';
import {guestGuard} from './guest.guard';
import {AuthService} from '@app/services/auth.service';

describe('route guards', () => {
    let loggedIn: boolean;

    beforeEach(() => {
        loggedIn = false;
        TestBed.configureTestingModule({
            providers: [
                provideRouter([]),
                {provide: AuthService, useValue: {isLoggedIn: () => loggedIn}},
            ],
        });
    });

    // Functional guards need an injection context to call inject()
    function run(guard: typeof authGuard) {
        return TestBed.runInInjectionContext(() =>
            guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));
    }

    function redirectTarget(result: unknown): string {
        expect(result).toBeInstanceOf(UrlTree);
        return (result as UrlTree).toString();
    }

    describe('authGuard', () => {
        it('allows logged-in users', () => {
            loggedIn = true;
            expect(run(authGuard)).toBe(true);
        });

        it('redirects guests to the login page', () => {
            expect(redirectTarget(run(authGuard))).toBe('/');
        });
    });

    describe('guestGuard', () => {
        it('allows guests', () => {
            expect(run(guestGuard)).toBe(true);
        });

        it('redirects logged-in users to the dashboard', () => {
            loggedIn = true;
            expect(redirectTarget(run(guestGuard))).toBe('/dashboard');
        });
    });
});
