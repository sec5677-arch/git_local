const ALLOWED_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

export function sanitizeUrl(url: string): string {
	const match = /^([a-zA-Z][a-zA-Z\d+.-]*:)/.exec(url.trim());
	if (match && !ALLOWED_PROTOCOLS.has(match[1].toLowerCase())) {
		return "#";
	}
	return url;
}

export function escapeHtml(value: string): string {
	return value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}
