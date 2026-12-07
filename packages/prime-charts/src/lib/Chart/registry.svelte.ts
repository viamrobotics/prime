import { untrack } from 'svelte';

export interface Registry<TEntry> {
	readonly entries: readonly TEntry[];
	register: (entry: TEntry) => void;
}

/**
 * `register` adds the entry during component initialization and drops it when the calling
 * component unmounts.
 */
export function createRegistry<TEntry>(): Registry<TEntry> {
	let entries = $state.raw<readonly TEntry[]>([]);
	return {
		get entries() {
			return entries;
		},
		register: (entry) => {
			$effect(() => {
				// Untracked, so the effect never reruns, and registers the entry again, when the list changes.
				untrack(() => {
					entries = [...entries, entry];
				});

				return () => {
					entries = entries.filter((current) => current !== entry);
				};
			});
		}
	};
}
