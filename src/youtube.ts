import Innertube from "youtubei.js";
import { obsidianFetch } from "./obsidian_fetch";

interface Video {
	title: string;
	channel_name: string;
	date: string;
	video_url: string;
	thumbnail_url: string;
};

export async function searchYouTube(videoId: string): Promise<Video> {
	const yt = await Innertube.create({ fetch: obsidianFetch })

	const video = await yt.getInfo(videoId);

	const title = video.basic_info.title || "";

	const channel_name = video.basic_info.channel?.name || "";

	const date = video.primary_info?.published.text || "";

	const video_url = `https://www.youtube.com/watch?v=${videoId}`

	const thumbnail_url = video.basic_info.thumbnail?.first()?.url || "";

	return {
		title,
		channel_name,
		date,
		video_url,
		thumbnail_url,
	}
}

export function extractYouTubeVideoId(input: string): string | null {
	const trimmed = input.trim();
	if (!trimmed)
		return null;

	let url: URL;
	try {
		url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
	} catch {
		return trimmed;
	}

	const host = url.hostname.replace(/^www\.|^m\.|^music\./, '');

	if (host === 'youtu.be') {
		const segment = url.pathname.split('/').filter(Boolean)[0];
		return segment || null;
	}

	if (host === 'youtube.com') {
		const v = url.searchParams.get('v');
		if (v) return v;

		const segments = url.pathname.split('/').filter(Boolean);
		const knownPrefixes = new Set(['shorts', 'embed', 'live', 'v']);
		const prefixIndex = segments.findIndex((seg) => knownPrefixes.has(seg));
		if (prefixIndex !== -1 && segments[prefixIndex + 1]) {
			return segments[prefixIndex + 1] || null;
		}
	}

	return null;
}
