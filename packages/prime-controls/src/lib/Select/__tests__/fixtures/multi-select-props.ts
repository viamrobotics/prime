import type { ComponentProps, Snippet } from 'svelte';

import type { MultiSelect } from '../../multi-select.ts';

declare const parts: Snippet;

export const composed: MultiSelectProps = { children: parts };

export const childlessLabelled: MultiSelectProps = { label: 'Modes', placeholder: 'Pick modes' };

export const childlessAriaLabel: MultiSelectProps = { 'aria-label': 'Modes' };

export const childlessLabelledby: MultiSelectProps = { 'aria-labelledby': 'modes-label' };

export const childlessLabelledHinted: MultiSelectProps = { label: 'Modes', hint: 'Which apply' };

export const childlessHinted: MultiSelectProps = { 'aria-label': 'Modes', hint: 'Which apply' };

export const bound: MultiSelectProps = { label: 'Modes', value: ['move'] };

// @ts-expect-error a label and an aria-label cannot both name the trigger
export const labelledAndAriaLabel: MultiSelectProps = { label: 'Modes', 'aria-label': 'Modes' };

// @ts-expect-error a childless select needs an accessible name
export const childlessUnnamed: MultiSelectProps = { placeholder: 'Pick modes' };

// @ts-expect-error a hint is named from a label or aria-label, so aria-labelledby alone cannot take one
export const childlessLabelledbyHinted: MultiSelectProps = { 'aria-labelledby': 'm', hint: 'x' };

// @ts-expect-error children and a label cannot mix
export const composedWithLabel: MultiSelectProps = { children: parts, label: 'Modes' };

// @ts-expect-error the value is a list of strings
export const singleValue: MultiSelectProps = { label: 'Modes', value: 'move' };

type MultiSelectProps = ComponentProps<typeof MultiSelect>;
