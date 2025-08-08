import { z } from "zod";
import path from "node:path";
import fs from "node:fs/promises";
import crypto from "node:crypto";
const bodySchema = z.object({
    imageUrl: z.string().url().optional(),
    prompt: z.string().min(3),
});
export const generateRoutes = async (app) => {
    app.post("/generate", async (req, reply) => {
        const parsed = bodySchema.safeParse(req.body);
        if (!parsed.success)
            return reply.code(400).send(parsed.error);
        const { imageUrl, prompt } = parsed.data;
        // MOCK: just echo the input image (or store it) and return a pretend “variant”
        const id = crypto.randomBytes(8).toString("hex");
        const outDir = path.resolve("generated");
        await fs.mkdir(outDir, { recursive: true });
        // In a real version, you’d download imageUrl, call your model, write outputs.
        // For now, write a stub JSON and a placeholder image URL (same as input).
        await fs.writeFile(path.join(outDir, `${id}.json`), JSON.stringify({ imageUrl, prompt }, null, 2), "utf8");
        return {
            id,
            outputs: [
                // later: real CDN URLs. For now just pass-through.
                { url: imageUrl, label: `Mock fit-out for: ${prompt}` }
            ]
        };
    });
};
