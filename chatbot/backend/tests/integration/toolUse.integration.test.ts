import request from "supertest";
import { createApp } from "../../src/app";
import { Application } from "express";
import {
	BedrockRuntimeClient,
	ConverseStreamCommand,
} from "@aws-sdk/client-bedrock-runtime";
import { mockClient } from "aws-sdk-client-mock";

const bedrockMock = mockClient(BedrockRuntimeClient);

describe("Tool Use 통합 테스트", () => {
	let app: Application;

	beforeAll(() => {
		app = createApp();
	});

	beforeEach(() => {
		bedrockMock.reset();
	});

	describe("get_current_time 도구", () => {
		it("시간 도구를 실행하고 응답을 반환한다", async () => {
			// 1. 세션 생성
			const sessionResponse = await request(app).post("/api/sessions").send({});

			const sessionId = sessionResponse.body.id;

			// 2. 첫 번째 응답: toolUse 요청, 두 번째 응답: 최종 텍스트 (체이닝)
			bedrockMock
				.on(ConverseStreamCommand)
				.resolvesOnce({
					stream: createMockStream([
						{
							contentBlockStart: {
								start: {
									toolUse: {
										toolUseId: "tool-1",
										name: "get_current_time",
									},
								},
							},
						},
						{
							contentBlockDelta: {
								delta: {
									toolUse: { input: '{"timezone": "Asia/Seoul"}' },
								},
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
								delta: { text: "현재 서울 시간은 " },
							},
						},
						{
							contentBlockDelta: {
								delta: { text: "오후 3시 30분입니다." },
							},
						},
						{ contentBlockStop: {} },
						{ messageStop: { stopReason: "end_turn" } },
						{ metadata: { usage: { inputTokens: 30, outputTokens: 15 } } },
					]),
				});

			// 3. 채팅 요청
			const response = await request(app)
				.post("/api/chat")
				.send({ sessionId, message: "지금 몇 시야?" });

			expect(response.status).toBe(200);

			// SSE 응답 파싱
			const sseText = response.text;
			const events = sseText
				.split("\n\n")
				.filter((block: string) => block.trim() !== "")
				.map((block: string) => {
					const lines = block.split("\n");
					const eventLine = lines.find((l: string) => l.startsWith("event:"));
					const dataLine = lines.find((l: string) => l.startsWith("data:"));
					return {
						event: eventLine?.replace("event: ", ""),
						data: dataLine ? JSON.parse(dataLine.replace("data: ", "")) : null,
					};
				});

			// tool_start 이벤트가 있는지 확인
			const toolStartEvent = events.find(
				(e: { event?: string }) => e.event === "tool_start",
			);
			expect(toolStartEvent).toBeDefined();
			expect(toolStartEvent?.data?.toolName).toBe("get_current_time");

			// tool_result 이벤트가 있는지 확인
			const toolResultEvent = events.find(
				(e: { event?: string }) => e.event === "tool_result",
			);
			expect(toolResultEvent).toBeDefined();

			// 최종 텍스트 이벤트가 있는지 확인
			const textEvents = events.filter(
				(e: { event?: string }) => e.event === "text",
			);
			expect(textEvents.length).toBeGreaterThanOrEqual(1);
		});
	});
});

function createMockStream(events: any[]): AsyncIterable<any> {
	return {
		async *[Symbol.asyncIterator]() {
			for (const event of events) {
				yield event;
			}
		},
	};
}