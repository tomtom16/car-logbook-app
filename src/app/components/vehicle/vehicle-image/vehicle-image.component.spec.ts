import {ComponentFixture, TestBed} from '@angular/core/testing';
import {VehicleImageComponent} from './vehicle-image.component';
import {text} from '../../../../testing/dom';

describe('VehicleImageComponent', () => {
    let fixture: ComponentFixture<VehicleImageComponent>;
    let el: HTMLElement;
    let urlCount: number;
    let createObjectURL: ReturnType<typeof vi.fn>;
    let revokeObjectURL: ReturnType<typeof vi.fn>;

    beforeEach(async () => {
        // jsdom does not implement object URLs
        urlCount = 0;
        createObjectURL = vi.fn(() => `blob:test/${++urlCount}`);
        revokeObjectURL = vi.fn();
        Object.assign(URL, {createObjectURL, revokeObjectURL});

        await TestBed.configureTestingModule({imports: [VehicleImageComponent]}).compileComponents();
        fixture = TestBed.createComponent(VehicleImageComponent);
        el = fixture.nativeElement;
    });

    async function setBlob(blob: Blob | undefined) {
        fixture.componentRef.setInput('blob', blob);
        await fixture.whenStable();
    }

    function clearButton(): HTMLButtonElement | null {
        return el.querySelector('button');
    }

    it('shows a placeholder text without an image', async () => {
        await fixture.whenStable();

        expect(text(el)).toBe('No image available');
        expect(el.querySelector('img')).toBeNull();
    });

    it('shows the image from the blob', async () => {
        await setBlob(new Blob(['x'], {type: 'image/png'}));

        expect(el.querySelector('img')?.getAttribute('src')).toBe('blob:test/1');
    });

    it('releases the previous object URL when the blob changes', async () => {
        await setBlob(new Blob(['a']));
        await setBlob(new Blob(['b']));

        expect(revokeObjectURL).toHaveBeenCalledWith('blob:test/1');
        expect(el.querySelector('img')?.getAttribute('src')).toBe('blob:test/2');
    });

    it('emits cleared and hides the image when Clear is clicked', async () => {
        const cleared = vi.fn();
        fixture.componentInstance.cleared.subscribe(cleared);
        await setBlob(new Blob(['x']));

        clearButton()!.click();
        await fixture.whenStable();

        expect(cleared).toHaveBeenCalledWith('blob:test/1');
        expect(revokeObjectURL).toHaveBeenCalledWith('blob:test/1');
        expect(el.querySelector('img')).toBeNull();
        expect(text(el)).toBe('No image available');
    });

    it('releases the object URL when destroyed', async () => {
        await setBlob(new Blob(['x']));

        fixture.destroy();

        expect(revokeObjectURL).toHaveBeenCalledWith('blob:test/1');
    });
});
