import type { FastifyPluginAsync } from "fastify";
import { setTimeout as sleep } from "node:timers/promises";
export const debugPlugin: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: { ms?: string } }>(
    "/debug/wait",
    async (request, reply) => {
      const waitTime = Number(request.query.ms ?? 3000);
      await sleep(waitTime);
      return {
        waitedFor: waitTime,
      };
    },
  );

  fastify.get("/debug/unhandled", async () => {
    Promise.reject(new Error("This is an unhandled rejection"));

    return { success: true };
  });
  fastify.get<{ Querystring: { ms?: string } }>(
    "/debug/block",
    async (request, reply) => {
      const waitTime = Number(request.query.ms ?? 3000);
      const startTime = Date.now();
      while (Date.now() - startTime < waitTime) {
        // Busy wait
      }
      return {
        blockedFor: waitTime,
      };
    },
  );
};
