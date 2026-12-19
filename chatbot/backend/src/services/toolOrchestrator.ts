import type { ToolUseBlock } from "../types";
import type { Tool, ToolDefinition, ToolResult } from "../types/tool";

export class ToolOrchestrator {
	constructor(private readonly tools: Tool[]) {}

	getToolDefinitions(): ToolDefinition[] {
		return this.tools.map((tool) => tool.definition);
	}

	getTool(name: string): Tool | undefined {
		return this.tools.find((tool) => tool.definition.toolSpec.name === name);
	}

	async executeSingle(call: ToolUseBlock): Promise<ToolResult> {
		const tool = this.getTool(call.name);
		if (!tool) {
			return {
				toolUseId: call.toolUseId,
				content: `Unknown tool: ${call.name}`,
				status: "error",
			};
		}

		try {
			const content = await tool.execute(call.input);
			return { toolUseId: call.toolUseId, content, status: "success" };
		} catch (error) {
			return {
				toolUseId: call.toolUseId,
				content: `Error: ${(error as Error).message}`,
				status: "error",
			};
		}
	}

	async executeMultiple(calls: ToolUseBlock[]): Promise<ToolResult[]> {
		return Promise.all(calls.map((call) => this.executeSingle(call)));
	}
}
