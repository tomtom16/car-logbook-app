/** Small DOM helpers shared by component specs. */

/** Text of the cell next to the `<strong>` label in a two-column details table. */
export function rowValue(root: HTMLElement, label: string): string | undefined {
    const rows = Array.from(root.querySelectorAll('tr'));
    const row = rows.find((r) => r.querySelector('strong')?.textContent?.trim() === label);
    return row?.querySelectorAll('td')[1]?.textContent?.trim();
}

/** Visible text of an element with whitespace collapsed. */
export function text(el: Element | null | undefined): string {
    return (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
}
