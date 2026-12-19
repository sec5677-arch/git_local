import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
	children: ReactNode;
	fallback?: ReactNode;
}

interface ErrorBoundaryState {
	hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
	state: ErrorBoundaryState = { hasError: false };

	static getDerivedStateFromError(): ErrorBoundaryState {
		return { hasError: true };
	}

	componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
		console.error("ErrorBoundary caught an error:", error, errorInfo);
	}

	handleReload = (): void => {
		window.location.reload();
	};

	render(): ReactNode {
		if (!this.state.hasError) {
			return this.props.children;
		}

		if (this.props.fallback) {
			return this.props.fallback;
		}

		return (
			<div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center text-gray-700">
				<p className="text-lg font-medium">문제가 발생했습니다</p>
				<button
					type="button"
					onClick={this.handleReload}
					className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white"
				>
					새로고침
				</button>
			</div>
		);
	}
}
