import type { ToolCall } from "../../types";

export const TOOL_LABELS: Record<string, string> = {
	get_weather: "날씨 조회",
	web_search: "웹 검색",
	calculator: "계산기",
};

const TOOL_ICONS: Record<string, string> = {
	get_weather: "☀️",
	web_search: "🔍",
	calculator: "🧮",
};

const STATUS_TEXT: Record<ToolCall["status"], string> = {
	pending: "대기 중",
	running: "실행 중...",
	success: "완료",
	error: "실패",
};

const STATUS_STYLES: Record<ToolCall["status"], string> = {
	pending: "bg-gray-300",
	running: "bg-yellow-400 animate-pulse",
	success: "bg-green-500",
	error: "bg-red-500",
};

interface ToolResultProps {
	toolCall: ToolCall;
	toolName?: string;
}

export function ToolResult({ toolCall, toolName }: ToolResultProps) {
	const label = toolName ?? TOOL_LABELS[toolCall.name] ?? toolCall.name;
	const icon = TOOL_ICONS[toolCall.name] ?? "[?]";
	const statusStyle = STATUS_STYLES[toolCall.status];

	return (
		<div className="mt-2 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700">
			<div className="flex items-center gap-2 font-medium">
				<span aria-hidden>{icon}</span>
				<span className={`inline-block h-2 w-2 rounded-full ${statusStyle}`} />
				<span>{label}</span>
				<span className="text-gray-400">{STATUS_TEXT[toolCall.status]}</span>
			</div>
			{toolCall.result && (
				<p className="mt-1 whitespace-pre-wrap text-gray-600">{toolCall.result}</p>
			)}
			{toolCall.status === "error" && (
				<p className="mt-1 text-red-600">도구 실행에 실패했습니다.</p>
			)}
		</div>
	);
}
