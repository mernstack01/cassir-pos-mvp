import { Router } from "express";
import { authenticate } from "../../middleware/auth.js";
import { requireRole } from "../../middleware/roles.js";
import { Order } from "../../models/Order.js";
import { redis } from "../../config/redis.js";
import { salesReportCacheKey } from "../../services/reportCache.js";

export const reportsRouter = Router();

const parseRangeDate = (value: string, boundary: "from" | "to") => {
  if (!value) {
    return boundary === "from" ? new Date("1970-01-01T00:00:00.000Z") : new Date();
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00.000Z`);
    if (boundary === "to") {
      date.setUTCDate(date.getUTCDate() + 1);
      date.setUTCMilliseconds(date.getUTCMilliseconds() - 1);
    }
    return date;
  }

  return new Date(value);
};

reportsRouter.get("/sales", authenticate, requireRole("admin"), async (req, res) => {
  const from = String(req.query.from ?? "");
  const to = String(req.query.to ?? "");
  const fromDate = parseRangeDate(from, "from");
  const toDate = parseRangeDate(to, "to");

  if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) {
    res.status(400).json({ message: "Invalid date range" });
    return;
  }

  const cacheKey = salesReportCacheKey(req.user!.tenantId, fromDate.toISOString(), toDate.toISOString());
  const cached = await redis.get(cacheKey);
  if (cached) {
    res.json({ ...JSON.parse(cached), cached: true });
    return;
  }

  const [report] = await Order.aggregate([
    {
      $match: {
        tenantId: req.user!.tenantId,
        status: "paid",
        paidAt: { $gte: fromDate, $lte: toDate }
      }
    },
    {
      $facet: {
        summary: [
          {
            $project: {
              totalAmount: 1,
              margin: {
                $sum: {
                  $map: {
                    input: "$items",
                    as: "item",
                    in: {
                      $multiply: [
                        { $subtract: ["$$item.salePrice", "$$item.costPrice"] },
                        "$$item.quantity"
                      ]
                    }
                  }
                }
              }
            }
          },
          {
            $group: {
              _id: null,
              totalRevenue: { $sum: "$totalAmount" },
              totalMargin: { $sum: "$margin" },
              orderCount: { $sum: 1 }
            }
          }
        ],
        topSellingProducts: [
          { $unwind: "$items" },
          {
            $group: {
              _id: "$items.productId",
              productName: { $first: "$items.productName" },
              quantitySold: { $sum: "$items.quantity" },
              revenue: { $sum: "$items.lineTotal" }
            }
          },
          { $sort: { quantitySold: -1, revenue: -1 } },
          { $limit: 5 },
          {
            $project: {
              _id: 0,
              productId: "$_id",
              productName: 1,
              quantitySold: 1,
              revenue: 1
            }
          }
        ]
      }
    },
    {
      $project: {
        totalRevenue: { $ifNull: [{ $first: "$summary.totalRevenue" }, 0] },
        totalMargin: { $ifNull: [{ $first: "$summary.totalMargin" }, 0] },
        orderCount: { $ifNull: [{ $first: "$summary.orderCount" }, 0] },
        topSellingProducts: 1
      }
    }
  ]);

  const payload = report ?? { totalRevenue: 0, totalMargin: 0, orderCount: 0, topSellingProducts: [] };
  await redis.set(cacheKey, JSON.stringify(payload), "EX", 300);
  res.json({ ...payload, cached: false });
});
