import { SvelteMap } from 'svelte/reactivity';

interface PaneHost {
	/** The `slotKey` of the slot the host was last placed in. */
	placedKey: () => string | undefined;
	/** Moves the host out of its slot, into its pane's own element. */
	park: () => void;
}

/**
 * Pairs each pane's content, rendered once at the root, with the slot the layout renders for it.
 * Content moves between slots as a DOM node, so its component never remounts.
 */
export interface PaneHosts {
	attachSlot: (paneId: string, slot: HTMLElement) => () => void;
	findSlot: (paneId: string) => HTMLElement | undefined;
	registerHost: (paneId: string, host: PaneHost) => () => void;
	/**
	 * Parks every host whose slot the next render recreates. Svelte removes a destroyed slot from the
	 * page before any teardown runs, so a host still inside it would leave the page with it.
	 */
	parkMoved: (slotKeyOf: (paneId: string) => string | undefined) => void;
}

export function createPaneHosts(): PaneHosts {
	const slots = new SvelteMap<string, HTMLElement>();
	const hosts = new Map<string, PaneHost>();

	return {
		attachSlot: (paneId, slot) => {
			slots.set(paneId, slot);
			return () => {
				if (slots.get(paneId) === slot) slots.delete(paneId);
			};
		},
		findSlot: (paneId) => slots.get(paneId),
		registerHost: (paneId, host) => {
			hosts.set(paneId, host);
			return () => {
				if (hosts.get(paneId) === host) hosts.delete(paneId);
			};
		},
		parkMoved: (slotKeyOf) => {
			for (const [paneId, host] of hosts) {
				if (host.placedKey() !== slotKeyOf(paneId)) host.park();
			}
		}
	};
}
