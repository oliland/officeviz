import { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { CheerioAPI, load as loadHtml } from "cheerio";
import { request } from "undici";
import sharp from "sharp";

const bodySchema = z.object({ url: z.string().url() });

export const scrapeRoutes: FastifyPluginAsync = async (app) => {
  app.post("/scrape", async (req, reply) => {
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send(parsed.error);
    const { url } = parsed.data;

    const res = await request(url, { headers: { "User-Agent": "pitch.place/0.2" } });
    const html = await res.body.text();
    const $: CheerioAPI = loadHtml(html);

    const raw = new Set<string>();
    $("img").each((_, el) => {
      const src = $(el).attr("src") || $(el).attr("data-src") || $(el).attr("data-lazy");
      if (src) raw.add(new URL(src, url).toString());
    });
    $(`meta[property="og:image"], meta[name="twitter:image"]`).each((_, el) => {
      const src = $(el).attr("content");
      if (src) raw.add(new URL(src, url).toString());
    });

    const filtered: string[] = [];
    console.log(raw);
    for (const imgUrl of raw) {
      // Download a small chunk; many servers require full fetch for dimensions, so just stream fully
      const r = await request(imgUrl);
      const buf = Buffer.from(await r.body.arrayBuffer());
      const meta = await sharp(buf).metadata();
      const w = meta.width ?? 0;
      const h = meta.height ?? 0;
      console.log(w, h);
      if (Math.min(w, h) >= 800) filtered.push(imgUrl);
    }
    return { images: filtered };
  });
};
