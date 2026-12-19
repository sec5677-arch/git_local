import type { Tool } from "../types/tool";

export interface PermissionContext {
	userId: string;
	permissions: string[];
}

export async function executeWithPermissionCheck(
	tool: Tool,
	input: Record<string, unknown>,
	context: PermissionContext,
): Promise<string> {
	const requiredPermission = `tool:${tool.definition.toolSpec.name}`;

	if (!context.permissions.includes(requiredPermission)) {
		throw new Error(`Permission denied: ${requiredPermission}`);
	}

	return tool.execute(input);
}
