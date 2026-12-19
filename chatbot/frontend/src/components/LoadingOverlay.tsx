import { LoadingSpinner } from "./LoadingSpinner";

interface LoadingOverlayProps {
	message?: string;
}

export function LoadingOverlay({ message }: LoadingOverlayProps) {
	return (
		<div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/50">
			<LoadingSpinner size="lg" />
			{message && <p className="text-sm font-medium text-white">{message}</p>}
		</div>
	);
}
