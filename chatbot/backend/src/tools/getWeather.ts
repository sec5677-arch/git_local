import * as https from "node:https";
import type { Tool } from "../types/tool";

const MAX_RETRIES = 3;
const BASE_DELAY_MS = 100;

interface GeocodingResult {
	latitude: number;
	longitude: number;
	name: string;
	country: string;
}

interface HttpResponse {
	ok: boolean;
	status: number;
	json: () => Promise<unknown>;
}

type Fetcher = (url: string) => Promise<HttpResponse>;

function httpsFetch(url: string): Promise<HttpResponse> {
	return new Promise((resolve, reject) => {
		https
			.get(url, { family: 4 }, (res) => {
				let body = "";
				res.on("data", (chunk) => {
					body += chunk;
				});
				res.on("end", () => {
					const status = res.statusCode ?? 0;
					resolve({
						ok: status >= 200 && status < 300,
						status,
						json: async () => JSON.parse(body),
					});
				});
			})
			.on("error", reject);
	});
}

function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithRetry(
	fetcher: Fetcher,
	url: string,
): Promise<HttpResponse> {
	let lastError: unknown;
	for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
		try {
			const response = await fetcher(url);
			if (!response.ok && response.status >= 500) {
				// 서버 오류(5xx)는 네트워크 에러와 마찬가지로 재시도 가능한 에러로 취급한다.
				throw new Error(`날씨 API 서버 오류: ${response.status}`);
			}
			return response;
		} catch (error) {
			lastError = error;
			if (attempt < MAX_RETRIES - 1) {
				await sleep(BASE_DELAY_MS * 2 ** attempt);
			}
		}
	}
	throw lastError;
}

async function toJson(response: HttpResponse): Promise<unknown> {
	if (!response.ok) {
		throw new Error(`날씨 API 호출 실패: ${response.status}`);
	}
	return response.json();
}

async function getWeatherReport(
	city: string,
	getResponse: (url: string) => Promise<HttpResponse>,
): Promise<string> {
	const geocodingUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`;
	const geocodingResponse = await getResponse(geocodingUrl);
	const geocodingData = (await toJson(geocodingResponse)) as {
		results?: GeocodingResult[];
	};

	if (!geocodingData.results || geocodingData.results.length === 0) {
		throw new Error("City not found");
	}

	const { latitude, longitude, name, country } = geocodingData.results[0];

	const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m`;
	const weatherResponse = await getResponse(weatherUrl);
	const weatherData = (await toJson(weatherResponse)) as {
		current: {
			temperature_2m: number;
			relative_humidity_2m: number;
			weather_code: number;
			wind_speed_10m: number;
		};
	};

	const { temperature_2m, relative_humidity_2m, wind_speed_10m } =
		weatherData.current;

	return `${name}, ${country}: 기온 ${temperature_2m}°C, 습도 ${relative_humidity_2m}%, 풍속 ${wind_speed_10m}m/s`;
}

export async function executeGetWeather(
	input: Record<string, unknown>,
	fetcher: Fetcher = httpsFetch,
): Promise<string> {
	const city = String(input.city ?? "");
	return getWeatherReport(city, fetcher);
}

export async function executeGetWeatherWithRetry(
	input: Record<string, unknown>,
	fetcher: Fetcher = httpsFetch,
): Promise<string> {
	const city = String(input.city ?? "");
	return getWeatherReport(city, (url) => fetchWithRetry(fetcher, url));
}

export const getWeatherTool: Tool = {
	definition: {
		toolSpec: {
			name: "get_weather",
			description: "도시 이름으로 현재 날씨 정보를 조회합니다.",
			inputSchema: {
				json: {
					type: "object",
					properties: {
						city: {
							type: "string",
							description: "날씨를 조회할 도시 이름 (예: 서울, Seoul)",
						},
					},
					required: ["city"],
				},
			},
		},
	},
	execute: (input) => executeGetWeatherWithRetry(input),
};
