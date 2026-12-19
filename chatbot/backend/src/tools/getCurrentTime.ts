import type { Tool } from "../types/tool";

export async function executeGetCurrentTime(
	input: Record<string, unknown>,
): Promise<string> {
	const rawTimezone = typeof input.timezone === "string" ? input.timezone : "";
	const timezone = rawTimezone === "" ? "UTC" : rawTimezone;

	let formatted: string;
	try {
		formatted = new Intl.DateTimeFormat("en-CA", {
			timeZone: timezone,
			year: "numeric",
			month: "2-digit",
			day: "2-digit",
			hour: "2-digit",
			minute: "2-digit",
			second: "2-digit",
			hour12: false,
		}).format(new Date());
	} catch {
		throw new Error(`Invalid timezone: ${timezone}`);
	}

	return `${formatted} (${timezone})`;
}

export const getCurrentTimeTool: Tool = {
	definition: {
		toolSpec: {
			name: "get_current_time",
			description:
				"현재 날짜와 시간을 반환합니다. IANA 타임존을 지정하지 않으면 UTC를 기준으로 합니다.",
			inputSchema: {
				json: {
					type: "object",
					properties: {
						timezone: {
							type: "string",
							description:
								"IANA 타임존 이름 (예: Asia/Seoul, UTC). 생략 시 UTC가 사용됩니다.",
						},
					},
					required: ["timezone"],
				},
			},
		},
	},
	execute: executeGetCurrentTime,
};
