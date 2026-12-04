import { page } from 'vitest/browser';

export function queryItem(name: string) {
	return page.getByRole('treeitem', { name, exact: true });
}

export function queryControl(name: string) {
	return queryItem(name).getByRole('button').first();
}
