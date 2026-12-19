import type { Tool } from "../types/tool";

type TokenType =
	| "number"
	| "identifier"
	| "+"
	| "-"
	| "*"
	| "**"
	| "/"
	| "^"
	| "("
	| ")";

interface Token {
	type: TokenType;
	value: string;
}

function tokenize(expression: string): Token[] {
	const tokens: Token[] = [];
	let i = 0;

	while (i < expression.length) {
		const char = expression[i];

		if (/\s/.test(char)) {
			i++;
			continue;
		}

		if (/\d/.test(char) || (char === "." && /\d/.test(expression[i + 1] ?? ""))) {
			let numStr = "";
			while (i < expression.length && /[\d.]/.test(expression[i])) {
				numStr += expression[i];
				i++;
			}
			tokens.push({ type: "number", value: numStr });
			continue;
		}

		if (/[a-zA-Z]/.test(char)) {
			let ident = "";
			while (i < expression.length && /[a-zA-Z]/.test(expression[i])) {
				ident += expression[i];
				i++;
			}
			tokens.push({ type: "identifier", value: ident });
			continue;
		}

		if (char === "*" && expression[i + 1] === "*") {
			tokens.push({ type: "**", value: "**" });
			i += 2;
			continue;
		}

		if ("+-*/^()".includes(char)) {
			tokens.push({ type: char as TokenType, value: char });
			i++;
			continue;
		}

		throw new Error(`Unexpected character: ${char}`);
	}

	return tokens;
}

class Parser {
	private pos = 0;

	constructor(private readonly tokens: Token[]) {}

	private peek(): Token | undefined {
		return this.tokens[this.pos];
	}

	private next(): Token {
		const token = this.tokens[this.pos];
		if (!token) {
			throw new Error("Unexpected end of expression");
		}
		this.pos++;
		return token;
	}

	parse(): number {
		if (this.tokens.length === 0) {
			throw new Error("Empty expression");
		}
		const result = this.parseExpr();
		if (this.pos < this.tokens.length) {
			throw new Error(`Unexpected token: ${this.peek()?.value}`);
		}
		return result;
	}

	private parseExpr(): number {
		let value = this.parseTerm();
		while (this.peek()?.type === "+" || this.peek()?.type === "-") {
			const op = this.next().type;
			const rhs = this.parseTerm();
			value = op === "+" ? value + rhs : value - rhs;
		}
		return value;
	}

	private parseTerm(): number {
		let value = this.parsePower();
		while (this.peek()?.type === "*" || this.peek()?.type === "/") {
			const op = this.next().type;
			const rhs = this.parsePower();
			if (op === "/") {
				if (rhs === 0) {
					throw new Error("Division by zero");
				}
				value = value / rhs;
			} else {
				value = value * rhs;
			}
		}
		return value;
	}

	private parsePower(): number {
		const base = this.parseUnary();
		if (this.peek()?.type === "^" || this.peek()?.type === "**") {
			this.next();
			const exponent = this.parsePower();
			return base ** exponent;
		}
		return base;
	}

	private parseUnary(): number {
		if (this.peek()?.type === "-") {
			this.next();
			return -this.parseUnary();
		}
		return this.parsePrimary();
	}

	private parsePrimary(): number {
		const token = this.next();

		if (token.type === "number") {
			return parseFloat(token.value);
		}

		if (token.type === "(") {
			const value = this.parseExpr();
			if (this.next().type !== ")") {
				throw new Error("Expected closing parenthesis");
			}
			return value;
		}

		if (token.type === "identifier") {
			if (token.value !== "sqrt") {
				throw new Error(`Unknown function: ${token.value}`);
			}
			if (this.next().type !== "(") {
				throw new Error("Expected opening parenthesis after sqrt");
			}
			const arg = this.parseExpr();
			if (this.next().type !== ")") {
				throw new Error("Expected closing parenthesis");
			}
			return Math.sqrt(arg);
		}

		throw new Error(`Unexpected token: ${token.value}`);
	}
}

export async function executeCalculator(
	input: Record<string, unknown>,
): Promise<string> {
	const expression = String(input.expression ?? "").trim();
	if (expression === "") {
		throw new Error("빈 수식은 계산할 수 없습니다.");
	}

	const tokens = tokenize(expression);
	const result = new Parser(tokens).parse();

	if (!Number.isFinite(result)) {
		throw new Error("계산 결과가 유효하지 않습니다.");
	}

	return String(result);
}

export const calculatorTool: Tool = {
	definition: {
		toolSpec: {
			name: "calculator",
			description:
				"사칙연산, 거듭제곱(^, **), 제곱근(sqrt), 괄호를 지원하는 수식 계산기입니다.",
			inputSchema: {
				json: {
					type: "object",
					properties: {
						expression: {
							type: "string",
							description: "계산할 수식 (예: \"(2 + 3) * 4\", \"sqrt(16)\")",
						},
					},
					required: ["expression"],
				},
			},
		},
	},
	execute: executeCalculator,
};
