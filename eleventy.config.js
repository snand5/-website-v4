import { DateTime } from "luxon";
import markdownIt from "markdown-it";
import markdownItFootnote from "markdown-it-footnote";
import pluginRss from "@11ty/eleventy-plugin-rss";

// See https://moment.github.io/luxon/#/zones?id=specifying-a-zone
const TIME_ZONE = "Australia/Brisbane";

export default function (eleventyConfig) {
	eleventyConfig.addDateParsing(function(dateValue) {
		let localDate;
		if(dateValue instanceof Date) { // and YAML
			localDate = DateTime.fromJSDate(dateValue, { zone: "utc" }).setZone(TIME_ZONE, { keepLocalTime: true });
		} else if(typeof dateValue === "string") {
			localDate = DateTime.fromISO(dateValue, { zone: TIME_ZONE });
		}
		if (localDate?.isValid === false) {
			throw new Error(`Invalid \`date\` value (${dateValue}) is invalid for ${this.page.inputPath}: ${localDate.invalidReason}`);
		}
		return localDate;
	});
    	// async-friendly
	eleventyConfig.addCollection("posts", async (collectionsApi) => {
		// get items
		return collectionsApi.getFilteredByGlob("src/posts/*.md");
	});
    eleventyConfig.addPassthroughCopy("src/assets");
    eleventyConfig.addPassthroughCopy("src/CNAME");
    const md = markdownIt({ html: true }).use(markdownItFootnote);
    // mark each footnote as an h-cite (https://indieweb.org/citation), without needing per-post markup
    md.renderer.rules.footnote_open = (tokens, idx, options, env, slf) => {
        let id = slf.rules.footnote_anchor_name(tokens, idx, options, env, slf);
        if (tokens[idx].meta.subId > 0) id += `:${tokens[idx].meta.subId}`;
        return `<li id="fn${id}" class="footnote-item h-cite">`;
    };
    eleventyConfig.setLibrary("md", md);

    eleventyConfig.addPlugin(pluginRss);

    // Eleventy converts the Luxon DateTime from addDateParsing back to a plain
    // JS Date internally (see Template.js#getMappedDate), so `date` here is a
    // JS Date representing the correct instant — format it back into
    // Brisbane wall-clock time explicitly rather than the build machine's zone.
    eleventyConfig.addFilter("readableDate", (date) =>
        date.toLocaleDateString("en-AU", { year: "numeric", month: "long", day: "numeric", timeZone: TIME_ZONE })
    );
    eleventyConfig.addFilter("htmlDateString", (date) => date.toISOString());

    // excludes same-domain mentions (e.g. this site's own tag/archive pages linking to a post) —
    // those are real links, not visitor responses, and showing them as "Someone" is misleading
    eleventyConfig.addFilter("webmentionsForUrl", (mentions, url, domain) =>
        (mentions || []).filter(
            (mention) => mention["wm-target"] === url && !(mention["wm-source"] || "").includes(domain)
        )
    );

    // whether a nav item's href is the current page, for aria-current
    eleventyConfig.addFilter("isActivePath", (pageUrl, href) => pageUrl === href);

    // tag slug matching Letterboxd's /journal/archive/tag/ convention (e.g. "academy awards" -> "academy+awards")
    eleventyConfig.addFilter("tagSlug", (tag) => tag.trim().toLowerCase().replace(/\s+/g, "+"));

    // every distinct `section` used across posts, for /sections/
    eleventyConfig.addCollection("sectionList", (collectionApi) => {
        const sections = new Set();
        collectionApi.getFilteredByGlob("src/posts/*.md").forEach((post) => {
            if (post.data.section) sections.add(post.data.section);
        });
        return [...sections].sort();
    });

    // every topical tag used across posts, for /tags/
    eleventyConfig.addCollection("tagList", (collectionApi) => {
        const tags = new Set();
        collectionApi.getFilteredByGlob("src/posts/*.md").forEach((post) => {
            (post.data.tags || []).forEach((tag) => tags.add(tag));
        });
        return [...tags].sort();
    });

    // everything, bucketed by year (newest year first, newest post first), for /archive/
    eleventyConfig.addCollection("archiveByYear", (collectionApi) => {
        const posts = collectionApi.getFilteredByGlob("src/posts/*.md").reverse();
        const years = new Map();
        posts.forEach((post) => {
            const year = DateTime.fromJSDate(post.date).setZone(TIME_ZONE).year;
            if (!years.has(year)) years.set(year, []);
            years.get(year).push(post);
        });
        return [...years.entries()].map(([year, items]) => ({ year, items }));
    });

    return {
        dir: {
            input: "src",
            output: "dist",
        },
    };
};