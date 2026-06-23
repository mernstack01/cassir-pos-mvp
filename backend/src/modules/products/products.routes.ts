import { Router } from "express";
import { Product } from "../../models/Product.js";
import { authenticate } from "../../middleware/auth.js";

export const productsRouter = Router();

productsRouter.get("/", authenticate, async (req, res) => {
  const search = String(req.query.search ?? "").trim();
  const page = Math.max(Number(req.query.page ?? 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit ?? 12), 1), 50);
  const skip = (page - 1) * limit;

  const filter = search
    ? { tenantId: req.user!.tenantId, $text: { $search: search } }
    : { tenantId: req.user!.tenantId };

  const [items, total] = await Promise.all([
    Product.find(filter)
      .select("_id name salePrice stock")
      .sort(search ? { score: { $meta: "textScore" }, name: 1 } : { name: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter)
  ]);

  res.json({
    items,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit)
  });
});
