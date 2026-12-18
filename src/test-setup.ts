/**
 * Global setup for unit tests (configured in angular.json -> test.options.setupFiles).
 *
 * Node 25+ defines its own `localStorage` global, which is undefined unless Node is
 * started with --localstorage-file, and it hides jsdom's implementation.
 * Install a simple in-memory Storage so tests behave the same on every Node version.
 */
class MemoryStorage implements Storage {
    private data = new Map<string, string>();

    get length(): number {
        return this.data.size;
    }

    clear(): void {
        this.data.clear();
    }

    getItem(key: string): string | null {
        return this.data.has(key) ? this.data.get(key)! : null;
    }

    key(index: number): string | null {
        return Array.from(this.data.keys())[index] ?? null;
    }

    removeItem(key: string): void {
        this.data.delete(key);
    }

    setItem(key: string, value: string): void {
        this.data.set(key, String(value));
    }
}

for (const name of ['localStorage', 'sessionStorage'] as const) {
    let works = false;
    try {
        works = typeof globalThis[name]?.getItem === 'function';
    } catch {
        // accessing Node's storage getter can throw
    }
    if (!works) {
        Object.defineProperty(globalThis, name, {value: new MemoryStorage(), configurable: true, writable: true});
    }
}
