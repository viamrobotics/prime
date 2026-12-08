/**
 * Orders `ids` by when each first appeared, keeping the order `seen` holds and appending new ids.
 * A keyed `each` over the result never moves an existing element, which would take it out of the
 * page for a moment.
 */
export function orderByFirstSeen(seen: readonly string[], ids: readonly string[]): string[] {
	const present = new Set(ids);
	const known = new Set(seen);
	return [...seen.filter((id) => present.has(id)), ...ids.filter((id) => !known.has(id))];
}
