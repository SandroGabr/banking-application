import { buildFastify } from "./app.js";
import { env } from "./config/env.js";

const fastify = buildFastify(env);

let isShuttingDown = false;
let shutdownExitCode: 0 | 1 = 0;

const shutdown = async (signal: string, exitCode: 0 | 1) => {
  if (exitCode === 1) {
    shutdownExitCode = 1;
  }
  if (isShuttingDown) {
    if (signal === "SIGINT" || signal === "SIGTERM") {
      fastify.log.warn("Received second signal. Forcing shutdown immediately.");
      process.exit(1);
    }
    return;
  }

  isShuttingDown = true;

  fastify.log.info(`Received ${signal}. Shutting down gracefully...`);

  const timeout = setTimeout(() => {
    fastify.log.error("Server shutdown timed out. Forcing exit.");
    process.exit(1);
  }, 8000);

  timeout.unref();

  try {
    await fastify.close();

    clearTimeout(timeout);

    fastify.log.info("Server shutdown complete.");
    process.exit(shutdownExitCode);
  } catch (err) {
    clearTimeout(timeout);

    fastify.log.error(err, "Server shutdown failed.");
    process.exit(1);
  }
};

// Register signal handlers before starting the server.
process.on("SIGINT", () => shutdown("SIGINT", 0));
process.on("SIGTERM", () => shutdown("SIGTERM", 0));

process.on("unhandledRejection", (error) => {
  fastify.log.fatal(
    { err: error },
    "Unhandled promise rejection. Shutting down the server.",
  );
  shutdown("unhandledRejection", 1);
});
process.on("uncaughtException", (error) => {
  fastify.log.fatal(
    { err: error },
    "Uncaught exception. Shutting down the server.",
  );
  shutdown("uncaughtException", 1);
});

// Start the server.
const start = async () => {
  await fastify.listen({ port: env.PORT, host: env.HOST });
};

start().catch((err) => {
  fastify.log.error(err, "Server startup failed.");
  process.exit(1);
});
