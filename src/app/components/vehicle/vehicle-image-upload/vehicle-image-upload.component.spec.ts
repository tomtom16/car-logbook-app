import {ComponentFixture, TestBed} from '@angular/core/testing';
import {VehicleImageUploadComponent} from './vehicle-image-upload.component';
import {text} from '../../../../testing/dom';

describe('VehicleImageUploadComponent', () => {
    let fixture: ComponentFixture<VehicleImageUploadComponent>;
    let el: HTMLElement;
    let alertSpy: ReturnType<typeof vi.fn>;
    let revokeObjectURL: ReturnType<typeof vi.fn>;

    beforeEach(async () => {
        // jsdom implements neither object URLs nor alert()
        let n = 0;
        revokeObjectURL = vi.fn();
        Object.assign(URL, {createObjectURL: vi.fn(() => `blob:test/${++n}`), revokeObjectURL});
        alertSpy = vi.fn();
        vi.stubGlobal('alert', alertSpy);

        await TestBed.configureTestingModule({imports: [VehicleImageUploadComponent]}).compileComponents();
        fixture = TestBed.createComponent(VehicleImageUploadComponent);
        el = fixture.nativeElement;
        await fixture.whenStable();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    function image(name = 'car.png', type = 'image/png') {
        return new File(['img'], name, {type});
    }

    /** Simulates picking a file in the hidden file input. */
    async function select(file: File) {
        const input = el.querySelector<HTMLInputElement>('input[type=file]')!;
        Object.defineProperty(input, 'files', {value: [file], configurable: true});
        input.dispatchEvent(new Event('change'));
        await fixture.whenStable();
    }

    function button(label: string): HTMLButtonElement | undefined {
        return Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) => text(b) === label);
    }

    it('starts with a hint and a Select Image button', () => {
        expect(text(el)).toContain('No photo for vehicle found');
        expect(button('Select Image')).toBeDefined();
        expect(el.querySelector('.preview')).toBeNull();
    });

    it('Select Image opens the file dialog', () => {
        const input = el.querySelector<HTMLInputElement>('input[type=file]')!;
        const click = vi.spyOn(input, 'click');

        button('Select Image')!.click();

        expect(click).toHaveBeenCalled();
    });

    it('accepts images only', () => {
        expect(el.querySelector('input[type=file]')?.getAttribute('accept')).toBe('image/*');
    });

    it('shows a preview with Confirm, Change and Cancel after choosing an image', async () => {
        await select(image());

        expect(el.querySelector('.preview img')?.getAttribute('src')).toBe('blob:test/1');
        expect(button('Confirm')).toBeDefined();
        expect(button('Change')).toBeDefined();
        expect(button('Cancel')).toBeDefined();
        expect(button('Select Image')).toBeUndefined();
    });

    it('rejects files that are not images', async () => {
        await select(image('notes.pdf', 'application/pdf'));

        expect(alertSpy).toHaveBeenCalledWith('Only image files are allowed!');
        expect(el.querySelector('.preview')).toBeNull();
    });

    it('emits the chosen file on Confirm', async () => {
        const confirmed = vi.fn();
        fixture.componentInstance.confirmed.subscribe(confirmed);
        const file = image();
        await select(file);

        button('Confirm')!.click();

        expect(confirmed).toHaveBeenCalledWith(file);
    });

    it('releases the old preview when a different image is chosen', async () => {
        await select(image('a.png'));
        await select(image('b.png'));

        expect(revokeObjectURL).toHaveBeenCalledWith('blob:test/1');
        expect(el.querySelector('.preview img')?.getAttribute('src')).toBe('blob:test/2');
    });

    it('Cancel discards the selection and returns to the start', async () => {
        await select(image());

        button('Cancel')!.click();
        await fixture.whenStable();

        expect(revokeObjectURL).toHaveBeenCalledWith('blob:test/1');
        expect(fixture.componentInstance.selectedFile).toBeUndefined();
        expect(el.querySelector('.preview')).toBeNull();
        expect(button('Select Image')).toBeDefined();
    });
});
