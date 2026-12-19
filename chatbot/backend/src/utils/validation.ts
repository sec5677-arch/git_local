import type { JsonSchema, PropertySchema } from "../types/tool";

const MAX_STRING_LENGTH = 10000;

function validateType(value: unknown, key: string, propSchema: PropertySchema): void {
	switch (propSchema.type) {
		case "string":
			if (typeof value !== "string") {
				throw new Error(`Field ${key} must be a string`);
			}
			if (value.length > MAX_STRING_LENGTH) {
				throw new Error(`Field ${key} is too long`);
			}
			break;
		case "number":
			if (typeof value !== "number") {
				throw new Error(`Field ${key} must be a number`);
			}
			break;
		case "boolean":
			if (typeof value !== "boolean") {
				throw new Error(`Field ${key} must be a boolean`);
			}
			break;
		case "array":
			if (!Array.isArray(value)) {
				throw new Error(`Field ${key} must be an array`);
			}
			break;
		case "object":
			if (typeof value !== "object" || value === null || Array.isArray(value)) {
				throw new Error(`Field ${key} must be an object`);
			}
			break;
	}
}

export function validateToolInput(
	input: Record<string, unknown>,
	schema: JsonSchema,
): void {
	for (const field of schema.required ?? []) {
		if (input[field] === undefined) {
			throw new Error(`Missing required field: ${field}`);
		}
	}

	for (const [key, propSchema] of Object.entries(schema.properties)) {
		if (input[key] === undefined) {
			continue;
		}
		validateType(input[key], key, propSchema);
	}
}
