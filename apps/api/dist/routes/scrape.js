import { z } from "zod";
import { load as loadHtml } from "cheerio";
import { request } from "undici";
const bodySchema = z.object({ url: z.string().url() });
export const scrapeRoutes = async (app) => {
    app.post("/scrape", async (req, reply) => {
        const parsed = bodySchema.safeParse(req.body);
        if (!parsed.success)
            return reply.code(400).send(parsed.error);
        const { url } = parsed.data;
        // Simple static fetch
        const res = await request(url, { headers: { "User-Agent": "pitch.place-bot/0.1" } });
        const html = await res.body.text();
        const $ = loadHtml(html);
        // Heuristics for common listing sites (img tags and meta/og images)
        const imgs = new Set();
        $("img").each((_, el) => {
            const src = $(el).attr("src") || $(el).attr("data-src");
            if (src && isProbablySpaceImage($(el)))
                imgs.add(new URL(src, url).toString());
        });
        $(`meta[property="og:image"], meta[name="twitter:image"]`).each((_, el) => {
            const src = $(el).attr("content");
            if (src)
                imgs.add(new URL(src, url).toString());
        });
        return { images: Array.from(imgs) };
    });
};
function isProbablySpaceImage(el) {
    const alt = el.attr("alt")?.toLowerCase() ?? "";
    // incredibly dumb heuristic for MVP; refine later
    return !alt.includes("map") && !alt.includes("logo") && !alt.includes("avatar");
}
