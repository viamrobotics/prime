import { getContext, setContext } from 'svelte';

const TRIGGER_NAME_KEY = Symbol('MenuTriggerName');

/** The id of a menu's trigger, which its panel names itself by. */
interface TriggerName {
	id: string;
}

export function provideTriggerName(initialId: string): TriggerName {
	const name = $state({ id: initialId });
	setContext(TRIGGER_NAME_KEY, name);
	return name;
}

export function useTriggerName(): TriggerName | undefined {
	return getContext<TriggerName | undefined>(TRIGGER_NAME_KEY);
}
