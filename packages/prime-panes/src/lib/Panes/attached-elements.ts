export function createAttachedElements() {
	const elements = new Set<HTMLElement>();

	return {
		get latest() {
			return [...elements].at(-1);
		},
		attach: (element: HTMLElement) => {
			elements.add(element);
			return () => elements.delete(element);
		}
	};
}
