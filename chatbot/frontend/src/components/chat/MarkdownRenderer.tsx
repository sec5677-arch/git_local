import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";

interface MarkdownRendererProps {
	content: string;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
	return (
		<ReactMarkdown
			remarkPlugins={[remarkGfm]}
			components={{
				code({ node: _node, className, children, ...props }) {
					const match = /language-(\w+)/.exec(className ?? "");

					if (!match) {
						return (
							<code className="rounded bg-gray-100 px-1 py-0.5 text-red-600" {...props}>
								{children}
							</code>
						);
					}

					return (
						<SyntaxHighlighter style={oneDark} language={match[1]} PreTag="div">
							{String(children).replace(/\n$/, "")}
						</SyntaxHighlighter>
					);
				},
				a({ node: _node, children, ...props }) {
					return (
						<a
							className="text-primary underline"
							target="_blank"
							rel="noopener noreferrer"
							{...props}
						>
							{children}
						</a>
					);
				},
				ul({ node: _node, children, ...props }) {
					return (
						<ul className="my-2 list-disc pl-6" {...props}>
							{children}
						</ul>
					);
				},
				ol({ node: _node, children, ...props }) {
					return (
						<ol className="my-2 list-decimal pl-6" {...props}>
							{children}
						</ol>
					);
				},
				li({ node: _node, children, ...props }) {
					return (
						<li className="my-1" {...props}>
							{children}
						</li>
					);
				},
				blockquote({ node: _node, children, ...props }) {
					return (
						<blockquote
							className="my-2 border-l-4 border-gray-300 pl-4 italic text-gray-600"
							{...props}
						>
							{children}
						</blockquote>
					);
				},
				h1({ node: _node, children, ...props }) {
					return (
						<h1 className="mb-2 mt-4 text-2xl font-bold" {...props}>
							{children}
						</h1>
					);
				},
				h2({ node: _node, children, ...props }) {
					return (
						<h2 className="mb-2 mt-3 text-xl font-bold" {...props}>
							{children}
						</h2>
					);
				},
				h3({ node: _node, children, ...props }) {
					return (
						<h3 className="mb-1 mt-2 text-lg font-semibold" {...props}>
							{children}
						</h3>
					);
				},
				table({ node: _node, children, ...props }) {
					return (
						<div className="my-2 overflow-x-auto">
							<table className="min-w-full border-collapse border border-gray-300" {...props}>
								{children}
							</table>
						</div>
					);
				},
				thead({ node: _node, children, ...props }) {
					return (
						<thead className="bg-gray-100" {...props}>
							{children}
						</thead>
					);
				},
				th({ node: _node, children, ...props }) {
					return (
						<th className="border border-gray-300 px-3 py-2 text-left font-semibold" {...props}>
							{children}
						</th>
					);
				},
				td({ node: _node, children, ...props }) {
					return (
						<td className="border border-gray-300 px-3 py-2" {...props}>
							{children}
						</td>
					);
				},
			}}
		>
			{content}
		</ReactMarkdown>
	);
}
