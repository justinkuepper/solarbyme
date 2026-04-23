import express, { Application, Request, Response } from "express";
import { createYoga } from "graphql-yoga";
import { env } from "./env";
import { db } from "./db/client";
import { schema } from "./graphql/schema";

const app: Application = express();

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

app.listen(env.PORT, () => {
  console.log(`Server listening on http://localhost:${env.PORT}`);
  console.log(`GraphQL at     http://localhost:${env.PORT}/graphql`);
});
