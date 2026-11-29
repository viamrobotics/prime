import { getContext, setContext } from 'svelte';

const TOGGLE_BUTTONS_KEY = Symbol('ToggleButtons');

interface ToggleButtonsContext {
	readonly hasEnabledSelection: boolean;
	/** Registers the item that is on. Returns the function that unregisters it. */
	reportSelected: (disabled: boolean) => () => void;
}

export const provideToggleButtons = (): ToggleButtonsContext => {
	let selected = $state.raw<{ disabled: boolean }>();

	return setContext<ToggleButtonsContext>(TOGGLE_BUTTONS_KEY, {
		get hasEnabledSelection() {
			return selected !== undefined && !selected.disabled;
		},
		reportSelected: (disabled) => {
			const entry = { disabled };
			selected = entry;
			return () => {
				if (selected === entry) selected = undefined;
			};
		}
	});
};

export const useToggleButtons = (): ToggleButtonsContext | undefined =>
	getContext<ToggleButtonsContext | undefined>(TOGGLE_BUTTONS_KEY);
