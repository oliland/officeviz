// apps/api/src/routes/generate.ts
import OpenAI, { toFile } from "openai";
import { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { request } from "undici";
import sharp from "sharp";

const bodySchema = z.object({
  imageUrl: z.string().url(),
  prompt: z.string().min(3),
  // Accept any WxH, but we will normalize to OpenAI-supported squares.
  size: z.string().regex(/^\d+x\d+$/).optional(),
  n: z.number().int().min(1).max(4).optional(),
  input_fidelity: z.enum(["low", "high"]).optional(),
});

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

export const generateRoutes: FastifyPluginAsync = async (app) => {
  app.post("/generate", async (req, reply) => {
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send(parsed.error);

    const { imageUrl, prompt, n = 1, input_fidelity = "high" } = parsed.data;
    let size = "1024x1024";

    // 1) Fetch image
    const res = await request(imageUrl);
    if (res.statusCode! >= 400) return reply.code(400).send({ error: "Could not fetch imageUrl" });
    const srcBuf = Buffer.from(await res.body.arrayBuffer());

    // 2) Pad to square so edits preserve composition (OpenAI requires square outputs)
    const s = 1024;
    const squaredBuf = await sharp(srcBuf)
      .rotate() // auto-orient
      .resize({ width: s, height: s, fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 1 } })
      .png()
      .toBuffer();

    // 3) Convert to File and call Images Edit
    const imageFile = await toFile(squaredBuf, "input.png", { type: "image/png" });

    const result = await openai.images.edit({
      model: "gpt-image-1",
      prompt,
      image: [imageFile],
      size,
      n,
      input_fidelity,
    });

    const outputs = (result.data ?? []).map((img, i) => ({
      url: `data:image/png;base64,${img.b64_json}`,
      label: i === 0 ? `Fit-out: ${prompt}` : `Variant ${i + 1}`,
    }));

    return { outputs };
  });
};
