import { app } from "./app.js";
import { connectDb } from "./config/db.js";
import { env } from "./config/env.js";
import { redis } from "./config/redis.js";

await connectDb();
await redis.ping();

app.listen(env.port, () => {
  console.log(`Backend listening on ${env.port}`);
});
