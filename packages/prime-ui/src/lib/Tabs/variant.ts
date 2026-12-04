export const DEFAULT_TABS_VARIANT: TabsVariant = 'underline';

export const LIST_CLASSES: Record<TabsVariant, string> = {
	underline: 'underline-tabs',
	file: 'file-tabs'
};

export const TRIGGER_CLASSES: Record<TabsVariant, string> = {
	underline: 'underline-tab',
	file: 'file-tab'
};

export const LANDING_SLOT_CLASSES: Record<TabsVariant, string> = {
	underline: 'mx-1 flex flex-none items-center self-center',
	file: 'file-tab-slot'
};

/** A `Tabs` strip's look: `underline` marks the selected tab with a line, `file` boxes each tab like an editor's file tabs. */
export type TabsVariant = 'underline' | 'file';
