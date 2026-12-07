import { mdiCheck, mdiContentCopy } from '@mdi/js';

export const COPIED_MS = 2000;

export const COPY_STATES = {
	idle: { label: 'Copy code', icon: mdiContentCopy, status: '' },
	copied: { label: 'Copied', icon: mdiCheck, status: 'Copied' },
	failed: { label: 'Copy failed', icon: mdiContentCopy, status: 'Copy failed' }
} as const;
