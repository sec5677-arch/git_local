import { useCallback, useEffect, useRef, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import type { Message } from "../types";
import { streamChat, type SSEEvent } from "../services/sse";

interface RawMessage {
	role: "user" | "assistant";
	content: { text: string }[];
}

function toMessage(raw: RawMessage): Message {
	return {
		id: uuidv4(),
		role: raw.role,
		content: raw.content[0]?.text ?? "",
		timestamp: new Date(),
	};
}

export function useChat(sessionId: string) {
	const [messages, setMessages] = useState<Message[]>([]);
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const controllerRef = useRef<AbortController | null>(null);
	// 초기 히스토리 로드가 끝나기 전에 사용자가 메시지를 보내면, 느리게 도착한
	// 로드 결과가 그 사이 추가된 메시지를 덮어쓰지 않도록 막는다.
	const interactedRef = useRef(false);

	useEffect(() => {
		interactedRef.current = false;
		setMessages([]);
		setIsLoading(false);
		setError(null);

		let cancelled = false;

		(async () => {
			try {
				const response = await fetch(`/api/sessions/${sessionId}/messages`);
				const data = (await response.json()) as RawMessage[];
				if (!cancelled && !interactedRef.current) {
					setMessages(data.map(toMessage));
				}
			} catch {
				// 초기 히스토리 로드 실패는 치명적이지 않으므로 무시한다
			}
		})();

		return () => {
			cancelled = true;
		};
	}, [sessionId]);

	const sendMessage = useCallback(
		async (text: string) => {
			interactedRef.current = true;

			const userMessage: Message = {
				id: uuidv4(),
				role: "user",
				content: text,
				timestamp: new Date(),
			};
			const assistantId = uuidv4();
			const assistantMessage: Message = {
				id: assistantId,
				role: "assistant",
				content: "",
				timestamp: new Date(),
			};

			setMessages((prev) => [...prev, userMessage, assistantMessage]);
			setIsLoading(true);
			setError(null);

			const controller = new AbortController();
			controllerRef.current = controller;

			const handleEvent = (event: SSEEvent) => {
				switch (event.type) {
					case "text":
						setMessages((prev) =>
							prev.map((message) =>
								message.id === assistantId
									? { ...message, content: message.content + (event.content ?? "") }
									: message,
							),
						);
						break;
					case "tool_start":
						setMessages((prev) =>
							prev.map((message) =>
								message.id === assistantId
									? {
											...message,
											toolCalls: [
												...(message.toolCalls ?? []),
												{
													id: event.toolId as string,
													name: event.toolName as string,
													input: {},
													status: "running" as const,
												},
											],
										}
									: message,
							),
						);
						break;
					case "tool_result":
						setMessages((prev) =>
							prev.map((message) =>
								message.id === assistantId
									? {
											...message,
											toolCalls: message.toolCalls?.map((toolCall) =>
												toolCall.id === event.toolId
													? {
															...toolCall,
															status: "success" as const,
															result: event.toolResult as string,
														}
													: toolCall,
											),
										}
									: message,
							),
						);
						break;
					case "error":
						setError((event.error as string) ?? "알 수 없는 오류가 발생했습니다.");
						break;
					default:
						break;
				}
			};

			try {
				await streamChat(sessionId, text, handleEvent, controller.signal);
			} catch (err) {
				setError(err instanceof Error ? err.message : "알 수 없는 오류가 발생했습니다.");
			} finally {
				setIsLoading(false);
			}
		},
		[sessionId],
	);

	const cancelStream = useCallback(() => {
		controllerRef.current?.abort();
	}, []);

	const clearMessages = useCallback(() => {
		setMessages([]);
	}, []);

	return { messages, isLoading, error, sendMessage, cancelStream, clearMessages };
}
