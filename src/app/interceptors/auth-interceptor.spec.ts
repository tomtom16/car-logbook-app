import {TestBed} from '@angular/core/testing';
import {HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {Router} from '@angular/router';
import {Subject, of, throwError} from 'rxjs';
import {authInterceptor} from './auth-interceptor';
import {AuthService} from '@app/services/auth.service';

describe('authInterceptor', () => {
    let http: HttpClient;
    let backend: HttpTestingController;
    let token: string | null;
    let auth: {
        getToken: () => string | null;
        refreshToken: ReturnType<typeof vi.fn>;
        logout: ReturnType<typeof vi.fn>;
    };
    let router: { navigate: ReturnType<typeof vi.fn> };

    beforeEach(() => {
        token = 'access-1';
        auth = {
            getToken: () => token,
            refreshToken: vi.fn(),
            logout: vi.fn(),
        };
        router = {navigate: vi.fn()};

        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(withInterceptors([authInterceptor])),
                provideHttpClientTesting(),
                {provide: AuthService, useValue: auth},
                {provide: Router, useValue: router},
            ],
        });
        http = TestBed.inject(HttpClient);
        backend = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        // fails the test if a request was sent that the test did not expect
        backend.verify();
    });

    function unauthorized() {
        return {status: 401, statusText: 'Unauthorized'};
    }

    it('adds the bearer token to requests', () => {
        http.get('/api/vehicles').subscribe();

        const req = backend.expectOne('/api/vehicles');
        expect(req.request.headers.get('Authorization')).toBe('Bearer access-1');
        req.flush([]);
    });

    it('sends requests without an Authorization header when logged out', () => {
        token = null;
        http.get('/api/ping').subscribe();

        const req = backend.expectOne('/api/ping');
        expect(req.request.headers.has('Authorization')).toBe(false);
        req.flush({});
    });

    it('passes non-401 errors through without refreshing', () => {
        let error: HttpErrorResponse | undefined;
        http.get('/api/vehicles').subscribe({error: (e) => (error = e)});

        backend.expectOne('/api/vehicles').flush('boom', {status: 500, statusText: 'Server Error'});

        expect(error?.status).toBe(500);
        expect(auth.refreshToken).not.toHaveBeenCalled();
        expect(auth.logout).not.toHaveBeenCalled();
    });

    it('refreshes the token on 401 and retries with the new token', () => {
        auth.refreshToken.mockImplementation(() => {
            token = 'access-2';
            return of({});
        });
        let result: unknown;
        http.get('/api/vehicles').subscribe((r) => (result = r));

        backend.expectOne('/api/vehicles').flush(null, unauthorized());

        const retry = backend.expectOne('/api/vehicles');
        expect(retry.request.headers.get('Authorization')).toBe('Bearer access-2');
        retry.flush(['car']);

        expect(auth.refreshToken).toHaveBeenCalledTimes(1);
        expect(result).toEqual(['car']);
    });

    it('logs out and redirects to the login page when the refresh fails', () => {
        const refreshError = new Error('refresh expired');
        auth.refreshToken.mockReturnValue(throwError(() => refreshError));
        let error: unknown;
        http.get('/api/vehicles').subscribe({error: (e) => (error = e)});

        backend.expectOne('/api/vehicles').flush(null, unauthorized());

        expect(auth.logout).toHaveBeenCalled();
        expect(router.navigate).toHaveBeenCalledWith(['/']);
        expect(error).toBe(refreshError);
    });

    it('keeps the user logged in when the retried request fails after a successful refresh', () => {
        auth.refreshToken.mockImplementation(() => {
            token = 'access-2';
            return of({});
        });
        let error: HttpErrorResponse | undefined;
        http.get('/api/vehicles').subscribe({error: (e) => (error = e)});

        backend.expectOne('/api/vehicles').flush(null, unauthorized());
        backend.expectOne('/api/vehicles').flush('boom', {status: 500, statusText: 'Server Error'});

        expect(error?.status).toBe(500);
        expect(auth.logout).not.toHaveBeenCalled();
        expect(router.navigate).not.toHaveBeenCalled();
    });

    it('does not start a second refresh while one is in progress', () => {
        const refresh = new Subject<unknown>();
        auth.refreshToken.mockReturnValue(refresh);
        let secondError: HttpErrorResponse | undefined;

        http.get('/api/first').subscribe();
        http.get('/api/second').subscribe({error: (e) => (secondError = e)});

        backend.expectOne('/api/first').flush(null, unauthorized());
        backend.expectOne('/api/second').flush(null, unauthorized());

        expect(auth.refreshToken).toHaveBeenCalledTimes(1);
        expect(secondError?.status).toBe(401);

        // finish the pending refresh so the module-level flag is reset for other tests
        token = 'access-2';
        refresh.next({});
        refresh.complete();
        backend.expectOne('/api/first').flush({});
    });
});
