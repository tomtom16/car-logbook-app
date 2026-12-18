import {ComponentFixture, TestBed} from '@angular/core/testing';
import {VehicleDetailsComponent} from './vehicle-details.component';
import {Gasoline, Vehicle} from '@app/api/car-logbook';
import {text} from '../../../../testing/dom';

describe('VehicleDetailsComponent', () => {
    let fixture: ComponentFixture<VehicleDetailsComponent>;
    let el: HTMLElement;

    const vehicle: Vehicle = {
        make: 'Skoda',
        model: 'Octavia',
        yearOfConstruction: '2019',
        licensePlate: 'W-12345A',
        gasoline: Gasoline.Diesel,
        power: {kw: 110, hp: 150},
        currentAge: 7,
        currentMileage: 123456,
    };

    async function render(data: Vehicle) {
        fixture.componentRef.setInput('data', data);
        await fixture.whenStable();
    }

    /** Text after the `<strong>` label in the paragraph that starts with it. */
    function field(label: string): string | undefined {
        const p = Array.from(el.querySelectorAll('p')).find((x) => x.querySelector('strong')?.textContent?.trim() === label);
        return p ? text(p).slice(label.length).trim() : undefined;
    }

    beforeEach(async () => {
        await TestBed.configureTestingModule({imports: [VehicleDetailsComponent]}).compileComponents();
        fixture = TestBed.createComponent(VehicleDetailsComponent);
        el = fixture.nativeElement;
    });

    it('shows the vehicle data', async () => {
        await render(vehicle);

        expect(field('Make:')).toBe('Skoda');
        expect(field('Model:')).toBe('Octavia');
        expect(field('Year of Construction:')).toBe('2019');
        expect(field('License Plate:')).toBe('W-12345A');
        expect(field('Age:')).toBe('7');
        expect(field('Mileage:')).toBe('123456');
    });

    it('shows power in kW and hp', async () => {
        await render(vehicle);

        const cells = Array.from(el.querySelectorAll('td')).map((td) => text(td));
        expect(cells).toEqual(['KW', 'HP', '110', '150']);
    });

    it('shows the gasoline type as a badge with the matching color', async () => {
        await render(vehicle);

        const badge = el.querySelector('p-badge');
        expect(text(badge)).toBe('DIESEL');
        expect(badge?.className).toContain('p-badge-contrast');
    });

    it('uses the fallback badge color when the gasoline type is missing', async () => {
        await render({...vehicle, gasoline: undefined});

        expect(el.querySelector('p-badge')?.className).toContain('p-badge-secondary');
    });
});
