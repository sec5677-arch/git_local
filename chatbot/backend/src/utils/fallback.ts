import type { Tool } from "../types/tool";

export type FallbackStrategy =
	| { type: "retry"; retryCount: number }
	| { type: "default"; defaultValue: string }
	| { type: "skip" }
	| { type: "error" };

export interface FallbackResult {
	status: "success" | "error";
	content: string;
}

export async function executeWithFallback(
	tool: Tool,
	input: Record<string, unknown>,
	strategy: FallbackStrategy,
): Promise<FallbackResult> {
	switch (strategy.type) {
		case "retry": {
			let lastError: unknown;
			for (let attempt = 0; attempt < strategy.retryCount; attempt++) {
				try {
					return { status: "success", content: await tool.execute(input) };
				} catch (error) {
					lastError = error;
				}
			}
			return { status: "error", content: `Error: ${(lastError as Error).message}` };
		}
		case "default":
			try {
				return { status: "success", content: await tool.execute(input) };
			} catch {
				return { status: "success", content: strategy.defaultValue };
			}
		case "skip":
			try {
				return { status: "success", content: await tool.execute(input) };
			} catch {
				return { status: "success", content: "" };
			}
		case "error":
			try {
				return { status: "success", content: await tool.execute(input) };
			} catch (error) {
				return { status: "error", content: `Error: ${(error as Error).message}` };
			}
	}
}
