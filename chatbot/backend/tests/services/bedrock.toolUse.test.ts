import { BedrockService } from "../../src/services/bedrock";
import { ToolOrchestrator } from "../../src/services/toolOrchestrator";
import {
	BedrockRuntimeClient,
	ConverseStreamCommand,
} from "@aws-sdk/client-bedrock-runtime";
import { mockClient } from "aws-sdk-client-mock";

const bedrockMock = mockClient(BedrockRuntimeClient);

function createMockStream(events: any[]): AsyncIterable<any> {
	return {
		async *[Symbol.asyncIterator]() {
			for (const event of events) {
				yield event;
			}
		},
	};
}

describe("BedrockService - Tool Use 통합", () => {
	let service: BedrockService;
	let orchestrator: ToolOrchestrator;

	beforeEach(() => {
		bedrockMock.reset();
		const mockTool = {
			definition: {
				toolSpec: {
					name: "test_tool",
					description: "Test tool",
					inputSchema: { json: { type: "object" as const, properties: {} } },
				},
			},
			execute: async () => "mock result",
		};
		orchestrator = new ToolOrchestrator([mockTool]);
		service = new BedrockService();
		service.setToolOrchestrator(orchestrator);
	});

	it("stopReason이 tool_use이면 도구를 실행하고 재전송한다", async () => {
		// 첫 번째 응답: tool_use, 두 번째 응답: end_turn
		bedrockMock
			.on(ConverseStreamCommand)
			.resolvesOnce({
				stream: createMockStream([
					{
						contentBlockStart: {
							start: {
								toolUse: { toolUseId: "t1", name: "test_tool" },
							},
						},
					},
					{
						contentBlockDelta: {
							delta: { toolUse: { input: "{}" } },
						},
					},
					{ contentBlockStop: {} },
					{ messageStop: { stopReason: "tool_use" } },
				]),
			})
			.resolvesOnce({
				stream: createMockStream([
					{ contentBlockStart: { start: {} } },
					{
						contentBlockDelta: {
							delta: { text: "최종 응답" },
						},
					},
					{ contentBlockStop: {} },
					{ messageStop: { stopReason: "end_turn" } },
				]),
			});

		const events: any[] = [];
		const stream = service.converseStream({
			messages: [{ role: "user", content: [{ text: "테스트" }] }],
		});
		for await (const event of stream) {
			events.push(event);
		}

		// tool_use_start 이벤트가 있어야 한다
		const toolStart = events.find((e) => e.type === "tool_use_start");
		expect(toolStart).toBeDefined();

		// tool_result 이벤트가 있어야 한다
		const toolResult = events.find((e) => e.type === "tool_result");
		expect(toolResult).toBeDefined();

		// 최종 텍스트 이벤트가 있어야 한다
		const textEvent = events.find((e) => e.type === "text_delta");
		expect(textEvent?.text).toBe("최종 응답");

		// Bedrock API가 2번 호출되어야 함 (tool_use -> end_turn)
		expect(bedrockMock.commandCalls(ConverseStreamCommand)).toHaveLength(2);
	});

	it("stopReason이 end_turn이면 루프를 종료한다", async () => {
		bedrockMock.on(ConverseStreamCommand).resolvesOnce({
			stream: createMockStream([
				{ contentBlockStart: { start: {} } },
				{ contentBlockDelta: { delta: { text: "바로 응답" } } },
				{ contentBlockStop: {} },
				{ messageStop: { stopReason: "end_turn" } },
			]),
		});

		const events: any[] = [];
		const stream = service.converseStream({
			messages: [{ role: "user", content: [{ text: "안녕" }] }],
		});
		for await (const event of stream) {
			events.push(event);
		}

		expect(bedrockMock.commandCalls(ConverseStreamCommand)).toHaveLength(1);
		expect(events.find((e) => e.type === "text_delta")?.text).toBe("바로 응답");
	});
});