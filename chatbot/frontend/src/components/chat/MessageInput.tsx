import { useState, type KeyboardEvent } from "react";

interface MessageInputProps {
	onSend: (message: string) => void;
	isLoading?: boolean;
}

export function MessageInput({ onSend, isLoading = false }: MessageInputProps) {
	const [value, setValue] = useState("");

	function handleSend() {
		const trimmed = value.trim();
		if (!trimmed) {
			return;
		}
		onSend(trimmed);
		setValue("");
	}

	function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
		if (event.key === "Enter" && !event.shiftKey) {
			event.preventDefault();
			handleSend();
		}
	}

	return (
		<div className="flex items-end gap-2 border-t border-gray-200 bg-white p-4">
			<textarea
				className="flex-1 resize-none rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100 disabled:text-gray-400"
				placeholder="메시지를 입력하세요"
				value={value}
				onChange={(event) => setValue(event.target.value)}
				onKeyDown={handleKeyDown}
				disabled={isLoading}
				rows={1}
			/>
			<button
				type="button"
				className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
				onClick={handleSend}
				disabled={isLoading}
			>
				전송
			</button>
		</div>
	);
}
