import { readFileSync } from "node:fs";
import path from "node:path";
import { compile, optimize } from "@tailwindcss/node";
import postcss, { AtRule, type Container, type Root, Rule } from "postcss";
import { beforeAll, describe, expect, it } from "vitest";

const packageDirectory = path.resolve(import.meta.dirname, "..");
const DARK_SCHEME_MEDIA = "(prefers-color-scheme: dark)";
const SHIPPED_CLASSES = [
  "button",
  "button-dark",
  "button-danger",
  "button-warning",
  "button-success",
  "button-info",
  "button-pending",
  "button-outline",
  "button-ghost",
  "button-group",
  "icon-button",
  "badge",
  "badge-success",
  "badge-warning",
  "badge-danger",
  "badge-pending",
  "badge-neutral",
  "pill",
  "pill-outline",
  "kbd",
  "underline-tabs",
  "underline-tab",
  "file-tabs",
  "file-tab",
  "file-tab-slot",
  "avatar",
  "progress-dots",
  "banner",
  "banner-info",
  "banner-success",
  "banner-warning",
  "banner-danger",
  "banner-pending",
  "banner-block",
  "banner-chip",
  "banner-title",
  "banner-description",
  "banner-actions",
  "banner-details",
  "banner-close",
  "banner-progress",
  "progress",
  "progress-info",
  "progress-success",
  "progress-warning",
  "progress-danger",
  "switch-info",
  "switch-success",
  "switch-warning",
  "switch-danger",
  "input",
  "input-compact",
  "button-compact",
  "button-xs",
  "readout",
  "readout-value",
  "readout-suffix",
  "readout-queued",
  "readout-pending",
  "readout-success",
  "readout-danger",
  "readout-warning",
  "range",
  "status-dot",
  "status-dot-info",
  "status-dot-warning",
  "status-dot-success",
  "status-dot-danger",
  "status-dot-disabled",
  "status-dot-hollow",
  "shadow-popover",
  "shadow-dialog",
  "focus-ring",
  "focus-ring-within",
  "text-display",
  "text-code",
  "divide-light",
  "divide-medium",
  "divide-dark",
  "popover-panel",
  "listbox-option",
  "listbox-heading",
  "input-button",
  "date-field",
  "date-segment",
  "calendar-nav",
  "calendar-weekday",
  "calendar-day",
  "calendar-day-range",
  "focus-ring-inset",
  "control-label",
  "field-grid",
  "field-row",
  "toast-stack-item",
];
const PANEL_CLASSES = SHIPPED_CLASSES.slice(
  SHIPPED_CLASSES.indexOf("popover-panel"),
);
const POPOVER_PANEL_INLINE =
  "rounded-sm border border-light bg-white shadow-popover".split(" ");
const LISTBOX_OPTION_INLINE =
  "flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-default outline-none select-none data-disabled:cursor-not-allowed data-disabled:text-disabled-dark data-highlighted:bg-light".split(
    " ",
  );
const LISTBOX_HEADING_INLINE =
  "px-2 py-1.5 text-xs font-medium text-subtle-2".split(" ");
const INPUT_BUTTON_INLINE =
  "inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm text-subtle-2 focus-ring transition-hover-colors hover:text-default disabled:cursor-not-allowed disabled:text-disabled-dark".split(
    " ",
  );
const DATE_FIELD_INLINE =
  "inline-flex input items-center gap-1 focus-ring-within data-[state=open]:border-gray-9".split(
    " ",
  );
const DATE_SEGMENT_LITERAL_INLINE =
  "rounded-sm tabular-nums outline-none aria-[valuetext=Empty]:text-subtle-2".split(
    " ",
  );
const DATE_SEGMENT_INLINE = [
  ...DATE_SEGMENT_LITERAL_INLINE,
  "px-0.5",
  "focus:bg-medium",
];
const CALENDAR_NAV_INLINE =
  "inline-flex size-7 cursor-pointer items-center justify-center rounded-sm text-subtle-2 transition-hover-colors focus-ring hover:bg-light hover:text-default data-disabled:cursor-not-allowed data-disabled:text-disabled-dark".split(
    " ",
  );
const CALENDAR_WEEKDAY_INLINE =
  "w-8 pb-1 text-xs font-normal text-subtle-2".split(" ");
const CALENDAR_DAY_INLINE =
  "inline-flex size-8 cursor-pointer items-center justify-center rounded-sm focus-ring not-data-disabled:not-data-selected:hover:bg-light data-today:font-semibold not-data-selected:data-today:text-heading data-outside-month:text-subtle-2 data-selected:bg-gray-9 data-selected:text-white data-disabled:cursor-not-allowed data-disabled:text-disabled-dark data-unavailable:line-through".split(
    " ",
  );
const CALENDAR_RANGE_DAY_INLINE =
  "inline-flex size-8 cursor-pointer items-center justify-center rounded-sm focus-ring not-data-disabled:not-data-selected:hover:bg-light data-today:font-semibold not-data-selected:data-today:text-heading data-outside-month:text-subtle-2 not-data-selection-start:not-data-selection-end:data-selected:bg-light not-data-selection-start:not-data-selection-end:data-highlighted:bg-light data-selection-start:bg-gray-9 data-selection-start:text-white data-selection-end:bg-gray-9 data-selection-end:text-white data-disabled:cursor-not-allowed data-disabled:text-disabled-dark data-unavailable:line-through".split(
    " ",
  );
const UNDERLINE_TABS_INLINE = "flex gap-4 border-b border-medium".split(" ");
const UNDERLINE_TAB_INLINE =
  "-mb-px cursor-pointer border-b-2 pt-2 pb-1.5 text-sm focus-ring border-transparent text-subtle-2 hover:text-default data-[state=active]:border-gray-9 data-[state=active]:font-semibold data-[state=active]:text-default data-[disabled]:cursor-not-allowed data-[disabled]:text-disabled-dark".split(
    " ",
  );
const FILE_TAB_SLOT_INLINE =
  "flex flex-none items-center self-stretch border-r border-gray-3 px-1".split(
    " ",
  );
const TAB_CONSUMER_OVERRIDES = [
  ["underline-tabs", "gap-2"],
  ["underline-tabs", "border-light"],
  ["underline-tab", "pt-1"],
  ["underline-tab", "text-base"],
  ["file-tab-slot", "px-2"],
] as const;
const PANEL_CONSUMER_OVERRIDES = [
  ["popover-panel", "rounded-md"],
  ["listbox-option", "px-4"],
  ["listbox-heading", "px-4"],
  ["input-button", "size-8"],
  ["date-field", "gap-2"],
  ["date-segment", "px-1"],
  ["calendar-nav", "size-8"],
  ["calendar-weekday", "w-40"],
  ["calendar-day", "size-9"],
] as const;
const BUTTON_COLORS = [
  "button-dark",
  "button-danger",
  "button-warning",
  "button-success",
  "button-info",
  "button-pending",
];
const solidFillOf = (tone: string) =>
  tone === "button-warning"
    ? "var(--color-warning-bright)"
    : "var(--button-dark)";
const BANNER_VARIANTS = [
  ["info", "var(--color-info-light)", "var(--color-info-dark)"],
  ["success", "var(--color-success-light)", "var(--color-success-dark)"],
  ["warning", "var(--color-warning-light)", "var(--color-warning-dark)"],
  ["danger", "var(--color-danger-light)", "var(--color-danger-dark)"],
  ["pending", "var(--color-pending-light)", "var(--color-pending-dark)"],
] as const;

const Z_LAYERS = [
  ["sticky", "100"],
  ["overlay", "1000"],
  ["dialog", "1100"],
  ["popover", "1200"],
  ["menu", "1200"],
  ["toast", "1300"],
  ["tooltip", "1400"],
  ["max", "9999"],
] as const;

const CANDIDATES = [
  "slider-thumb-w-3",
  "slider-thumb-h-3",
  "slider-track-h-1",
  "slider-thumb-w-foo",
  "slider-thumb-border-2",
  "slider-thumb-border-dashed",
  "slider-thumb-border-gray-9",
  "slider-thumb-border-sm",
  "scrollbar-gray-6",
  "scrollbar-w-3",
  "scrollbar-thumb-border-0",
  "scrollbar-thumb-border-[3px]",
  "scrollbar-thumb-border-gray-9",
  "scrollbar-thumb-border-sm",
  "scrollbar-thumb-border-nope",
  "dark:bg-gray-9",
  "table-data-cell",
  "table-cell",
  "bg-extralight",
  "bg-gray-0",
  "divide-y",
  "bg-heading",
  "data-highlighted:bg-danger-light",
  "px-4",
  "w-40",
  ...Z_LAYERS.map(([name]) => `z-${name}`),
  "z-50",
  "z-1150",
  "z-nope",
  "shadow-sm",
  "shadow-popover/50",
  "shadow-red-500",
  "shadow-color-popover",
  "text-default",
  ...POPOVER_PANEL_INLINE,
  ...LISTBOX_OPTION_INLINE,
  ...LISTBOX_HEADING_INLINE,
  ...INPUT_BUTTON_INLINE,
  ...DATE_FIELD_INLINE,
  ...DATE_SEGMENT_INLINE,
  ...CALENDAR_NAV_INLINE,
  ...CALENDAR_WEEKDAY_INLINE,
  ...CALENDAR_DAY_INLINE,
  ...CALENDAR_RANGE_DAY_INLINE,
  ...UNDERLINE_TABS_INLINE,
  ...UNDERLINE_TAB_INLINE,
  ...FILE_TAB_SLOT_INLINE,
  ...TAB_CONSUMER_OVERRIDES.map(([, consumer]) => consumer),
  ...PANEL_CONSUMER_OVERRIDES.map(([, consumer]) => consumer),
  ...SHIPPED_CLASSES,
];

const UNSET_SHADOW_LAYERS = "0 0 #0000, 0 0 #0000, 0 0 #0000, 0 0 #0000";
const ELEVATIONS = [
  ["sm", "0 4px 32px rgba(0, 0, 0, 0.06)", "0 4px 32px rgba(0, 0, 0, 0.4)"],
  [
    "popover",
    "0 4px 12px rgba(0, 0, 0, 0.08)",
    "0 4px 12px rgba(0, 0, 0, 0.4)",
  ],
  ["dialog", "0 8px 24px rgba(0, 0, 0, 0.12)", "0 8px 24px rgba(0, 0, 0, 0.5)"],
] as const;

const rulesOf = (
  container: Container,
  matches: (rule: Rule) => boolean,
): Rule[] => {
  const found: Rule[] = [];
  container.walkRules((rule) => {
    if (matches(rule)) found.push(rule);
  });
  return found;
};

const onlyRule = (root: Root, selectors: string): Rule => {
  const found = rulesOf(
    root,
    (rule) => rule.selectors.join(", ") === selectors,
  );
  expect(found).toHaveLength(1);
  return found[0]!;
};

const declarationsOf = (container: Container): Map<string, string> => {
  const declarations = new Map<string, string>();
  container.each((node) => {
    if (node.type === "decl") declarations.set(node.prop, node.value);
  });
  return declarations;
};

const declared = (root: Root, selector: string): Map<string, string> =>
  declarationsOf(onlyRule(root, selector));

const startsWithClass = (rule: Rule, name: string): boolean =>
  rule.selectors.some((selector) =>
    new RegExp(`^\\.${name}(?![\\w-])`).test(selector),
  );

const targetsChildrenOfClass = (rule: Rule, name: string): boolean =>
  rule.selectors.some((selector) =>
    new RegExp(`^:where\\(\\.${name}(?![\\w-])`).test(selector),
  );

const isContrastGuard = (condition: AtRule): boolean =>
  condition.name === "supports" &&
  condition.params.includes("contrast-color(red)");

const nestedOrHoistedContrastGuards = (
  root: Root,
  name: string,
): Container[] => {
  const guards: Container[] = [];
  root.walkAtRules("supports", (atRule) => {
    if (!isContrastGuard(atRule)) return;
    const nested = atRule.parent instanceof Rule;
    const owner = nested ? atRule.parent : atRule.first;
    if (owner instanceof Rule && owner.selector.startsWith(`.${name}:`)) {
      guards.push(nested ? atRule : owner);
    }
  });
  return guards;
};

const firstRuleIndex = (root: Root, name: string): number =>
  rulesOf(root, () => true).findIndex((rule) => startsWithClass(rule, name));

const enclosingMedia = (rule: Rule): string | undefined => {
  let ancestor: Container | undefined = rule.parent;
  while (ancestor) {
    if (ancestor instanceof AtRule && ancestor.name === "media") {
      return ancestor.params;
    }
    ancestor = ancestor.parent as Container | undefined;
  }
  return undefined;
};

const propertyNames = (rule: Rule): string[] =>
  [...declarationsOf(rule).keys()].sort();

const stripPrefix = (names: string[], prefix: string): string[] =>
  names
    .filter((name) => name.startsWith(prefix))
    .map((name) => `--${name.slice(prefix.length)}`)
    .sort();

interface CustomPropertyReference {
  name: string;
  fallback: string | undefined;
  start: number;
  end: number;
}

const firstCustomPropertyReference = (
  value: string,
): CustomPropertyReference | undefined => {
  const start = value.indexOf("var(");
  if (start === -1) return undefined;
  const open = start + "var".length;
  let depth = 0;
  let comma: number | undefined;
  for (let index = open; index < value.length; index++) {
    const character = value[index];
    if (character === "(") depth++;
    if (character === "," && depth === 1) comma ??= index;
    if (character === ")" && --depth === 0) {
      return {
        name: value.slice(open + 1, comma ?? index).trim(),
        fallback:
          comma === undefined
            ? undefined
            : value.slice(comma + 1, index).trim(),
        start,
        end: index + 1,
      };
    }
  }
  throw new Error(`unbalanced var() in ${value}`);
};

const resolveCustomProperties = (
  value: string,
  properties: Map<string, string>,
): string => {
  const reference = firstCustomPropertyReference(value);
  if (!reference) return value;
  const substitute = properties.get(reference.name) ?? reference.fallback;
  if (substitute === undefined) {
    throw new Error(`${reference.name} has no value and no fallback`);
  }
  return resolveCustomProperties(
    value.slice(0, reference.start) + substitute + value.slice(reference.end),
    properties,
  );
};

const THEME_ROOT = ":root, :host";

const themeRootDeclarations = (root: Root): Map<string, string> =>
  new Map(
    rulesOf(root, (rule) => rule.selectors.join(", ") === THEME_ROOT).flatMap(
      (rule) => [...declarationsOf(rule)],
    ),
  );

const registeredInitialValues = (root: Root): Map<string, string> => {
  const values = new Map<string, string>();
  root.walkAtRules("property", (property) => {
    const initial = declarationsOf(property).get("initial-value");
    if (initial !== undefined) values.set(property.params, initial);
  });
  return values;
};

const paintedBoxShadow = (root: Root, cascade: Container[]): string => {
  const properties = new Map([
    ...registeredInitialValues(root),
    ...themeRootDeclarations(root),
    ...declarationsOf(onlyRule(root, ":root")),
    ...cascade.flatMap((container) => [...declarationsOf(container)]),
  ]);
  const boxShadow = properties.get("box-shadow");
  if (boxShadow === undefined) throw new Error("no box-shadow in the cascade");
  return resolveCustomProperties(boxShadow, properties);
};

interface StyledElement {
  classes: readonly string[];
  states: readonly string[];
  parent?: StyledElement;
}

interface CascadeRule {
  selectors: string[];
  declarations: Map<string, string>;
  needsContrastColor: boolean;
}

type ThemeName = "light" | "dark";

const CLASS_SPECIFICITY = 1000;
const COMPOUND_STRIDE = 2;
const SRGB_LINEAR_THRESHOLD = 0.04045;
const SRGB_LINEAR_SLOPE = 12.92;
const SRGB_GAMMA_OFFSET = 0.055;
const SRGB_GAMMA = 2.4;
const LUMINANCE_WEIGHTS = [0.2126, 0.7152, 0.0722] as const;
const CONTRAST_FLARE = 0.05;
const MIN_TEXT_CONTRAST = 4.5;
const MIN_GLYPH_CONTRAST = 3;
const NESTING_OPENERS = new Set(["(", "["]);
const NESTING_CLOSERS = new Set([")", "]"]);
const LOGICAL_CORNERS = [
  "border-start-start-radius",
  "border-end-start-radius",
  "border-start-end-radius",
  "border-end-end-radius",
];

const splitSelectorList = (list: string): string[] => {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < list.length; index++) {
    const character = list[index]!;
    if (NESTING_OPENERS.has(character)) depth++;
    if (NESTING_CLOSERS.has(character)) depth--;
    if (character === "," && depth === 0) {
      parts.push(list.slice(start, index).trim());
      start = index + 1;
    }
  }
  parts.push(list.slice(start).trim());
  return parts;
};

const compoundsAndCombinators = (selector: string): string[] => {
  const tokens: string[] = [];
  let depth = 0;
  let current = "";
  let pendingCombinator: string | undefined;
  let isEscaped = false;
  for (const character of selector) {
    if (isEscaped || character === "\\") {
      isEscaped = !isEscaped;
      current += character;
      continue;
    }
    if (depth === 0 && (character === " " || character === ">")) {
      if (current) {
        tokens.push(current);
        current = "";
        pendingCombinator ??= " ";
      }
      if (character === ">") pendingCombinator = ">";
      continue;
    }
    if (pendingCombinator && tokens.length > 0) tokens.push(pendingCombinator);
    pendingCombinator = undefined;
    if (NESTING_OPENERS.has(character)) depth++;
    if (NESTING_CLOSERS.has(character)) depth--;
    current += character;
  }
  if (current) tokens.push(current);
  return tokens;
};

const simpleSelectors = (compound: string): string[] => {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  let isEscaped = false;
  for (const character of compound) {
    if (isEscaped || character === "\\") {
      isEscaped = !isEscaped;
      current += character;
      continue;
    }
    const startsSimple =
      character === "." || character === ":" || character === "[";
    if (depth === 0 && startsSimple && current && current !== ":") {
      parts.push(current);
      current = "";
    }
    if (NESTING_OPENERS.has(character)) depth++;
    if (NESTING_CLOSERS.has(character)) depth--;
    current += character;
  }
  if (current) parts.push(current);
  return parts;
};

const SELECTOR_LIST_PSEUDO = /^:(is|where|not)\((.*)\)$/;
const RELATIONAL_PSEUDO = /^:(has)\((.*)\)$/;
const TYPE_OR_PSEUDO_ELEMENT = /^([a-z]|::)/i;
const TYPE_SPECIFICITY = 1;
const ESCAPE = /\\(.)/g;

const matchesSimple = (simple: string, element: StyledElement): boolean => {
  if (simple === "*") return true;
  if (simple.startsWith(".")) {
    return element.classes.includes(simple.slice(1).replaceAll(ESCAPE, "$1"));
  }
  const listPseudo = SELECTOR_LIST_PSEUDO.exec(simple);
  if (listPseudo) {
    const anyMatch = splitSelectorList(listPseudo[2]!).some((selector) =>
      matchesSelector(selector, element),
    );
    return listPseudo[1] === "not" ? !anyMatch : anyMatch;
  }
  if (simple.startsWith(":")) return element.states.includes(simple.slice(1));
  return element.states.includes(simple);
};

const matchesFrom = (
  tokens: string[],
  index: number,
  element: StyledElement,
): boolean => {
  const matchesCompound = simpleSelectors(tokens[index]!).every((simple) =>
    matchesSimple(simple, element),
  );
  if (!matchesCompound) return false;
  if (index === 0) return true;
  if (tokens[index - 1] === ">") {
    return (
      element.parent !== undefined &&
      matchesFrom(tokens, index - COMPOUND_STRIDE, element.parent)
    );
  }
  for (let ancestor = element.parent; ancestor; ancestor = ancestor.parent) {
    if (matchesFrom(tokens, index - COMPOUND_STRIDE, ancestor)) return true;
  }
  return false;
};

const matchesSelector = (selector: string, element: StyledElement): boolean => {
  const tokens = compoundsAndCombinators(selector);
  return matchesFrom(tokens, tokens.length - 1, element);
};

const simpleSpecificity = (simple: string): number => {
  if (simple === "*") return 0;
  const listPseudo =
    SELECTOR_LIST_PSEUDO.exec(simple) ?? RELATIONAL_PSEUDO.exec(simple);
  if (listPseudo?.[1] === "where") return 0;
  if (listPseudo) {
    return Math.max(...splitSelectorList(listPseudo[2]!).map(specificityOf));
  }
  if (TYPE_OR_PSEUDO_ELEMENT.test(simple)) return TYPE_SPECIFICITY;
  return CLASS_SPECIFICITY;
};

const specificityOf = (selector: string): number =>
  compoundsAndCombinators(selector)
    .filter((token) => token !== ">" && token !== " ")
    .flatMap(simpleSelectors)
    .reduce((total, simple) => total + simpleSpecificity(simple), 0);

const isHoverMedia = (condition: AtRule): boolean =>
  condition.name === "media" && condition.params === "(hover: hover)";

const isContrastGuardOrHoverMedia = (condition: AtRule): boolean =>
  isContrastGuard(condition) || isHoverMedia(condition);

const utilityCascade = (
  root: Root,
  admits: (condition: AtRule) => boolean,
): CascadeRule[] => {
  const cascade: CascadeRule[] = [];
  root.walkAtRules("layer", (layer) => {
    if (layer.params !== "utilities") return;
    layer.walkRules((rule) => {
      const conditions: AtRule[] = [];
      let ancestor: Container | undefined = rule.parent;
      while (ancestor && ancestor !== layer) {
        if (ancestor instanceof AtRule) conditions.push(ancestor);
        ancestor = ancestor.parent as Container | undefined;
      }
      if (!conditions.every(admits)) return;
      cascade.push({
        selectors: rule.selectors,
        declarations: declarationsOf(rule),
        needsContrastColor: conditions.some(isContrastGuard),
      });
    });
  });
  return cascade;
};

const cascadedDeclarations = (
  cascade: CascadeRule[],
  element: StyledElement,
  hasContrastColor: boolean,
): Map<string, string> => {
  const matched = cascade.flatMap((rule) => {
    if (rule.needsContrastColor && !hasContrastColor) return [];
    const specificities = rule.selectors
      .filter((selector) => matchesSelector(selector, element))
      .map(specificityOf);
    return specificities.length === 0
      ? []
      : [{ rule, specificity: Math.max(...specificities) }];
  });
  matched.sort((first, second) => first.specificity - second.specificity);

  const style = new Map<string, string>();
  for (const { rule } of matched) {
    for (const [property, value] of rule.declarations) {
      const longhands =
        property === "border-radius" ? LOGICAL_CORNERS : [property];
      for (const longhand of longhands) style.set(longhand, value);
    }
  }
  return style;
};

const parseHex = (hex: string): [number, number, number] => {
  const digits = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(hex)?.[1];
  if (!digits) throw new Error(`${hex} is not a hex color`);
  const full =
    digits.length === 3
      ? [...digits].map((digit) => digit + digit).join("")
      : digits;
  return [0, 2, 4].map((offset) =>
    Number.parseInt(full.slice(offset, offset + 2), 16),
  ) as [number, number, number];
};

const relativeLuminance = (hex: string): number => {
  const linear = parseHex(hex).map((channel) => {
    const unit = channel / 255;
    return unit <= SRGB_LINEAR_THRESHOLD
      ? unit / SRGB_LINEAR_SLOPE
      : ((unit + SRGB_GAMMA_OFFSET) / (1 + SRGB_GAMMA_OFFSET)) ** SRGB_GAMMA;
  });
  return linear.reduce(
    (total, channel, index) => total + LUMINANCE_WEIGHTS[index]! * channel,
    0,
  );
};

const contrastRatio = (first: string, second: string): number => {
  const luminances = [relativeLuminance(first), relativeLuminance(second)];
  return (
    (Math.max(...luminances) + CONTRAST_FLARE) /
    (Math.min(...luminances) + CONTRAST_FLARE)
  );
};

const CONTRAST_COLOR_FUNCTION = /^contrast-color\((#[\da-f]+)\)$/i;

const paintedHex = (value: string): string => {
  const contrastColor = CONTRAST_COLOR_FUNCTION.exec(value);
  if (!contrastColor) return value;
  const fill = contrastColor[1]!;
  return contrastRatio("#fff", fill) >= contrastRatio("#000", fill)
    ? "#fff"
    : "#000";
};

interface PaintContext {
  cascade: CascadeRule[];
  theme: Map<string, string>;
  hasContrastColor: boolean;
}

const themeProperties = (root: Root, theme: ThemeName): Map<string, string> =>
  new Map([
    ...themeRootDeclarations(root),
    ...declarationsOf(onlyRule(root, ":root")),
    ...(theme === "dark" ? declarationsOf(onlyRule(root, ".dark")) : []),
  ]);

const inheritedCustomProperties = (
  context: PaintContext,
  element: StyledElement,
): Map<string, string> =>
  new Map([
    ...(element.parent
      ? inheritedCustomProperties(context, element.parent)
      : []),
    ...[
      ...cascadedDeclarations(
        context.cascade,
        element,
        context.hasContrastColor,
      ),
    ].filter(([property]) => property.startsWith("--")),
  ]);

const paintedColor = (
  context: PaintContext,
  element: StyledElement,
  property: "color" | "background-color" | "border-color",
): string => {
  const value = cascadedDeclarations(
    context.cascade,
    element,
    context.hasContrastColor,
  ).get(property);
  const inherits = property === "color" && (value ?? "inherit") === "inherit";
  if (inherits && element.parent) {
    return paintedColor(context, element.parent, "color");
  }
  if (value === undefined) throw new Error(`no ${property} in the cascade`);
  if (value.toLowerCase() === "currentcolor") {
    return paintedColor(context, element, "color");
  }
  return paintedHex(
    resolveCustomProperties(
      value,
      new Map([
        ...context.theme,
        ...inheritedCustomProperties(context, element),
      ]),
    ),
  );
};

const element = (
  classes: readonly string[],
  parent?: StyledElement,
): StyledElement => ({ classes, states: [], parent });

const groupedRow = (
  buttons: readonly {
    classes: readonly string[];
    states?: readonly string[];
  }[],
): StyledElement[] => {
  const group = element(["button-group"]);
  return buttons.map((button, index) => ({
    classes: button.classes,
    parent: group,
    states: [
      ...(button.states ?? []),
      ...(index === 0 ? ["first-child"] : []),
      ...(index === buttons.length - 1 ? ["last-child"] : []),
    ],
  }));
};

const subsetsOf = (states: readonly string[]): string[][] =>
  states.reduce<string[][]>(
    (subsets, state) => [
      ...subsets,
      ...subsets.map((subset) => [...subset, state]),
    ],
    [[]],
  );

const PAINTED_PROPERTIES = [
  "color",
  "background-color",
  "border-color",
] as const;
const DECLARED_PROPERTIES = [
  "font-weight",
  "text-decoration-line",
  "cursor",
  "padding-inline",
  "--tw-shadow",
] as const;

const paintedOrNone = (
  context: PaintContext,
  styled: StyledElement,
  property: (typeof PAINTED_PROPERTIES)[number],
): string =>
  property === "color" ||
  cascadedDeclarations(context.cascade, styled, true).has(property)
    ? paintedColor(context, styled, property)
    : "none";

const paintedStyle = (
  context: PaintContext,
  styled: StyledElement,
): Record<string, string> => {
  const declarations = cascadedDeclarations(context.cascade, styled, true);
  const properties = new Map([
    ...context.theme,
    ...inheritedCustomProperties(context, styled),
  ]);
  return Object.fromEntries([
    ...PAINTED_PROPERTIES.map((property) => [
      property,
      paintedOrNone(context, styled, property),
    ]),
    ...DECLARED_PROPERTIES.map((property) => {
      const value = declarations.get(property);
      return [
        property,
        value === undefined
          ? "none"
          : resolveCustomProperties(value, properties),
      ];
    }),
  ]);
};

const rulesNaming = (
  cascade: CascadeRule[],
  classes: readonly string[],
): CascadeRule[] =>
  cascade.filter((rule) =>
    rule.selectors.some((selector) => {
      const unescaped = selector.replaceAll(ESCAPE, "$1");
      return classes.some((name) => unescaped.includes(`.${name}`));
    }),
  );

const fillBehind = (context: PaintContext, styled: StyledElement): string => {
  if (
    cascadedDeclarations(context.cascade, styled, true).has("background-color")
  ) {
    return paintedColor(context, styled, "background-color");
  }
  if (!styled.parent) throw new Error("no fill behind the element");
  return fillBehind(context, styled.parent);
};

interface InlineEquivalence {
  name: string;
  classes: readonly string[];
  inline: readonly string[];
  fixedStates: readonly string[];
  states: readonly string[];
  isReachable: (states: readonly string[]) => boolean;
}

const EVERY_COMBINATION = () => true;
const SELECTION_END_STATES = ["[data-selection-start]", "[data-selection-end]"];
const endsAreSelected = (states: readonly string[]) =>
  states.includes("[data-selected]") ||
  !SELECTION_END_STATES.some((state) => states.includes(state));
const CALENDAR_DAY_STATES = [
  "[data-today]",
  "[data-outside-month]",
  "[data-selected]",
  "[data-disabled]",
  "[data-unavailable]",
  "hover",
];

const TAB_ATTRIBUTE_PAIRS = [
  ['[aria-selected="true"]', '[data-state="active"]'],
  ['[aria-disabled="true"]', "[data-disabled]"],
] as const;
const tabAttributesAgree = (states: readonly string[]) =>
  TAB_ATTRIBUTE_PAIRS.every(
    ([aria, data]) => states.includes(aria) === states.includes(data),
  );
const TAB_STATES = [...TAB_ATTRIBUTE_PAIRS.flat(), "hover", "focus-visible"];
const INLINE_TAB_CLASSES = ["underline-tabs", "underline-tab", "file-tab-slot"];

const EVERY_STATE_TIMEOUT_MS = 30_000;

const INLINE_EQUIVALENCES: InlineEquivalence[] = [
  {
    name: "popover-panel",
    classes: ["popover-panel"],
    inline: POPOVER_PANEL_INLINE,
    fixedStates: [],
    states: [],
    isReachable: EVERY_COMBINATION,
  },
  {
    name: "listbox-option",
    classes: ["listbox-option"],
    inline: LISTBOX_OPTION_INLINE,
    fixedStates: [],
    states: ["[data-highlighted]", "[data-disabled]"],
    isReachable: EVERY_COMBINATION,
  },
  {
    name: "listbox-heading",
    classes: ["listbox-heading"],
    inline: LISTBOX_HEADING_INLINE,
    fixedStates: [],
    states: [],
    isReachable: EVERY_COMBINATION,
  },
  {
    name: "input-button",
    classes: ["input-button"],
    inline: INPUT_BUTTON_INLINE,
    fixedStates: [],
    states: ["hover", "disabled"],
    isReachable: EVERY_COMBINATION,
  },
  {
    name: "date-field on an input frame",
    classes: ["input", "date-field"],
    inline: DATE_FIELD_INLINE,
    fixedStates: [],
    states: [
      '[data-state="open"]',
      "hover",
      '[aria-invalid="true"]',
      '[data-field-state="warn"]',
      "[data-readonly]",
      "[data-disabled]",
    ],
    isReachable: EVERY_COMBINATION,
  },
  {
    name: "date-segment for a literal",
    classes: ["date-segment"],
    inline: DATE_SEGMENT_LITERAL_INLINE,
    fixedStates: ['[data-segment="literal"]'],
    states: ['[aria-valuetext="Empty"]', "focus"],
    isReachable: EVERY_COMBINATION,
  },
  {
    name: "date-segment for a value",
    classes: ["date-segment"],
    inline: DATE_SEGMENT_INLINE,
    fixedStates: ['[data-segment="month"]'],
    states: ['[aria-valuetext="Empty"]', "focus"],
    isReachable: EVERY_COMBINATION,
  },
  {
    name: "calendar-nav",
    classes: ["calendar-nav"],
    inline: CALENDAR_NAV_INLINE,
    fixedStates: [],
    states: ["hover", "[data-disabled]"],
    isReachable: EVERY_COMBINATION,
  },
  {
    name: "calendar-weekday",
    classes: ["calendar-weekday"],
    inline: CALENDAR_WEEKDAY_INLINE,
    fixedStates: [],
    states: [],
    isReachable: EVERY_COMBINATION,
  },
  {
    name: "calendar-day",
    classes: ["calendar-day"],
    inline: CALENDAR_DAY_INLINE,
    fixedStates: [],
    states: CALENDAR_DAY_STATES,
    isReachable: EVERY_COMBINATION,
  },
  {
    name: "calendar-day with calendar-day-range",
    classes: ["calendar-day", "calendar-day-range"],
    inline: CALENDAR_RANGE_DAY_INLINE,
    fixedStates: [],
    states: [
      ...CALENDAR_DAY_STATES,
      ...SELECTION_END_STATES,
      "[data-highlighted]",
    ],
    isReachable: endsAreSelected,
  },
  {
    name: "underline-tabs",
    classes: ["underline-tabs"],
    inline: UNDERLINE_TABS_INLINE,
    fixedStates: [],
    states: [],
    isReachable: EVERY_COMBINATION,
  },
  {
    name: "underline-tab",
    classes: ["underline-tab"],
    inline: UNDERLINE_TAB_INLINE,
    fixedStates: [],
    states: TAB_STATES,
    isReachable: tabAttributesAgree,
  },
  {
    name: "file-tab-slot",
    classes: ["file-tab-slot"],
    inline: FILE_TAB_SLOT_INLINE,
    fixedStates: [],
    states: [],
    isReachable: EVERY_COMBINATION,
  },
];

describe("theme stylesheets compiled through Tailwind", () => {
  let emitted: Root;
  let unoptimized: Root;
  let themeDefaults: Map<string, string>;
  let cascade: CascadeRule[];
  let pointerCascade: CascadeRule[];

  beforeAll(async () => {
    const compiler = await compile(
      `@import "tailwindcss";\n@import "./tailwind-config.css";\n@import "./tailwind-config-dark.css";`,
      { base: packageDirectory, onDependency() {} },
    );
    const built = compiler.build([...CANDIDATES]);
    emitted = postcss.parse(optimize(built).code);
    unoptimized = postcss.parse(built);
    cascade = utilityCascade(emitted, isContrastGuard);
    pointerCascade = utilityCascade(emitted, isContrastGuardOrHoverMedia);

    themeDefaults = new Map();
    const source = postcss.parse(
      readFileSync(path.join(packageDirectory, "tailwind-config.css"), "utf8"),
    );
    source.walkAtRules("theme", (theme) => {
      for (const [name, value] of declarationsOf(theme)) {
        themeDefaults.set(name, value);
      }
    });
    for (const [name, value] of themeRootDeclarations(source)) {
      themeDefaults.set(name, value);
    }
  });

  it("emits the dark variant as a class rule and a media rule, both skipping .light", () => {
    const variantRules = rulesOf(emitted, (rule) =>
      rule.selector.startsWith(String.raw`.dark\:bg-gray-9`),
    );
    expect(variantRules).toHaveLength(2);

    const classRules = variantRules.filter(
      (rule) => enclosingMedia(rule) === undefined,
    );
    const mediaRules = variantRules.filter(
      (rule) => enclosingMedia(rule) === DARK_SCHEME_MEDIA,
    );
    expect(classRules).toHaveLength(1);
    expect(mediaRules).toHaveLength(1);

    expect(classRules[0]!.selector).toContain(".dark *");
    expect(classRules[0]!.selector).toContain(":not(.light, .light *)");
    expect(mediaRules[0]!.selector).not.toContain(".dark *");
    expect(mediaRules[0]!.selector).toContain(":not(.light, .light *)");

    expect(
      variantRules.map((rule) => declarationsOf(rule).get("background-color")),
    ).toStrictEqual(["var(--color-gray-9)", "var(--color-gray-9)"]);
  });

  it("assigns the same custom properties in .dark, .light, and the media scope as the --dark-* and --light-* definitions", () => {
    const rootNames = propertyNames(onlyRule(emitted, ":root"));
    const darkTokens = stripPrefix(rootNames, "--dark-");
    expect(darkTokens.length).toBeGreaterThan(0);

    expect(stripPrefix(rootNames, "--light-")).toEqual(darkTokens);
    expect(propertyNames(onlyRule(emitted, ".dark"))).toEqual(darkTokens);
    expect(propertyNames(onlyRule(emitted, ".light"))).toEqual(darkTokens);
    expect(propertyNames(onlyRule(emitted, ":root:not(.light)"))).toEqual(
      darkTokens,
    );
  });

  it("reassigns every color token in .dark except the four pixel illustration colors", () => {
    const reassigned = new Set(propertyNames(onlyRule(emitted, ".dark")));

    const fixed = [...themeDefaults.keys()]
      .filter((name) => name.startsWith("--color-") && !reassigned.has(name))
      .sort();

    expect(fixed).toStrictEqual([
      "--color-pixel-blue",
      "--color-pixel-green",
      "--color-pixel-red",
      "--color-pixel-teal",
    ]);
  });

  it("restores the light default through .light", () => {
    const rootDeclarations = declarationsOf(onlyRule(emitted, ":root"));
    const emittedTheme = themeRootDeclarations(emitted);

    expect(
      declarationsOf(onlyRule(emitted, ".light")).get("--color-heading"),
    ).toBe("var(--light-color-heading)");
    expect(emittedTheme.get("--color-heading")).toBe("#131414");
    expect(rootDeclarations.get("--light-color-heading")).toBe(
      emittedTheme.get("--color-heading"),
    );
  });

  it("holds every --light-* value equal to its default in tailwind-config.css", () => {
    const lightDefaults = [...declarationsOf(onlyRule(unoptimized, ":root"))]
      .filter(([name]) => name.startsWith("--light-"))
      .map(([name, value]) => [`--${name.slice("--light-".length)}`, value]);
    expect(lightDefaults.length).toBeGreaterThan(0);

    const expected = lightDefaults.map(([name]) => [
      name,
      themeDefaults.get(name!),
    ]);
    expect(Object.fromEntries(lightDefaults)).toStrictEqual(
      Object.fromEntries(expected),
    );
  });

  describe("chart colors", () => {
    const seriesIndices = (names: Iterable<string>, prefix: string) =>
      [...names]
        .map((name) => new RegExp(`^${prefix}chart-series-(\\d+)$`).exec(name))
        .filter((match) => match !== null)
        .map((match) => Number(match[1]))
        .toSorted((first, second) => first - second);

    const darkTokens = () => declarationsOf(onlyRule(unoptimized, ":root"));
    const series = (values: Map<string, string>, prefix: string) =>
      seriesIndices(values.keys(), prefix).map(
        (index) =>
          [index, values.get(`${prefix}chart-series-${index}`)!] as const,
      );

    it("defines series 1 through 7 in both themes", () => {
      const expected = [1, 2, 3, 4, 5, 6, 7];
      expect(seriesIndices(themeDefaults.keys(), "--color-")).toStrictEqual(
        expected,
      );
      expect(seriesIndices(darkTokens().keys(), "--dark-color-")).toStrictEqual(
        expected,
      );
    });

    it("holds every series color at 3:1 against its theme background", () => {
      const dark = darkTokens();
      const ratios = Object.fromEntries([
        ...series(themeDefaults, "--color-").map(
          ([index, value]) =>
            [
              `light series ${index}`,
              contrastRatio(value, themeDefaults.get("--color-white")!),
            ] as const,
        ),
        ...series(dark, "--dark-color-").map(
          ([index, value]) =>
            [
              `dark series ${index}`,
              contrastRatio(value, dark.get("--dark-color-white")!),
            ] as const,
        ),
      ]);

      expect(
        Object.entries(ratios).filter(
          ([, ratio]) => ratio < MIN_GLYPH_CONTRAST,
        ),
        JSON.stringify(ratios),
      ).toStrictEqual([]);
    });

    it("holds the axis label at 4.5:1 against its theme background", () => {
      const dark = darkTokens();

      expect(
        contrastRatio(
          themeDefaults.get("--color-chart-axis-label")!,
          themeDefaults.get("--color-white")!,
        ),
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(
          dark.get("--dark-color-chart-axis-label")!,
          dark.get("--dark-color-white")!,
        ),
      ).toBeGreaterThanOrEqual(4.5);
    });
  });

  it("orders the .light rule after the .dark rule", () => {
    const allRules = rulesOf(emitted, () => true);
    const darkIndex = allRules.indexOf(onlyRule(emitted, ".dark"));
    const lightIndex = allRules.indexOf(onlyRule(emitted, ".light"));
    expect(darkIndex).toBeGreaterThanOrEqual(0);
    expect(lightIndex).toBeGreaterThan(darkIndex);
  });

  it("derives bg-extralight from gray-0, which adapts in dark", () => {
    const [extralight] = rulesOf(emitted, (rule) =>
      rule.selectors.includes(".bg-extralight"),
    );
    expect(declarationsOf(extralight!).get("background-color")).toBe(
      "var(--color-gray-0)",
    );
    expect(themeRootDeclarations(emitted).get("--color-gray-0")).toBe(
      "#fbfbfc",
    );
    expect(
      declarationsOf(onlyRule(emitted, ".dark")).get("--color-gray-0"),
    ).toBe("var(--dark-color-gray-0)");
  });

  it.each([
    ["divide-light", "var(--color-gray-3)"],
    ["divide-medium", "var(--color-gray-4)"],
    ["divide-dark", "var(--color-gray-8)"],
  ])(
    "colors all but the last child of a divide-y %s parent with %s, the gray of its border-* twin",
    (divider, color) => {
      const parent = element(["divide-y", divider]);
      const borderColor = (states: string[]) =>
        cascadedDeclarations(
          cascade,
          { classes: [], states, parent },
          true,
        ).get("border-color");

      expect([borderColor([]), borderColor(["last-child"])]).toStrictEqual([
        color,
        undefined,
      ]);
    },
  );

  it("darkens light subtle-2 below gray-7 to a text-grade value and keeps the dark value", () => {
    const emittedTheme = themeRootDeclarations(emitted);

    expect(
      emittedTheme.get("--color-subtle-2"),
      "#6e7074 holds 4.5:1 on gray-1, the darkest surface subtle-2 text sits on",
    ).toBe("#6e7074");
    expect(emittedTheme.get("--color-gray-7")).toBe("#7a7c80");
    expect(
      declarationsOf(onlyRule(emitted, ":root")).get("--dark-color-subtle-2"),
    ).toBe("#9c9ca4");
  });

  it("emits every named z layer as z-index: var(--z-<name>) over its token value", () => {
    const layers = Z_LAYERS.map(([name]) => [
      name,
      declared(unoptimized, `.z-${name}`).get("z-index"),
      themeDefaults.get(`--z-${name}`),
    ]);

    expect(layers).toStrictEqual(
      Z_LAYERS.map(([name, value]) => [name, `var(--z-${name})`, value]),
    );
  });

  it("emits bare z numbers through Tailwind's own utility", () => {
    expect(declarationsOf(onlyRule(unoptimized, ".z-50")).get("z-index")).toBe(
      "50",
    );
    expect(
      declarationsOf(onlyRule(unoptimized, ".z-1150")).get("z-index"),
    ).toBe("1150");
  });

  it("sizes slider parts from the bare spacing scale", () => {
    const valueOf = (
      name: string,
      pseudo: string,
      property: string,
    ): string | undefined => {
      const [nested] = rulesOf(
        onlyRule(unoptimized, `.${name}`),
        (rule) => rule.selector === `&${pseudo}`,
      );
      return declarationsOf(nested!).get(property);
    };
    const webkitThumb = "::-webkit-slider-thumb";
    expect(valueOf("slider-thumb-w-3", webkitThumb, "width")).toBe(
      "calc(var(--spacing) * 3)",
    );
    expect(valueOf("slider-thumb-w-3", "::-moz-range-thumb", "width")).toBe(
      "calc(var(--spacing) * 3)",
    );
    expect(valueOf("slider-thumb-h-3", webkitThumb, "height")).toBe(
      "calc(var(--spacing) * 3)",
    );
    expect(valueOf("slider-thumb-h-3", webkitThumb, "margin-top")).toBe(
      "calc(calc(var(--spacing) * 3) / -2)",
    );
    expect(
      valueOf("slider-track-h-1", "::-webkit-slider-runnable-track", "height"),
    ).toBe("calc(var(--spacing) * 1)");
  });

  it("emits no rule for an unknown slider thumb size", () => {
    expect(
      rulesOf(unoptimized, (rule) =>
        startsWithClass(rule, "slider-thumb-w-foo"),
      ),
    ).toHaveLength(0);
  });

  it("defines each utility name once, because Tailwind 4.1 keeps only the first definition", () => {
    const source = postcss.parse(
      readFileSync(path.join(packageDirectory, "tailwind-config.css"), "utf8"),
    );
    const seen = new Set<string>();
    const repeated = new Set<string>();
    source.walkAtRules("utility", (utility) => {
      (seen.has(utility.params) ? repeated : seen).add(utility.params);
    });
    expect([...repeated]).toEqual([]);
  });

  const thumbBorder = (name: string, pseudo: string): Map<string, string> => {
    const [nested] = rulesOf(
      onlyRule(unoptimized, `.${name.replaceAll(/[[\]]/g, String.raw`\$&`)}`),
      (rule) => rule.selector === `&${pseudo}`,
    );
    return declarationsOf(nested!);
  };

  it("sets a scrollbar thumb border's radius, width, and color from one utility name", () => {
    const scrollbarThumb = "::-webkit-scrollbar-thumb";

    const borders = [
      "scrollbar-thumb-border-sm",
      "scrollbar-thumb-border-0",
      "scrollbar-thumb-border-[3px]",
      "scrollbar-thumb-border-gray-9",
    ].map((name) => Object.fromEntries(thumbBorder(name, scrollbarThumb)));

    expect(borders).toStrictEqual([
      { "border-radius": "var(--radius-sm)" },
      { "border-width": "calc(0 * 1px)" },
      { "border-width": "3px" },
      { "border-color": "var(--color-gray-9)" },
    ]);
  });

  it.each(["::-webkit-slider-thumb", "::-moz-range-thumb"])(
    "sets the %s border's width, style, color, and radius from one utility name",
    (sliderThumb) => {
      const borders = [
        "slider-thumb-border-2",
        "slider-thumb-border-dashed",
        "slider-thumb-border-gray-9",
        "slider-thumb-border-sm",
      ].map((name) => Object.fromEntries(thumbBorder(name, sliderThumb)));

      expect(borders).toStrictEqual([
        { "border-width": "calc(2 * 1px)" },
        { "border-style": "dashed" },
        { "border-color": "var(--color-gray-9)" },
        { "border-radius": "var(--radius-sm)" },
      ]);
    },
  );

  it("emits no rule for an unknown thumb border value", () => {
    expect(
      rulesOf(unoptimized, (rule) =>
        startsWithClass(rule, "scrollbar-thumb-border-nope"),
      ),
    ).toHaveLength(0);
  });

  it("emits no rule for an unknown z name", () => {
    expect(
      rulesOf(unoptimized, (rule) => startsWithClass(rule, "z-nope")),
    ).toHaveLength(0);
  });

  it("emits a rule for every shipped class", () => {
    const missing = SHIPPED_CLASSES.filter(
      (name) =>
        rulesOf(
          emitted,
          (rule) =>
            startsWithClass(rule, name) || targetsChildrenOfClass(rule, name),
        ).length === 0,
    );

    expect(missing).toStrictEqual([]);
  });

  describe("table cells", () => {
    const rulesNaming = (name: string) =>
      rulesOf(emitted, (rule) => rule.selectors.includes(`.${name}`));

    it("styles table-data-cell with the cell rules", () => {
      const rules = rulesNaming("table-data-cell");
      expect(rules).toHaveLength(1);
      const declarations = declarationsOf(rules[0]!);
      expect(declarations.get("min-height")).toBe("calc(var(--spacing) * 12)");
      expect(declarations.get("border-bottom-width")).toBe("1px");
    });

    it("leaves display to Tailwind core on table-data-cell", () => {
      const displays = rulesNaming("table-data-cell").filter((rule) =>
        declarationsOf(rule).has("display"),
      );
      expect(displays).toStrictEqual([]);
    });
  });

  it("draws the focus ring on .button:focus-visible", () => {
    const [ring] = rulesOf(
      emitted,
      (rule) => rule.selector === ".button:focus-visible",
    );
    const declarations = declarationsOf(ring!);
    expect(declarations.get("outline-style")).toBe("solid");
    expect(declarations.get("outline-width")).toBe("2px");
    expect(declarations.get("outline-color")).toBe("var(--color-link)");
    expect(declarations.get("outline-offset")).toBe("2px");
  });

  it("emits .button before .px-4 so a later utility wins", () => {
    const buttonIndex = firstRuleIndex(emitted, "button");
    const paddingIndex = firstRuleIndex(emitted, "px-4");
    expect(buttonIndex).toBeGreaterThanOrEqual(0);
    expect(paddingIndex).toBeGreaterThan(buttonIndex);
  });

  it.each([...INLINE_TAB_CLASSES, "file-tabs", "file-tab", ...PANEL_CLASSES])(
    "emits .%s with no !important",
    (name) => {
      const rules = rulesOf(emitted, (rule) => startsWithClass(rule, name));
      const important: string[] = [];
      for (const rule of rules) {
        rule.walkDecls((declaration) => {
          if (declaration.important) {
            important.push(`${rule.selector} ${declaration.prop}`);
          }
        });
      }

      expect(rules.length).toBeGreaterThan(0);
      expect(important).toStrictEqual([]);
    },
  );

  it("emits .file-tab before .w-40 so a consumer width wins", () => {
    const tabIndex = firstRuleIndex(emitted, "file-tab");
    const widthIndex = firstRuleIndex(emitted, "w-40");
    expect(tabIndex).toBeGreaterThanOrEqual(0);
    expect(widthIndex).toBeGreaterThan(tabIndex);
  });

  it.each(
    (["light", "dark"] as const).flatMap((theme) => [
      [theme, "rest", []],
      [theme, "hovered", ["hover"]],
      [theme, "selected", ['[aria-selected="true"]']],
      [theme, "disabled", ['[aria-disabled="true"]']],
    ]) as [ThemeName, string, string[]][],
  )(
    "holds the %s theme .file-tab %s text at 4.5:1 on its fill",
    (theme, state, states) => {
      const strip = element(["file-tabs"]);
      const tab: StyledElement = {
        classes: ["file-tab"],
        states,
        parent: strip,
      };
      const context: PaintContext = {
        cascade,
        theme: themeProperties(emitted, theme),
        hasContrastColor: true,
      };
      const fill =
        state === "rest" || state === "disabled"
          ? paintedColor(context, strip, "background-color")
          : paintedColor(context, tab, "background-color");

      expect(
        contrastRatio(paintedColor(context, tab, "color"), fill),
      ).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    },
  );

  it.each(["button", "input", "icon-button", "input-button", "calendar-nav"])(
    "keeps outline-color out of the .%s transition so the focus ring does not fade",
    (name) => {
      const properties = resolveCustomProperties(
        cascadedDeclarations(
          cascade,
          { classes: [name], states: [] },
          true,
        ).get("transition-property") ?? "",
        themeProperties(emitted, "light"),
      )
        .split(",")
        .map((property) => property.trim());

      expect(properties).not.toContain("outline-color");
      expect(properties).not.toContain("all");
      expect(properties).toContain("background-color");
      expect(properties).toContain("color");
    },
  );

  it("sizes scrollbar-w-3 from the spacing scale through the bare integer form", () => {
    const width = (name: string) =>
      rulesOf(emitted, (rule) => startsWithClass(rule, name)).flatMap((rule) =>
        rule.nodes.flatMap((node) =>
          node.type === "decl" && node.prop === "width" ? [node.value] : [],
        ),
      );

    expect(width("scrollbar-w-3")).toStrictEqual(["calc(var(--spacing) * 3)"]);
  });

  const fileTabContrastRatios = (theme: ThemeName) => {
    const strip = element(["file-tabs"]);
    const properties = themeProperties(emitted, theme);
    const context: PaintContext = {
      cascade,
      theme: properties,
      hasContrastColor: true,
    };
    const selected: StyledElement = {
      classes: ["file-tab"],
      states: ['[aria-selected="true"]'],
      parent: strip,
    };
    const unselected: StyledElement = {
      classes: ["file-tab"],
      states: [],
      parent: strip,
    };
    const painted = (tab: StyledElement, property: string) =>
      paintedHex(
        resolveCustomProperties(
          cascadedDeclarations(cascade, tab, true).get(property) ?? "",
          properties,
        ),
      );
    const focused = (tab: StyledElement): StyledElement => ({
      ...tab,
      states: [...tab.states, "focus-visible"],
    });
    const selectedFill = paintedColor(context, selected, "background-color");
    const unselectedFill = paintedColor(context, strip, "background-color");
    const topLine = painted(selected, "border-top-color");
    const outline = (tab: StyledElement) =>
      painted(focused(tab), "outline-color");

    return {
      topLineOnSelected: contrastRatio(topLine, selectedFill),
      topLineOnUnselected: contrastRatio(topLine, unselectedFill),
      outlineOnSelected: contrastRatio(outline(selected), selectedFill),
      outlineOnUnselected: contrastRatio(outline(unselected), unselectedFill),
    };
  };

  it.each(["light", "dark"] as const)(
    "holds the %s theme .file-tab top line and focus outline at 3:1 on the selected and unselected fills",
    (theme) => {
      const ratios = fileTabContrastRatios(theme);

      expect(
        Object.entries(ratios).filter(
          ([, ratio]) => ratio < MIN_GLYPH_CONTRAST,
        ),
        JSON.stringify(ratios),
      ).toStrictEqual([]);
    },
  );

  it("rings a focused .file-tab exactly as a focused .focus-ring-inset", () => {
    const outlineOf = (classes: string[], parent?: StyledElement) =>
      Object.fromEntries(
        [
          ...cascadedDeclarations(
            cascade,
            { classes, states: ["focus-visible"], parent },
            true,
          ),
        ].filter(([property]) => property.includes("outline")),
      );

    const tab = outlineOf(["file-tab"], element(["file-tabs"]));

    expect(tab).toStrictEqual({
      "--tw-outline-style": "solid",
      "outline-style": "solid",
      "outline-width": "2px",
      "outline-color": "var(--color-link)",
      "outline-offset": "calc(2px * -1)",
    });
    expect(tab).toStrictEqual(outlineOf(["focus-ring-inset"]));
  });

  const statementsOnUtilityElement = (name: string): string[] => {
    const source = postcss.parse(
      readFileSync(path.join(packageDirectory, "tailwind-config.css"), "utf8"),
    );
    const statements: string[] = [];
    source.walkAtRules("utility", (utility) => {
      if (utility.params !== name) return;
      utility.walk((node) => {
        const isOnElement =
          node.parent === utility ||
          (node.parent instanceof Rule &&
            !node.parent.selector.startsWith("& "));
        if (!isOnElement) return;
        if (node.type === "decl") {
          statements.push(`${node.prop}: ${node.value}`);
        }
        if (node.type === "atrule" && node.name === "apply") {
          statements.push(...node.params.split(/\s+/));
        }
      });
    });
    return statements;
  };

  it("draws the .file-tab ring through focus-ring-inset with no outline of its own", () => {
    const statements = statementsOnUtilityElement("file-tab");

    expect(statements).toContain("focus-ring-inset");
    expect(
      statements.filter((statement) => statement.includes("outline")),
    ).toStrictEqual([]);
  });

  it("insets the focus ring of an .icon-button inside a .file-tab and keeps it outset elsewhere", () => {
    const tab = element(["file-tab"], element(["file-tabs"]));
    const offset = (parent?: StyledElement) =>
      cascadedDeclarations(
        cascade,
        { classes: ["icon-button"], states: ["focus-visible"], parent },
        true,
      ).get("outline-offset");

    expect([offset(tab), offset()]).toStrictEqual(["calc(2px * -1)", "2px"]);
  });

  it("draws a transparent bottom border on the selected .file-tab and gray-3 on a rest one", () => {
    const strip = element(["file-tabs"]);
    const bottom = (states: string[]) =>
      cascadedDeclarations(
        cascade,
        { classes: ["file-tab"], states, parent: strip },
        true,
      ).get("border-bottom-color");

    expect([bottom(['[aria-selected="true"]']), bottom([])]).toStrictEqual([
      "#0000",
      "var(--color-gray-3)",
    ]);
  });

  it("draws a 1px gray-3 right border on a .file-tab", () => {
    const declarations = cascadedDeclarations(
      cascade,
      { classes: ["file-tab"], states: [], parent: element(["file-tabs"]) },
      true,
    );

    expect([
      declarations.get("border-right-width"),
      declarations.get("border-right-color"),
    ]).toStrictEqual(["1px", "var(--color-gray-3)"]);
  });

  it.each(["light", "dark"] as const)(
    "draws the same separator on a .file-tab-slot as on a .file-tab in the %s theme",
    (theme) => {
      const strip = element(["file-tabs"]);
      const properties = themeProperties(emitted, theme);
      const separator = (classes: string[]) => {
        const declarations = cascadedDeclarations(
          cascade,
          { classes, states: [], parent: strip },
          true,
        );
        const color =
          declarations.get("border-right-color") ??
          declarations.get("border-color") ??
          "";
        return [
          declarations.get("border-right-width"),
          declarations.get("border-right-style"),
          resolveCustomProperties(color, properties),
        ];
      };

      expect(separator(["file-tab-slot"])).toStrictEqual(
        separator(["file-tab"]),
      );
    },
  );

  it.each(
    (["light", "dark"] as const).flatMap((theme) => [
      [theme, "rest", []],
      [theme, "hovered", ["hover"]],
      [theme, "selected", ['[aria-selected="true"]']],
    ]) as [ThemeName, string, string[]][],
  )(
    "holds the %s theme .underline-tab %s text at 4.5:1 on a bg-white surface",
    (theme, _state, states) => {
      const context: PaintContext = {
        cascade: pointerCascade,
        theme: themeProperties(emitted, theme),
        hasContrastColor: true,
      };
      const surface = element(["bg-white", "text-default"]);
      const tab: StyledElement = {
        classes: ["underline-tab"],
        states,
        parent: element(["underline-tabs"], surface),
      };

      expect(
        contrastRatio(
          paintedColor(context, tab, "color"),
          fillBehind(context, tab),
        ),
      ).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    },
  );

  it.each(
    INLINE_EQUIVALENCES.filter(({ name }) =>
      INLINE_TAB_CLASSES.includes(name),
    ).flatMap((equivalence) =>
      (["light", "dark"] as const).flatMap((theme) =>
        (["hover-capable", "touch"] as const).map(
          (pointer) => [equivalence.name, theme, pointer, equivalence] as const,
        ),
      ),
    ),
  )(
    "declares on .%s exactly the values the inline list declared, in every state, in the %s theme, on a %s device",
    (_name, theme, pointer, equivalence) => {
      const parent = element(["text-default"]);
      const rules = rulesNaming(
        pointer === "hover-capable" ? pointerCascade : cascade,
        [...equivalence.classes, ...equivalence.inline],
      );
      const properties = new Map([
        ...registeredInitialValues(emitted),
        ...themeProperties(emitted, theme),
      ]);
      const resolved = (classes: readonly string[], states: string[]) =>
        Object.fromEntries(
          [...cascadedDeclarations(rules, { classes, states, parent }, true)]
            .map(([property, value]) => [
              property,
              resolveCustomProperties(value, properties),
            ])
            .sort(([first], [second]) => first!.localeCompare(second!)),
        );
      const mismatches = subsetsOf(equivalence.states)
        .filter(equivalence.isReachable)
        .flatMap((states) => {
          const declared = resolved(equivalence.classes, states);
          const inline = resolved(equivalence.inline, states);
          return JSON.stringify(declared) === JSON.stringify(inline)
            ? []
            : [{ states, declared, inline }];
        });

      expect(mismatches).toStrictEqual([]);
    },
    EVERY_STATE_TIMEOUT_MS,
  );

  it.each([...TAB_CONSUMER_OVERRIDES, ...PANEL_CONSUMER_OVERRIDES])(
    "emits .%s before .%s so a consumer utility wins",
    (name, consumer) => {
      const classIndex = firstRuleIndex(emitted, name);
      const consumerIndex = firstRuleIndex(emitted, consumer);
      expect(classIndex).toBeGreaterThanOrEqual(0);
      expect(consumerIndex).toBeGreaterThan(classIndex);
    },
  );

  it.each(
    INLINE_EQUIVALENCES.flatMap((equivalence) =>
      (["light", "dark"] as const).map(
        (theme) => [equivalence.name, theme, equivalence] as const,
      ),
    ),
  )(
    "paints %s like the inline list it replaces, in every state, in the %s theme",
    (_name, theme, equivalence) => {
      const parent = element(["text-default"]);
      const context: PaintContext = {
        cascade: rulesNaming(pointerCascade, [
          ...equivalence.classes,
          ...equivalence.inline,
          ...parent.classes,
        ]),
        theme: themeProperties(emitted, theme),
        hasContrastColor: true,
      };
      const combinations = subsetsOf(equivalence.states)
        .filter(equivalence.isReachable)
        .map((states) => [...equivalence.fixedStates, ...states]);

      const mismatches = combinations.flatMap((states) => {
        const painted = paintedStyle(context, {
          classes: equivalence.classes,
          states,
          parent,
        });
        const inline = paintedStyle(context, {
          classes: equivalence.inline,
          states,
          parent,
        });
        return JSON.stringify(painted) === JSON.stringify(inline)
          ? []
          : [{ states, painted, inline }];
      });

      expect(mismatches).toStrictEqual([]);
    },
    EVERY_STATE_TIMEOUT_MS,
  );

  it.each(
    (["light", "dark"] as const).flatMap((theme) => [
      [theme, ".listbox-option", ["listbox-option"], []],
      [
        theme,
        "highlighted .listbox-option",
        ["listbox-option"],
        ["[data-highlighted]"],
      ],
      [theme, ".listbox-heading", ["listbox-heading"], []],
      [theme, ".calendar-weekday", ["calendar-weekday"], []],
      [
        theme,
        "outside-month .calendar-day",
        ["calendar-day"],
        ["[data-outside-month]"],
      ],
      [theme, "selected .calendar-day", ["calendar-day"], ["[data-selected]"]],
    ]) as [ThemeName, string, string[], string[]][],
  )(
    "holds the %s theme %s text at 4.5:1 on its fill",
    (theme, _name, classes, states) => {
      const context: PaintContext = {
        cascade: pointerCascade,
        theme: themeProperties(emitted, theme),
        hasContrastColor: true,
      };
      const panel = element(["popover-panel"], element(["text-default"]));
      const styled: StyledElement = { classes, states, parent: panel };

      expect(
        contrastRatio(
          paintedColor(context, styled, "color"),
          fillBehind(context, styled),
        ),
      ).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    },
  );

  it.each(BUTTON_COLORS)(
    "emits .%s after .button and .icon-button so the color wins",
    (name) => {
      const colorIndex = firstRuleIndex(emitted, name);
      expect(colorIndex).toBeGreaterThan(firstRuleIndex(emitted, "button"));
      expect(colorIndex).toBeGreaterThan(
        firstRuleIndex(emitted, "icon-button"),
      );
    },
  );

  it.each(BUTTON_COLORS)(
    "paints .%s solid only without a fill modifier and only when enabled",
    (name) => {
      const solid = rulesOf(
        emitted,
        (rule) =>
          rule.selector ===
            `.${name}:not(:disabled, [aria-disabled="true"], .button-outline, .button-ghost)` &&
          !(rule.parent instanceof AtRule && rule.parent.name === "supports"),
      );
      expect(solid).toHaveLength(1);
      expect(declarationsOf(solid[0]!).get("background-color")).toBe(
        solidFillOf(name),
      );
    },
  );

  it.each(BUTTON_COLORS)(
    "paints .%s text with contrast-color behind an @supports guard",
    (name) => {
      const guards = nestedOrHoistedContrastGuards(emitted, name);
      expect(guards).toHaveLength(1);
      expect(declarationsOf(guards[0]!).get("color")).toBe(
        `contrast-color(${solidFillOf(name)})`,
      );
    },
  );

  it("gives .input the danger border when aria-invalid is true", () => {
    const [invalid] = rulesOf(
      emitted,
      (rule) =>
        rule.selector.startsWith(".input:is(") &&
        rule.selector.includes('[aria-invalid="true"]'),
    );
    expect(declarationsOf(invalid!).get("border-color")).toBe(
      "var(--color-danger-dark)",
    );
  });

  it("replaces the native arrow on a single .input select and pads for the chevron", () => {
    const [select] = rulesOf(
      emitted,
      (rule) => rule.selector === ".input:is(select:not([multiple]))",
    );
    const declarations = declarationsOf(select!);
    expect(declarations.get("appearance")).toBe("none");
    expect(declarations.get("padding-right")).toBe("calc(var(--spacing) * 7)");
    expect(declarations.get("background-image")).toContain(
      "var(--color-subtle-2)",
    );
  });

  it.each(["button", "icon-button", "banner-chip"])(
    "lets .%s pass its text color to progress-dots inside it",
    (name) => {
      const rules = rulesOf(
        emitted,
        (rule) => rule.selector === `.${name} .progress-dots`,
      );
      expect(rules).toHaveLength(1);
      expect(declarationsOf(rules[0]!).get("color")).toBe("inherit");
    },
  );

  it("paints warning text with the text-grade warning token on the badge, the hint color, and the warning button fills", () => {
    const badge = rulesOf(
      emitted,
      (rule) => rule.selector === ".badge-warning",
    );
    expect(declarationsOf(badge[0]!).get("color")).toBe(
      "var(--color-warning-text)",
    );
    const warning = rulesOf(
      emitted,
      (rule) => rule.selector === ".button-warning",
    );
    expect(declarationsOf(warning[0]!).get("--button-text")).toBe(
      "var(--color-warning-text)",
    );
    for (const fill of ["button-outline", "button-ghost"]) {
      const rule = rulesOf(emitted, (r) => r.selector === `.${fill}`);
      expect(declarationsOf(rule[0]!).get("color"), fill).toBe(
        "var(--button-text)",
      );
    }
  });

  it.each(BUTTON_COLORS)(
    "paints a .kbd inside an enabled .%s in the button's label color",
    (tone) => {
      const kbd = element(["kbd"], element([], element(["button", tone])));

      const style = cascadedDeclarations(cascade, kbd, true);

      expect([style.get("color"), style.get("border-color")]).toStrictEqual([
        "inherit",
        "currentColor",
      ]);
    },
  );

  it.each([
    ["outside a button", element([])],
    ["in a plain button", element(["button"])],
    [
      "in an outline button",
      element(["button", "button-danger", "button-outline"]),
    ],
    ["in a ghost button", element(["button", "button-dark", "button-ghost"])],
    [
      "in a disabled button",
      { classes: ["button", "button-dark"], states: ["disabled"] },
    ],
    [
      "in an aria-disabled button",
      {
        classes: ["button", "button-info"],
        states: ['[aria-disabled="true"]'],
      },
    ],
  ])("keeps the subtle .kbd text and medium border %s", (_, parent) => {
    const kbd = element(["kbd"], parent);

    const style = cascadedDeclarations(cascade, kbd, true);

    expect([style.get("color"), style.get("border-color")]).toStrictEqual([
      "var(--color-subtle-2)",
      "var(--color-gray-4)",
    ]);
  });

  it.each(BUTTON_COLORS)(
    "holds a .kbd text and border inside an enabled .%s at 4.5:1 on the rest fill in both themes, with and without contrast-color",
    (tone) => {
      const button = element(["button", tone]);
      const kbd = element(["kbd"], element([], button));

      const ratios = Object.fromEntries(
        (["light", "dark"] as const).flatMap((theme) =>
          [true, false].flatMap((hasContrastColor) => {
            const context: PaintContext = {
              cascade,
              theme: themeProperties(emitted, theme),
              hasContrastColor,
            };
            const fill = paintedColor(context, button, "background-color");
            const path = hasContrastColor ? "contrast-color" : "fallback";
            return (["color", "border-color"] as const).map((property) => [
              `${theme} ${path} ${property}`,
              contrastRatio(paintedColor(context, kbd, property), fill),
            ]);
          }),
        ),
      );

      expect(
        Object.entries(ratios).filter(([, ratio]) => ratio < MIN_TEXT_CONTRAST),
        JSON.stringify(ratios),
      ).toStrictEqual([]);
    },
  );

  it.each([
    ["button-dark", "var(--color-white)"],
    ["button-danger", "var(--color-white)"],
    ["button-warning", "#000"],
    ["button-success", "var(--color-white)"],
    ["button-info", "var(--color-white)"],
    ["button-pending", "var(--color-white)"],
  ])(
    "paints the enabled .%s label %s where contrast-color is unsupported",
    (tone, label) => {
      const button = element(["button", tone]);

      const style = cascadedDeclarations(cascade, button, false);

      expect(style.get("color")).toBe(label);
    },
  );

  it("fills the enabled .button-warning with the bright warning token inside a warning-dark border", () => {
    const style = cascadedDeclarations(
      cascade,
      element(["button", "button-warning"]),
      true,
    );

    expect([
      style.get("background-color"),
      style.get("border-color"),
    ]).toStrictEqual(["var(--color-warning-bright)", "var(--button-dark)"]);
  });

  it.each(BANNER_VARIANTS)(
    "holds the .banner-%s chip glyph at 3:1 on its chip in both themes",
    (name) => {
      const chip = element(
        ["banner-chip"],
        element(["banner", `banner-${name}`]),
      );

      const ratios = Object.fromEntries(
        (["light", "dark"] as const).map((theme) => {
          const context: PaintContext = {
            cascade,
            theme: themeProperties(emitted, theme),
            hasContrastColor: true,
          };
          return [
            theme,
            contrastRatio(
              paintedColor(context, chip, "color"),
              paintedColor(context, chip, "background-color"),
            ),
          ];
        }),
      );

      expect(
        Object.entries(ratios).filter(
          ([, ratio]) => ratio < MIN_GLYPH_CONTRAST,
        ),
        JSON.stringify(ratios),
      ).toStrictEqual([]);
    },
  );

  it.each([
    ["light", "#2e67d3"],
    ["dark", "#6f9ee8"],
  ] as const)(
    "paints an info banner glyph in the %s theme info-dark %s inside a warning banner",
    (theme, infoDark) => {
      const outer = element(["banner", "banner-warning"]);
      const chip = element(
        ["banner-chip"],
        element(["banner", "banner-info"], outer),
      );
      const context: PaintContext = {
        cascade,
        theme: themeProperties(emitted, theme),
        hasContrastColor: true,
      };

      expect(paintedColor(context, chip, "color")).toBe(infoDark);
    },
  );

  it("paints the .banner-warning chip glyph with the text-grade warning token in both themes", () => {
    const chip = element(
      ["banner-chip"],
      element(["banner", "banner-warning"]),
    );

    const glyphs = (["light", "dark"] as const).map((theme) =>
      paintedColor(
        {
          cascade,
          theme: themeProperties(emitted, theme),
          hasContrastColor: true,
        },
        chip,
        "color",
      ),
    );

    expect(glyphs).toStrictEqual(["#7a5a00", "#e0b84d"]);
  });

  it("fills .banner-progress from --banner-progress-fill over --banner-dark, apart from the glyph color", () => {
    expect(
      declared(emitted, ".banner-progress.progress > .progress-fill").get(
        "background-color",
      ),
    ).toBe("var(--banner-progress-fill, var(--banner-dark))");
  });

  const progressContrastRatio = (
    theme: ThemeName,
    trackClasses: string[],
    ancestor?: StyledElement,
  ): number => {
    const context: PaintContext = {
      cascade,
      theme: themeProperties(emitted, theme),
      hasContrastColor: true,
    };
    const track = element(trackClasses, ancestor);
    const fill = element(["progress-fill"], track);
    return contrastRatio(
      paintedColor(context, fill, "background-color"),
      paintedColor(context, track, "background-color"),
    );
  };

  it.each(["light", "dark"] as const)(
    "holds the %s theme .progress-warning fill at 3:1 on its track",
    (theme) => {
      expect(
        progressContrastRatio(theme, ["progress", "progress-warning"]),
      ).toBeGreaterThanOrEqual(MIN_GLYPH_CONTRAST);
    },
  );

  it.each(["light", "dark"] as const)(
    "holds the %s theme .banner-warning progress fill at 3:1 on its track",
    (theme) => {
      expect(
        progressContrastRatio(
          theme,
          ["progress", "banner-progress"],
          element(["banner", "banner-warning"]),
        ),
      ).toBeGreaterThanOrEqual(MIN_GLYPH_CONTRAST);
    },
  );

  it.each([
    ["light", "#2e67d3"],
    ["dark", "#6f9ee8"],
  ] as const)(
    "fills an info banner progress in the %s theme info-dark %s inside a warning banner",
    (theme, infoDark) => {
      const outer = element(["banner", "banner-warning"]);
      const fill = element(
        ["progress-fill"],
        element(
          ["progress", "banner-progress"],
          element(["banner", "banner-info"], outer),
        ),
      );
      const context: PaintContext = {
        cascade,
        theme: themeProperties(emitted, theme),
        hasContrastColor: true,
      };

      expect(paintedColor(context, fill, "background-color")).toBe(infoDark);
    },
  );

  it.each(["light", "dark"] as const)(
    "holds the %s theme .switch-warning on track at 3:1 on the page fill",
    (theme) => {
      const properties = themeProperties(emitted, theme);
      const onTrack = resolveCustomProperties(
        cascadedDeclarations(cascade, element(["switch-warning"]), true).get(
          "--switch-on",
        ) ?? "",
        properties,
      );

      expect(
        contrastRatio(
          onTrack,
          resolveCustomProperties("var(--color-white)", properties),
        ),
      ).toBeGreaterThanOrEqual(MIN_GLYPH_CONTRAST);
    },
  );

  it.each([
    ["plain", ["button"]],
    ["tinted", ["button", "button-info", "button-outline"]],
    ["filled", ["button", "button-danger"]],
    ["ghost", ["button", "button-ghost"]],
    ["compact", ["button", "button-compact"]],
    ["extra-small", ["button", "button-xs"]],
  ] as const)(
    "joins a %s row of one, two, and three .button-group buttons with one shared border and rounded outer corners",
    (_, classes) => {
      const round = "var(--radius-sm)";
      const square = "0";
      const only = {
        border: "1px",
        overlap: "0",
        corners: [round, round, round, round],
      };
      const first = {
        border: "1px",
        overlap: "0",
        corners: [round, round, square, square],
      };
      const middle = {
        border: "1px",
        overlap: "-1px",
        corners: [square, square, square, square],
      };
      const last = {
        border: "1px",
        overlap: "-1px",
        corners: [square, square, round, round],
      };

      const shapes = [1, 2, 3].map((count) =>
        groupedRow(Array.from({ length: count }, () => ({ classes }))).map(
          (button) => {
            const style = cascadedDeclarations(cascade, button, true);
            return {
              border: style.get("border-width"),
              overlap: style.get("margin-inline-start") ?? "0",
              corners: LOGICAL_CORNERS.map((corner) => style.get(corner)),
            };
          },
        ),
      );

      expect(shapes).toStrictEqual([
        [only],
        [first, last],
        [first, middle, last],
      ]);
    },
  );

  it.each([
    [
      "a disabled middle button below both neighbors",
      ["disabled"],
      [],
      [1, 0, 1],
    ],
    [
      "an aria-disabled middle button below both neighbors",
      ['[aria-disabled="true"]'],
      [],
      [1, 0, 1],
    ],
    [
      "a hovered disabled middle button below both neighbors",
      ["disabled", "hover"],
      [],
      [1, 0, 1],
    ],
    ["a hovered middle button above both neighbors", ["hover"], [], [1, 2, 1]],
    [
      "a focused middle button above a hovered neighbor",
      ["focus-visible"],
      ["hover"],
      [1, 3, 2],
    ],
    [
      "a middle child holding keyboard focus above a hovered neighbor",
      ["has(:focus-visible)"],
      ["hover"],
      [1, 3, 2],
    ],
    [
      "a focused and hovered middle button above both neighbors",
      ["focus-visible", "hover"],
      [],
      [1, 3, 1],
    ],
  ] as const)(
    "stacks %s in a .button-group",
    (_, middleStates, lastStates, layers) => {
      const row = groupedRow([
        { classes: ["button", "button-info", "button-outline"] },
        {
          classes: ["button", "button-info", "button-outline"],
          states: middleStates,
        },
        {
          classes: ["button", "button-info", "button-outline"],
          states: lastStates,
        },
      ]);

      const painted = row.map((button) =>
        Number(cascadedDeclarations(cascade, button, true).get("z-index") ?? 0),
      );

      expect(painted).toStrictEqual(layers);
    },
  );

  it("joins .button-group children that do not wear .button", () => {
    const [first, last] = groupedRow([
      { classes: ["w-40"] },
      { classes: ["w-40"] },
    ]).map((child) => cascadedDeclarations(cascade, child, true));

    expect({
      overlap: [
        first?.get("margin-inline-start") ?? "0",
        last?.get("margin-inline-start"),
      ],
      innerCorners: [
        first?.get("border-start-end-radius"),
        first?.get("border-end-end-radius"),
        last?.get("border-start-start-radius"),
        last?.get("border-end-start-radius"),
      ],
    }).toStrictEqual({
      overlap: ["0", "-1px"],
      innerCorners: ["0", "0", "0", "0"],
    });
  });

  it("paints scrollbar-* as a thumb color over a clear track", () => {
    expect(declared(emitted, ".scrollbar-gray-6").get("scrollbar-color")).toBe(
      "var(--color-gray-6) transparent",
    );
  });

  it("lays .button-group out inline in its own stacking context, without clipping a focus ring", () => {
    const group = declared(emitted, ".button-group");

    expect([
      group.get("display"),
      group.get("isolation"),
      group.get("overflow"),
    ]).toStrictEqual(["inline-flex", "isolate", undefined]);
  });

  it("emits the progress-dots keyframes with 10 stops", () => {
    const keyframes: AtRule[] = [];
    emitted.walkAtRules("keyframes", (atRule) => {
      if (atRule.params === "progress-dots") keyframes.push(atRule);
    });
    expect(keyframes).toHaveLength(1);

    const stops = (keyframes[0]!.nodes ?? [])
      .filter((node): node is Rule => node.type === "rule")
      .map((rule) => rule.selector);
    expect(stops).toStrictEqual([
      "0%",
      "10%",
      "20%",
      "30%",
      "40%",
      "50%",
      "60%",
      "70%",
      "80%",
      "90%",
    ]);
  });

  it("spaces .banner columns with part margins, never a grid gap, and keeps the corners square", () => {
    const compact = declared(emitted, ".banner");
    for (const property of ["gap", "column-gap", "border-radius"]) {
      expect(compact.has(property), property).toBe(false);
    }
  });

  it("switches .banner to the stacked padding and top alignment when it holds a .banner-title", () => {
    const stacked = declared(emitted, ".banner:has(.banner-title)");
    expect(stacked.get("padding-block")).toBe("calc(var(--spacing) * 3)");
    expect(stacked.get("padding-right")).toBe("calc(var(--spacing) * 3)");
    expect(stacked.get("padding-left")).toBe("calc(var(--spacing) * 4)");
    expect(stacked.get("align-items")).toBe("flex-start");
  });

  it("sizes the chip 28px with a 16px glyph, and 32px with a 20px glyph once stacked", () => {
    const compact = declared(emitted, ".banner-chip");
    expect(compact.get("width")).toBe("calc(var(--spacing) * 7)");
    expect(compact.get("height")).toBe("calc(var(--spacing) * 7)");
    expect(compact.get("margin-right")).toBe("calc(var(--spacing) * 3)");
    expect(compact.get("background-color")).toBe("var(--banner-light)");
    expect(compact.get("color")).toBe(
      "var(--banner-glyph, var(--banner-dark))",
    );
    expect(declared(emitted, ".banner-chip > svg").get("width")).toBe(
      "calc(var(--spacing) * 4)",
    );

    const stacked = declared(
      emitted,
      ".banner:has(.banner-title) .banner-chip",
    );
    expect(stacked.get("width")).toBe("calc(var(--spacing) * 8)");
    expect(stacked.get("height")).toBe("calc(var(--spacing) * 8)");
    expect(stacked.get("grid-row")).toBe("1 / span 4");
    expect(
      declared(emitted, ".banner:has(.banner-title) .banner-chip > svg").get(
        "width",
      ),
    ).toBe("calc(var(--spacing) * 5)");
  });

  it("sets the banner body in the default color compact and in subtle-1 once stacked", () => {
    expect(declared(emitted, ".banner-description").get("color")).toBe(
      "var(--color-default)",
    );
    const stacked = declared(
      emitted,
      ".banner:has(.banner-title) .banner-description",
    );
    expect(stacked.get("color")).toBe("var(--color-subtle-1)");
    expect(stacked.get("margin-top")).toBe("calc(var(--spacing) * .5)");
  });

  it("holds the compact chip at the top and pads the compact description to the chip height", () => {
    const chip = declared(
      emitted,
      ".banner:not(:has(.banner-title)) .banner-chip",
    );
    expect(chip.get("align-self")).toBe("flex-start");

    const description = declared(
      emitted,
      ".banner:not(:has(.banner-title)) .banner-description",
    );
    expect(description.get("padding-block")).toBe("calc(var(--spacing) * 1)");
  });

  it.each(["queued", "pending", "success", "danger"])(
    "colors .readout-%s and a suffix at any depth, under a rule that outranks .readout",
    (state) => {
      const [border, fill, text] =
        state === "queued"
          ? ["gray-4", "gray-1", "default"]
          : [`${state}-medium`, `${state}-light`, `${state}-dark`];

      expect(
        Object.fromEntries(declared(emitted, `.readout-${state}.readout`)),
      ).toStrictEqual({
        "border-color": `var(--color-${border})`,
        "background-color": `var(--color-${fill})`,
        color: `var(--color-${text})`,
      });
      expect(
        Object.fromEntries(
          declared(emitted, `.readout-${state}.readout .readout-suffix`),
        ),
      ).toStrictEqual({ color: "inherit" });
    },
  );

  it("changes only the border on .readout-warning, leaving the suffix subtle-2", () => {
    const rules = rulesOf(emitted, (rule) =>
      startsWithClass(rule, "readout-warning"),
    );
    expect(rules.map((rule) => rule.selector)).toStrictEqual([
      ".readout-warning.readout",
    ]);
    expect(Object.fromEntries(declarationsOf(rules[0]!))).toStrictEqual({
      "border-color": "var(--color-warning-dark)",
    });
    expect(declared(emitted, ".readout-suffix").get("color")).toBe(
      "var(--color-subtle-2)",
    );
  });

  it("places .banner-actions under the text stacked and in the third column compact", () => {
    const stacked = declared(emitted, ".banner-actions");
    expect(stacked.get("display")).toBe("flex");
    expect(stacked.get("grid-column-start")).toBe("2");
    expect(stacked.get("gap")).toBe("calc(var(--spacing) * 4)");
    expect(stacked.get("margin-top")).toBe("calc(var(--spacing) * 2)");

    const compact = declared(
      emitted,
      ".banner:not(:has(.banner-title)) .banner-actions",
    );
    expect(compact.get("grid-column-start")).toBe("3");
    expect(compact.get("grid-row-start")).toBe("1");
    expect(compact.get("margin-left")).toBe("calc(var(--spacing) * 4)");
    expect(compact.get("margin-top")).toBe("calc(var(--spacing) * 0)");
  });

  it("puts .banner-close in the fourth column, pulled into the padding once stacked and centered without growing the row compact", () => {
    const close = declared(emitted, ".banner-close");
    expect(close.get("grid-column-start")).toBe("4");
    expect(close.get("grid-row-start")).toBe("1");
    expect(close.get("margin-left")).toBe("calc(var(--spacing) * 3)");

    const stacked = declared(
      emitted,
      ".banner:has(.banner-title) .banner-close",
    );
    expect(stacked.get("margin-top")).toBe("calc(var(--spacing) * -1.5)");
    expect(stacked.get("margin-right")).toBe("calc(var(--spacing) * -1.5)");

    const compact = declared(
      emitted,
      ".banner:not(:has(.banner-title)) .banner-close",
    );
    expect(compact.get("margin-block")).toBe("-1px");
  });

  it.each(BANNER_VARIANTS)(
    "sets both banner custom properties on .banner-%s",
    (name, light, dark) => {
      const declarations = declared(emitted, `.banner-${name}`);
      expect(declarations.get("--banner-light")).toBe(light);
      expect(declarations.get("--banner-dark")).toBe(dark);
    },
  );

  it("defaults .banner to the info tokens behind a guard that excludes every other variant", () => {
    const declarations = declared(
      emitted,
      ".banner:not(.banner-success, .banner-warning, .banner-danger, .banner-pending)",
    );
    expect(declarations.get("--banner-light")).toBe("var(--color-info-light)");
    expect(declarations.get("--banner-dark")).toBe("var(--color-info-dark)");
    expect(
      declared(emitted, ".banner").get("--banner-light"),
      "an unguarded default on .banner would beat a variant emitted before it",
    ).toBeUndefined();
  });

  it("drops the side and top borders on .banner-block with a rule that outranks .banner", () => {
    expect(declared(emitted, ".banner-block").get("width")).toBe("100%");
    const block = declared(emitted, ".banner-block.banner");
    expect(block.get("border-inline-width")).toBe("0");
    expect(block.get("border-top-width")).toBe("0");
    expect(block.get("border-bottom-width")).toBeUndefined();
  });

  it("sets .button-compact and .input-compact to text-xs with tighter padding under a rule that outranks the base class", () => {
    const button = declared(emitted, ".button-compact.button");
    expect(button.get("gap")).toBe("calc(var(--spacing) * 1)");
    expect(button.get("padding-inline")).toBe("calc(var(--spacing) * 2)");
    expect(button.get("padding-block")).toBe("calc(var(--spacing) * 1)");
    expect(button.get("font-size")).toBe("var(--text-xs)");
    expect(button.get("line-height")).toBe(
      "var(--tw-leading, var(--text-xs--line-height))",
    );

    const input = declared(emitted, ".input-compact.input");
    expect(input.get("padding-inline")).toBe("calc(var(--spacing) * 2)");
    expect(input.get("padding-block")).toBe("calc(var(--spacing) * 1)");
    expect(input.get("font-size")).toBe("var(--text-xs)");
    expect(input.get("line-height")).toBe(
      "var(--tw-leading, var(--text-xs--line-height))",
    );
  });

  it("gives an input inside an .input group the group's text size", () => {
    const grouped = rulesOf(emitted, (rule) =>
      /^\.input\s*>\s*input$/.test(rule.selector),
    );
    expect(grouped).toHaveLength(1);

    const declarations = declarationsOf(grouped[0]!);
    expect(declarations.get("font-size")).toBe("inherit");
    expect(declarations.get("line-height")).toBe("inherit");
  });

  it("sets .button-xs to the toggle item size under a rule that outranks the base class", () => {
    const button = declared(emitted, ".button-xs.button");
    expect(button.get("min-height")).toBe("calc(var(--spacing) * 6)");
    expect(button.get("gap")).toBe("calc(var(--spacing) * 1)");
    expect(button.get("padding-inline")).toBe("calc(var(--spacing) * 1.5)");
    expect(button.get("padding-block")).toBe("calc(var(--spacing) * .5)");
    expect(button.get("font-size")).toBe("var(--text-xs)");
  });

  it("mints no shadow-color-* utility from the shadow colors", () => {
    expect(
      rulesOf(emitted, (rule) => startsWithClass(rule, "shadow-color-popover")),
    ).toHaveLength(0);
  });

  it("defines each shadow token over a shadow color and compiles the utility to read that color", () => {
    const tokens = Object.fromEntries(
      ELEVATIONS.flatMap(([name]) => [
        [`--shadow-${name}`, themeDefaults.get(`--shadow-${name}`)],
        [`--shadow-color-${name}`, themeDefaults.get(`--shadow-color-${name}`)],
        [
          `.shadow-${name}`,
          declared(emitted, `.shadow-${name}`).get("--tw-shadow"),
        ],
      ]),
    );

    expect(tokens).toStrictEqual({
      "--shadow-sm": "0 4px 32px var(--shadow-color-sm)",
      "--shadow-color-sm": "rgba(0, 0, 0, 0.06)",
      ".shadow-sm": "0 4px 32px var(--tw-shadow-color, var(--shadow-color-sm))",
      "--shadow-popover": "0 4px 12px var(--shadow-color-popover)",
      "--shadow-color-popover": "rgba(0, 0, 0, 0.08)",
      ".shadow-popover":
        "0 4px 12px var(--tw-shadow-color, var(--shadow-color-popover))",
      "--shadow-dialog": "0 8px 24px var(--shadow-color-dialog)",
      "--shadow-color-dialog": "rgba(0, 0, 0, 0.12)",
      ".shadow-dialog":
        "0 8px 24px var(--tw-shadow-color, var(--shadow-color-dialog))",
    });
  });

  it("assigns each shadow color in .dark, .light, and the media scope from its --dark-* or --light-* definition", () => {
    const scopes = [
      [".dark", "dark"],
      [".light", "light"],
      [":root:not(.light)", "dark"],
    ] as const;
    const root = declarationsOf(onlyRule(unoptimized, ":root"));

    const assigned = Object.fromEntries(
      scopes.flatMap(([selector]) =>
        ELEVATIONS.map(([name]) => [
          `${selector} ${name}`,
          declarationsOf(onlyRule(emitted, selector)).get(
            `--shadow-color-${name}`,
          ),
        ]),
      ),
    );
    const darkElevationColors = ELEVATIONS.map(([name]) =>
      root.get(`--dark-shadow-color-${name}`),
    );

    expect(assigned).toStrictEqual(
      Object.fromEntries(
        scopes.flatMap(([selector, scheme]) =>
          ELEVATIONS.map(([name]) => [
            `${selector} ${name}`,
            `var(--${scheme}-shadow-color-${name})`,
          ]),
        ),
      ),
    );
    expect(darkElevationColors).toStrictEqual([
      "rgba(0, 0, 0, 0.4)",
      "rgba(0, 0, 0, 0.4)",
      "rgba(0, 0, 0, 0.5)",
    ]);
  });

  it.each(ELEVATIONS)(
    "paints shadow-%s with the light shadow color at the root and the dark one under .dark",
    (name, light, dark) => {
      const utility = onlyRule(unoptimized, `.shadow-${name}`);

      const painted = {
        light: paintedBoxShadow(unoptimized, [utility]),
        dark: paintedBoxShadow(unoptimized, [
          onlyRule(unoptimized, ".dark"),
          utility,
        ]),
      };

      expect(
        painted,
        "Tailwind inlines a --shadow-* value into the utility, so reassigning --shadow-* alone leaves the dark case painting the light color",
      ).toStrictEqual({
        light: `${UNSET_SHADOW_LAYERS}, ${light}`,
        dark: `${UNSET_SHADOW_LAYERS}, ${dark}`,
      });
    },
  );

  it("lets shadow-red-500 recolor shadow-popover under .dark", () => {
    const painted = paintedBoxShadow(unoptimized, [
      onlyRule(unoptimized, ".dark"),
      onlyRule(unoptimized, ".shadow-popover"),
      onlyRule(unoptimized, ".shadow-red-500"),
    ]);

    expect(painted).toBe(
      `${UNSET_SHADOW_LAYERS}, 0 4px 12px oklch(63.7% 0.237 25.331)`,
    );
  });

  it("applies the shadow-popover/50 opacity to the dark shadow color", () => {
    const utility = onlyRule(unoptimized, String.raw`.shadow-popover\/50`);
    const relativeColor = utility.nodes.find(
      (node): node is AtRule =>
        node instanceof AtRule && node.name === "supports",
    );
    if (!relativeColor) throw new Error("shadow-popover/50 has no @supports");

    const painted = paintedBoxShadow(unoptimized, [
      onlyRule(unoptimized, ".dark"),
      utility,
      relativeColor,
    ]);

    expect(painted).toBe(
      `${UNSET_SHADOW_LAYERS}, 0 4px 12px oklab(from rgba(0, 0, 0, 0.4) l a b / 50%)`,
    );
  });

  it("draws .status-dot as an 8px round dot painting fill and border from --status-dot-color over a gray-6 fallback", () => {
    const dot = declared(emitted, ".status-dot");
    expect(dot.get("width")).toBe("calc(var(--spacing) * 2)");
    expect(dot.get("height")).toBe("calc(var(--spacing) * 2)");
    expect(dot.get("border-radius")).toBe("3.40282e38px");
    expect(dot.get("border-color")).toBe(
      "var(--status-dot-color, var(--color-gray-6))",
    );
    expect(dot.get("background-color")).toBe(
      "var(--status-dot-fill, var(--status-dot-color, var(--color-gray-6)))",
    );
  });

  it("assigns --status-dot-color per state modifier and emits no neutral modifier", () => {
    const assigned = ["info", "warning", "success", "danger", "disabled"].map(
      (state) => [
        state,
        declared(emitted, `.status-dot-${state}`).get("--status-dot-color"),
      ],
    );

    expect(assigned).toStrictEqual([
      ["info", "var(--color-info-dark)"],
      ["warning", "var(--color-warning-bright)"],
      ["success", "var(--color-success-bright)"],
      ["danger", "var(--color-danger-dark)"],
      ["disabled", "var(--color-disabled-dark)"],
    ]);
    expect(
      rulesOf(emitted, (rule) => startsWithClass(rule, "status-dot-neutral")),
    ).toHaveLength(0);
  });

  it("clears only the fill on .status-dot-hollow", () => {
    const hollow = declared(emitted, ".status-dot-hollow");
    expect(hollow.get("--status-dot-fill")).toBe("transparent");
    expect(hollow.get("--status-dot-color")).toBeUndefined();
  });

  it("clears the fill and ring of a .status-dot that holds a direct .progress-dots child and colors the spinner", () => {
    const spinning = declared(emitted, ".status-dot:has( > .progress-dots)");
    expect(spinning.get("border-color")).toBe("#0000");
    expect(spinning.get("background-color")).toBe("#0000");
    expect(declared(emitted, ".status-dot > .progress-dots").get("color")).toBe(
      "var(--status-dot-color, var(--color-gray-6))",
    );
  });

  it("pins .banner-progress to the bottom edge and outranks the track's relative position", () => {
    const pinned = declared(emitted, ".banner-progress");
    expect(pinned.get("position")).toBe("absolute");
    expect(pinned.get("inset-inline")).toBe("calc(var(--spacing) * 0)");
    expect(pinned.get("bottom")).toBe("calc(var(--spacing) * 0)");
    expect(declared(emitted, ".progress").get("position")).toBe("relative");
    expect(declared(emitted, ".banner-progress.progress").get("position")).toBe(
      "absolute",
    );
  });

  it("draws .progress as a 3px gray-2 track that clips a fill painted from --progress-fill over info-dark", () => {
    const track = declared(emitted, ".progress");
    expect(track.get("display")).toBe("block");
    expect(track.get("width")).toBe("100%");
    expect(track.get("height")).toBe("calc(var(--spacing) * .75)");
    expect(track.get("overflow")).toBe("hidden");
    expect(track.get("background-color")).toBe("var(--color-gray-2)");

    const fill = declared(emitted, ".progress > .progress-fill");
    expect(fill.get("height")).toBe("100%");
    expect(fill.get("background-color")).toBe(
      "var(--progress-fill, var(--color-info-dark))",
    );
    expect(fill.get("animation")).toBeUndefined();
  });

  it.each([
    ["progress", "--progress-fill", "var(--color-warning-text)"],
    ["switch", "--switch-on", "var(--color-warning-dark)"],
  ] as const)(
    "assigns the %s tone modifiers to %s, warning to %s",
    (name, variable, warning) => {
      const tones = ["info", "success", "warning", "danger"].map((tone) => [
        tone,
        declared(emitted, `.${name}-${tone}`).get(variable),
      ]);

      expect(tones).toEqual([
        ["info", "var(--color-info-dark)"],
        ["success", "var(--color-success-dark)"],
        ["warning", warning],
        ["danger", "var(--color-danger-dark)"],
      ]);
    },
  );

  it("animates the indeterminate .progress fill only under the no-preference motion query", () => {
    const indeterminate = rulesOf(
      emitted,
      (rule) =>
        rule.selector === ".progress:not([aria-valuenow]) > .progress-fill",
    );
    const sized = indeterminate.filter((rule) =>
      declarationsOf(rule).has("width"),
    );
    expect(sized).toHaveLength(1);
    expect(declarationsOf(sized[0]!).get("width")).toBe("40%");
    expect(enclosingMedia(sized[0]!)).toBeUndefined();

    const animated = indeterminate.filter((rule) =>
      declarationsOf(rule).has("animation"),
    );
    expect(animated).toHaveLength(1);
    expect(declarationsOf(animated[0]!).get("animation")).toBe(
      "1.5s ease-in-out infinite progress-indeterminate",
    );
    expect(enclosingMedia(animated[0]!)).toBe(
      "(prefers-reduced-motion: no-preference)",
    );
  });

  it("emits the progress-indeterminate keyframes sliding from -100% to 250%", () => {
    const keyframes: AtRule[] = [];
    emitted.walkAtRules("keyframes", (atRule) => {
      if (atRule.params === "progress-indeterminate") keyframes.push(atRule);
    });
    expect(keyframes).toHaveLength(1);

    const stops = new Map(
      (keyframes[0]!.nodes ?? [])
        .filter((node): node is Rule => node.type === "rule")
        .map((rule) => [rule.selector, declarationsOf(rule).get("transform")]),
    );
    expect([...stops.keys()]).toStrictEqual(["from", "to"]);
    expect(stops.get("from")).toBe("translateX(-100%)");
    expect(stops.get("to")).toBe("translateX(250%)");
  });

  describe("scrim, stacking, highlight, and label additions", () => {
    const RGBA = /^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/;
    const toHex = (channels: number[]) =>
      `#${channels.map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")}`;
    const compositeOver = (overlay: string, fill: string): string => {
      const match = RGBA.exec(overlay);
      if (!match) throw new Error(`${overlay} is not an rgba color`);
      const alpha = Number(match[4]);
      const base = parseHex(fill);
      return toHex(
        [1, 2, 3].map(
          (index) =>
            Number(match[index]) * alpha + base[index - 1]! * (1 - alpha),
        ),
      );
    };
    const darkTokens = () => declarationsOf(onlyRule(unoptimized, ":root"));
    const unconditionalDeclarations = (selector: string) => {
      const found = rulesOf(
        emitted,
        (rule) =>
          rule.selector === selector && enclosingMedia(rule) === undefined,
      );
      expect(found).toHaveLength(1);
      return declarationsOf(found[0]!);
    };

    it.each([
      [
        "light",
        () => themeDefaults.get("--color-scrim")!,
        () => themeDefaults.get("--color-white")!,
      ],
      [
        "dark",
        () => darkTokens().get("--dark-color-scrim")!,
        () => darkTokens().get("--dark-color-white")!,
      ],
    ] as const)(
      "darkens the %s page fill when the scrim sits over it",
      (_theme, scrim, fill) => {
        expect(relativeLuminance(compositeOver(scrim(), fill()))).toBeLessThan(
          relativeLuminance(fill()),
        );
      },
    );

    it("keeps the light scrim equal to black at 40% over the page text color", () => {
      expect(themeDefaults.get("--color-scrim")).toBe("rgba(19, 20, 20, 0.4)");
      expect(darkTokens().get("--dark-color-scrim")).toBe("rgba(0, 0, 0, 0.6)");
    });

    it("declares the toast-stack-item stacking styles from the machine variables", () => {
      const declarations = unconditionalDeclarations(".toast-stack-item");
      expect(declarations.get("z-index")).toBe("var(--z-index)");
      expect(declarations.get("--tw-translate-x")).toBe("var(--x)");
      expect(declarations.get("--tw-translate-y")).toBe("var(--y)");
      expect(declarations.get("translate")).toBe(
        "var(--tw-translate-x) var(--tw-translate-y)",
      );
      expect(declarations.get("scale")).toBe("var(--scale)");
      expect(declarations.get("opacity")).toBe("var(--opacity)");
      expect(declarations.get("transition-property")).toBe(
        "translate, scale, opacity",
      );
      expect(declarations.get("will-change")).toBe("translate,opacity,scale");
      expect(declarations.get("transition-duration")).toBe(".3s");
    });

    it("fades only under reduced motion on toast-stack-item", () => {
      const reduced = rulesOf(
        emitted,
        (rule) =>
          rule.selector === ".toast-stack-item" &&
          enclosingMedia(rule) === "(prefers-reduced-motion: reduce)",
      );
      expect(reduced).toHaveLength(1);
      expect(declarationsOf(reduced[0]!).get("transition-property")).toBe(
        "opacity",
      );
    });

    it("outlines a highlighted listbox-option inside its edge", () => {
      const styled: StyledElement = {
        classes: ["listbox-option"],
        states: ["[data-highlighted]"],
      };
      const style = cascadedDeclarations(cascade, styled, true);
      expect(style.get("outline-style")).toBe("solid");
      expect(style.get("outline-width")).toBe("2px");
      expect(style.get("outline-color")).toBe("var(--color-link)");
      expect(style.get("outline-offset")).toBe("calc(2px * -1)");
    });

    it("leaves listbox-option without justify-content", () => {
      const rules = rulesOf(emitted, (rule) =>
        startsWithClass(rule, "listbox-option"),
      );
      expect(rules.length).toBeGreaterThan(0);
      expect(
        rules.filter((rule) => declarationsOf(rule).has("justify-content")),
      ).toStrictEqual([]);
    });

    it("lets data-highlighted:bg-danger-light beat the listbox-option highlight fill", () => {
      const styled: StyledElement = {
        classes: ["listbox-option", "data-highlighted:bg-danger-light"],
        states: ["[data-highlighted]"],
      };
      expect(
        cascadedDeclarations(cascade, styled, true).get("background-color"),
      ).toBe("var(--color-danger-light)");
    });

    it("fills a middle range day light with no ring", () => {
      const middle: StyledElement = {
        classes: ["calendar-day", "calendar-day-range"],
        states: ["[data-highlighted]"],
      };
      const style = cascadedDeclarations(cascade, middle, true);
      expect(style.get("background-color")).toBe("var(--color-gray-1)");
      expect(style.has("box-shadow"), "middle day box-shadow").toBe(false);
    });

    it("keeps the focus ring outline offset on a focused middle range day", () => {
      const focused: StyledElement = {
        classes: ["calendar-day", "calendar-day-range"],
        states: ["[data-highlighted]", "focus-visible"],
      };
      const style = cascadedDeclarations(cascade, focused, true);
      expect(style.get("outline-offset")).toBe("2px");
    });

    it("draws focus-ring-inset as the focus ring at a negative offset", () => {
      const focused: StyledElement = {
        classes: ["focus-ring-inset"],
        states: ["focus-visible"],
      };
      const style = cascadedDeclarations(cascade, focused, true);
      expect(style.get("outline-style")).toBe("solid");
      expect(style.get("outline-width")).toBe("2px");
      expect(style.get("outline-color")).toBe("var(--color-link)");
      expect(style.get("outline-offset")).toBe("calc(2px * -1)");
    });

    it("writes the ring color and width once, in focus-ring", () => {
      const source = postcss.parse(
        readFileSync(
          path.join(packageDirectory, "tailwind-config.css"),
          "utf8",
        ),
      );
      let body = "";
      source.walkAtRules("utility", (utility) => {
        if (utility.params === "focus-ring-inset") body = utility.toString();
      });
      expect(body).toContain("@apply focus-ring");
      expect(body).not.toMatch(/outline-(2|solid|link)\b/);
    });

    it("sets control-label to the small subtle text", () => {
      const style = cascadedDeclarations(
        cascade,
        { classes: ["control-label"], states: [] },
        true,
      );
      expect(style.get("font-size")).toBe("var(--text-xs)");
      expect(style.get("color")).toBe("var(--color-subtle-1)");
    });
  });
});
