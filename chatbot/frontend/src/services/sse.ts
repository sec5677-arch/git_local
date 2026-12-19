export interface SSEEvent {
	type: string;
	content?: string;
	[key: string]: unknown;
}

function parseEventBlock(block: string): SSEEvent | null {
	const lines = block.split("\n");
	const eventLine = lines.find((line) => line.startsWith("event: "));
	const dataLine = lines.find((line) => line.startsWith("data: "));

	if (!eventLine || !dataLine) {
		return null;
	}

	const type = eventLine.slice("event: ".length);
	const data = JSON.parse(dataLine.slice("data: ".length)) as Record<string, unknown>;

	return {
		type,
		content: typeof data.text === "string" ? data.text : undefined,
		...data,
	};
}

export async function streamChat(
	sessionId: string,
	message: string,
	onEvent: (event: SSEEvent) => void,
	signal?: AbortSignal,
): Promise<void> {
	const response = await fetch("/api/chat", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ sessionId, message }),
		signal,
	});

	if (!response.ok) {
		throw new Error(`HTTP error: ${response.status}`);
	}

	const reader = response.body!.getReader();
	const decoder = new TextDecoder();
	let buffer = "";

	while (true) {
		const { done, value } = await reader.read();
		if (done) {
			break;
		}

		buffer += decoder.decode(value, { stream: true });

		let separatorIndex = buffer.indexOf("\n\n");
		while (separatorIndex !== -1) {
			const block = buffer.slice(0, separatorIndex);
			buffer = buffer.slice(separatorIndex + 2);

			const event = parseEventBlock(block);
			if (event) {
				onEvent(event);
			}

			separatorIndex = buffer.indexOf("\n\n");
		}
	}
}
