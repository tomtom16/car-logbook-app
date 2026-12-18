import {TestBed} from '@angular/core/testing';
import {of} from 'rxjs';
import {AuthService} from './auth.service';
import {ApiService} from './api.service';
import {APP_CONSTANTS} from '@app/app.constants';

describe('AuthService', () => {
    let service: AuthService;
    let api: { login: ReturnType<typeof vi.fn>; refresh: ReturnType<typeof vi.fn> };

    beforeEach(() => {
        localStorage.clear();
        // Replace the real ApiService so no HTTP calls are made
        api = {login: vi.fn(), refresh: vi.fn()};
        TestBed.configureTestingModule({
            providers: [{provide: ApiService, useValue: api}],
        });
        service = TestBed.inject(AuthService);
    });

    it('is logged out when no token is stored', () => {
        expect(service.isLoggedIn()).toBe(false);
    });

    it('stores tokens and username in localStorage', () => {
        service.saveTokens('access', 'refresh');
        service.saveUsername('thomas');

        expect(service.isLoggedIn()).toBe(true);
        expect(service.getToken()).toBe('access');
        expect(service.getRefreshToken()).toBe('refresh');
        expect(service.getUsername()).toBe('thomas');
    });

    it('logout clears tokens, username and the selected vehicle', () => {
        service.saveTokens('access', 'refresh');
        service.saveUsername('thomas');
        localStorage.setItem(APP_CONSTANTS.MISC.CURRENT_VEHICLE_ID, 'v1');

        service.logout();

        expect(service.isLoggedIn()).toBe(false);
        expect(localStorage.getItem(APP_CONSTANTS.MISC.REFRESH_TOKEN)).toBeNull();
        expect(localStorage.getItem(APP_CONSTANTS.MISC.USERNAME)).toBeNull();
        expect(localStorage.getItem(APP_CONSTANTS.MISC.CURRENT_VEHICLE_ID)).toBeNull();
    });

    it('refreshToken sends the stored refresh token and saves the new tokens', () => {
        service.saveTokens('old-access', 'old-refresh');
        api.refresh.mockReturnValue(of({token: 'new-access', refreshToken: 'new-refresh'}));

        service.refreshToken().subscribe();

        expect(api.refresh).toHaveBeenCalledWith('old-refresh');
        expect(service.getToken()).toBe('new-access');
        expect(service.getRefreshToken()).toBe('new-refresh');
    });
});
