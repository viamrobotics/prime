import './tailwind.css';

export function resolveClassStyle(className: string, read: (style: CSSStyleDeclaration) => string) {
	const probe = document.createElement('span');
	probe.className = className;
	document.body.append(probe);
	const value = read(getComputedStyle(probe));
	probe.remove();
	return value;
}

export function resolveTextColor(className: string) {
	const probe = document.createElement('span');
	probe.className = className;
	document.body.append(probe);
	const color = getComputedStyle(probe).color;
	probe.remove();
	return color;
}

export function resolveFontSize(size: string) {
	const node = document.createElement('span');
	node.style.fontSize = size;
	document.body.append(node);
	const resolved = getComputedStyle(node).fontSize;
	node.remove();
	return resolved;
}

export function readRootProperty(name: string) {
	return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
