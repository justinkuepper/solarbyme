import cors from "cors";
import express, { Application, Request, Response } from "express";
import { createYoga } from "graphql-yoga";
import pinoHttp from "pino-http";
import { env } from "./env";
import { db, pool } from "./db/client";
import { schema } from "./graphql/schema";
import { logger } from "./logger";

const app: Application = express();

app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(pinoHttp({ logger }));
app.use(express.json());

app.get("/", (req: Request, res: Response) => {
  res.send("API works.");
});

const yoga = createYoga({
  schema,
  context: () => ({ db }),
  graphqlEndpoint: "/graphql",
});

app.use(yoga.graphqlEndpoint, yoga);

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT, graphql: `/graphql` }, "server listening");
});

const SHUTDOWN_TIMEOUT_MS = 10_000;
let shuttingDown = false;

async function shutdown(signal: NodeJS.Signals) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, "shutdown: draining");

  const forceExit = setTimeout(() => {
    logger.error("shutdown: timed out, forcing exit");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExit.unref();

  try {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await pool.end();
    logger.info("shutdown: complete");
    process.exit(0);
  } catch (err) {
    logger.error({ err }, "shutdown: error while closing");
    process.exit(1);
  }
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
