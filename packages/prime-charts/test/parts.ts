export function queryPlot(container: Element): HTMLElement {
	return container.querySelector<HTMLElement>('[data-part="plot"]')!;
}

export function measurePlotBox(container: Element): DOMRect {
	return queryPlot(container).getBoundingClientRect();
}

export function queryReadout(container: Element): HTMLElement | null {
	return container.querySelector<HTMLElement>('[data-part="tooltip"]');
}

export function readReadoutLines(container: Element): (string | undefined)[] {
	return [...(queryReadout(container)?.children ?? [])].map((line) => line.textContent?.trim());
}

export function queryLabelNodes(container: Element, part: string): Element[] {
	return [...container.querySelectorAll(`.${part} span`)];
}

export function queryHtmlLayer(container: Element): HTMLElement {
	return container.querySelector<HTMLElement>('.layercake-layout-html')!;
}

export function readLayerPadding(container: Element): string {
	const { top, right, bottom, left } = queryHtmlLayer(container).style;
	return `${top} ${right} ${bottom} ${left}`;
}
