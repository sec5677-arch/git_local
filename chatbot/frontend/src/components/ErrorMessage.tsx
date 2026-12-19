const STATUS_MESSAGES: Record<number, string> = {
	400: "잘못된 요청입니다",
	401: "인증이 필요합니다",
	403: "접근 권한이 없습니다",
	404: "요청한 리소스를 찾을 수 없습니다",
	408: "요청 시간이 초과되었습니다",
	429: "요청이 너무 많습니다",
	500: "서버 오류가 발생했습니다",
	502: "게이트웨이 오류가 발생했습니다",
	503: "서비스를 일시적으로 사용할 수 없습니다",
	504: "게이트웨이 응답 시간이 초과되었습니다",
};

interface ErrorMessageProps {
	message: string;
	statusCode?: number;
	onRetry?: () => void;
	onDismiss?: () => void;
}

export function ErrorMessage({ message, statusCode, onRetry, onDismiss }: ErrorMessageProps) {
	const displayMessage =
		(statusCode !== undefined ? STATUS_MESSAGES[statusCode] : undefined) ?? message;

	return (
		<div
			role="alert"
			className="flex items-center justify-between gap-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
		>
			<p className="flex-1">{displayMessage}</p>
			<div className="flex shrink-0 gap-2">
				{onRetry && (
					<button
						type="button"
						onClick={onRetry}
						className="rounded-md bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700"
					>
						다시 시도
					</button>
				)}
				{onDismiss && (
					<button
						type="button"
						onClick={onDismiss}
						className="rounded-md border border-red-300 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
					>
						닫기
					</button>
				)}
			</div>
		</div>
	);
}
