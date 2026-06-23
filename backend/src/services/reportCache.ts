import { redis } from "../config/redis.js";

export const salesReportCacheKey = (tenantId: string, from: string, to: string) =>
  `report:sales:${tenantId}:${from}:${to}`;

export const invalidateSalesReportCache = async (tenantId: string) => {
  let cursor = "0";
  do {
    const [nextCursor, keys] = await redis.scan(cursor, "MATCH", `report:sales:${tenantId}:*`, "COUNT", 100);
    cursor = nextCursor;
    if (keys.length) await redis.del(...keys);
  } while (cursor !== "0");
};
