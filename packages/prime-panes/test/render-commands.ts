import type { BrowserCommand } from 'vitest/node';

interface ServerRender {
	render: (component: unknown) => { body: string };
}

/** Renders a fixture with Svelte's server renderer, through the same Vite pipeline the page uses. */
const renderOnServer: BrowserCommand<[fixturePath: string]> = async ({ project }, fixturePath) => {
	const { render } = (await project.vite.ssrLoadModule('svelte/server')) as ServerRender;
	const fixture = await project.vite.ssrLoadModule(fixturePath);
	return render(fixture.default).body;
};

type RenderCommands = {
	renderOnServer: (fixturePath: string) => Promise<string>;
};

export const renderCommands = { renderOnServer };

declare module 'vitest/browser' {
	// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- augmentation merges into an interface, which a type alias cannot do
	interface BrowserCommands extends RenderCommands {}
}
