import { requestUrl, type RequestUrlParam } from "obsidian";

/**
 * A drop-in replacement for the web `fetch()` API that uses Obsidian's
 * `requestUrl` under the hood. This avoids CORS restrictions that apply
 * to the normal `fetch` when running inside Obsidian.
 *
 * Notes / limitations:
 * - `signal` (AbortController) is not supported by requestUrl and is ignored.
 * - `credentials`, `mode`, `redirect`, `cache`, etc. are not supported and are ignored.
 * - Streaming request/response bodies are not supported; the full body is buffered.
 */
export async function obsidianFetch(
	input: RequestInfo | URL,
	init?: RequestInit
): Promise<Response> {
	const { url, method, headers, body } = await normalizeInput(input, init);

	const requestParam: RequestUrlParam = {
		url,
		method,
		headers,
		body,
		// Don't throw on non-2xx status codes; fetch() doesn't either.
		throw: false,
	};

	const res = await requestUrl(requestParam);

	// Build a Headers object from the plain-object headers Obsidian returns.
	const responseHeaders = new Headers();
	for (const [key, value] of Object.entries(res.headers ?? {})) {
		if (value !== undefined) {
			responseHeaders.append(key, String(value));
		}
	}

	// Wrap the raw bytes in a real Response so .json()/.text()/.blob()/.arrayBuffer()
	// all behave exactly like they would with a normal fetch() response.
	return new Response(res.arrayBuffer, {
		status: res.status,
		statusText: statusTextFor(res.status),
		headers: responseHeaders,
	});
}

async function normalizeInput(
	input: RequestInfo | URL,
	init?: RequestInit
): Promise<{
	url: string;
	method: string;
	headers: Record<string, string>;
	body?: string | ArrayBuffer;
}> {
	let url: string;
	let method = init?.method ?? "GET";
	let headersInit: HeadersInit | undefined = init?.headers;
	let body = init?.body ?? undefined;

	if (input instanceof Request) {
		url = input.url;
		method = init?.method ?? input.method;
		headersInit = init?.headers ?? input.headers;
		if (body === undefined && input.body) {
			// Buffer the Request's body if the caller didn't override it in init.
			body = await input.arrayBuffer();
		}
	} else if (input instanceof URL) {
		url = input.toString();
	} else {
		url = input;
	}

	const headers: Record<string, string> = {};
	if (headersInit) {
		if (headersInit instanceof Headers) {
			headersInit.forEach((value, key) => {
				headers[key] = value;
			});
		} else if (Array.isArray(headersInit)) {
			for (const [key, value] of headersInit) {
				headers[key] = value;
			}
		} else {
			Object.assign(headers, headersInit);
		}
	}

	const normalizedBody = await normalizeBody(body);

	return { url, method, headers, body: normalizedBody };
}

async function normalizeBody(
	body: BodyInit | null | undefined
): Promise<string | ArrayBuffer | undefined> {
	if (body === null || body === undefined) return undefined;

	if (typeof body === "string") return body;
	if (body instanceof ArrayBuffer) return body;
	if (ArrayBuffer.isView(body)) {
		// TypedArray or DataView
		return body.buffer.slice(
			body.byteOffset,
			body.byteOffset + body.byteLength
		);
	}
	if (body instanceof Blob) {
		return await body.arrayBuffer();
	}
	if (body instanceof URLSearchParams) {
		return body.toString();
	}

	// FormData / ReadableStream and other exotic BodyInit types aren't
	// supported by requestUrl. Fall back to string coercion as a last resort.
	return String(body);
}

function statusTextFor(status: number): string {
	const statusTexts: Record<number, string> = {
		200: "OK",
		201: "Created",
		204: "No Content",
		301: "Moved Permanently",
		302: "Found",
		304: "Not Modified",
		400: "Bad Request",
		401: "Unauthorized",
		403: "Forbidden",
		404: "Not Found",
		500: "Internal Server Error",
		502: "Bad Gateway",
		503: "Service Unavailable",
	};
	return statusTexts[status] ?? "";
}
