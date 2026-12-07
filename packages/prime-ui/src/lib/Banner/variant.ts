import {
	mdiAlertCircleOutline,
	mdiAlertOutline,
	mdiCheckCircleOutline,
	mdiInformationOutline
} from '@mdi/js';

/** `pending` has no glyph: its chip holds the spinner. */
export const GLYPHS: Record<Exclude<BannerVariant, 'pending'>, string> = {
	info: mdiInformationOutline,
	success: mdiCheckCircleOutline,
	warning: mdiAlertOutline,
	danger: mdiAlertCircleOutline
};

export const TONE_CLASSES: Record<BannerVariant, string> = {
	info: 'banner-info',
	success: 'banner-success',
	warning: 'banner-warning',
	danger: 'banner-danger',
	pending: 'banner-pending'
};

export const ROLES: Record<BannerVariant, 'status' | 'alert'> = {
	info: 'status',
	success: 'status',
	warning: 'alert',
	danger: 'alert',
	pending: 'status'
};

/** The tone of a `Banner`: which chip color and glyph it wears, and which live-region role it takes. `pending` wears a spinner for work still running. */
export type BannerVariant = 'info' | 'success' | 'warning' | 'danger' | 'pending';
