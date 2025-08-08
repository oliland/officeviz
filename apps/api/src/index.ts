import 'dotenv/config';
import Fastify from "fastify";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import multipart from "@fastify/multipart";

import { scrapeRoutes } from "./routes/scrape.js";
import { generateRoutes } from "./routes/generate.js";

const server = Fastify({ logger: true });

await server.register(cors, {
  origin: process.env.FRONTEND_URL ?? true,
  credentials: true
});
await server.register(rateLimit, { max: 100, timeWindow: "1 minute" });
await server.register(multipart);

server.get("/health", async () => ({ ok: true }));

await server.register(scrapeRoutes, { prefix: "/api" });
await server.register(generateRoutes, { prefix: "/api" });

const port = Number(process.env.PORT ?? 8787);
await server.listen({ port, host: "0.0.0.0" });
console.log(`API up on http://localhost:${port}`);

const shutdown = async (signal: string) => {
  server.log.info({ signal }, "shutting down");
  try {
    await server.close(); // stops listeners & drains connections
    process.exit(0);
  } catch (err) {
    server.log.error({ err }, "error on shutdown");
    process.exit(1);
  }
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
