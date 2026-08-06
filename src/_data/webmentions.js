import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import EleventyFetch from "@11ty/eleventy-fetch";

const site = JSON.parse(readFileSync(fileURLToPath(new URL("./site.json", import.meta.url))));
const TOKEN = process.env.WEBMENTION_IO_TOKEN;

export default async function () {
	if (!TOKEN) return [];

	const url = `https://webmention.io/api/mentions.jf2?domain=${site.domain}&token=${TOKEN}&per-page=1000`;
	const feed = await EleventyFetch(url, { duration: "1h", type: "json" });
	return feed.children || [];
}
