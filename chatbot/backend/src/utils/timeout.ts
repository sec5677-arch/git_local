export async function executeWithTimeout<T>(
	fn: () => Promise<T>,
	ms: number,
): Promise<T> {
	return Promise.race([
		fn(),
		new Promise<never>((_resolve, reject) => {
			setTimeout(() => reject(new Error("Tool execution timeout")), ms);
		}),
	]);
}
