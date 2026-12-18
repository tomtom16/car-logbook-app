/** Test doubles shared by page specs. */
import {Subject} from 'rxjs';

/** Router stand-in that records navigate() calls. */
export function mockRouter() {
    return {navigate: vi.fn(() => Promise.resolve(true))};
}

/**
 * A pending response: the test decides when it succeeds or fails,
 * like a real HTTP call that answers later.
 */
export class Pending<T> extends Subject<T> {
    succeed(value: T) {
        this.next(value);
        this.complete();
    }

    fail(error: unknown = new Error('request failed')) {
        this.error(error);
    }
}

/** A vi.fn that hands out a new Pending response per call; `last` is the most recent one. */
export function pendingFn<T>() {
    const calls: Pending<T>[] = [];
    const fn = vi.fn((..._args: any[]) => {
        const p = new Pending<T>();
        calls.push(p);
        return p;
    });
    // defineProperty keeps `last` a live getter (Object.assign would copy its value once)
    Object.defineProperty(fn, 'last', {get: () => calls[calls.length - 1]});
    return Object.assign(fn as typeof fn & { readonly last: Pending<T> }, {responses: calls});
}

/** Finds the inner <button> of a PrimeNG <p-button> by its label. */
export function pButton(root: HTMLElement, label: string): HTMLButtonElement | null {
    return root.querySelector(`p-button[label="${label}"] button`);
}
