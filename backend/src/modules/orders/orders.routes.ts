import { Router } from "express";
import mongoose, { Types } from "mongoose";
import { z } from "zod";
import { authenticate } from "../../middleware/auth.js";
import { validateBody } from "../../middleware/validate.js";
import { Product } from "../../models/Product.js";
import { Order } from "../../models/Order.js";

const createOrderSchema = z.object({
  items: z.array(
    z.object({
      productId: z.string().refine(Types.ObjectId.isValid, "Invalid productId"),
      quantity: z.number().int().positive().max(999)
    })
  ).min(1)
});

export const ordersRouter = Router();

ordersRouter.post("/", authenticate, validateBody(createOrderSchema), async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    const payload = req.body as z.infer<typeof createOrderSchema>;
    const merged = new Map<string, number>();
    for (const item of payload.items) {
      merged.set(item.productId, (merged.get(item.productId) ?? 0) + item.quantity);
    }

    let createdOrderId: Types.ObjectId | undefined;

    await session.withTransaction(async () => {
      const productIds = [...merged.keys()].map((id) => new Types.ObjectId(id));
      const products = await Product.find({ _id: { $in: productIds }, tenantId: req.user!.tenantId })
        .select("_id name salePrice costPrice stock")
        .session(session);

      if (products.length !== productIds.length) {
        throw Object.assign(new Error("One or more products were not found"), { status: 400 });
      }

      const orderItems = [];
      for (const product of products) {
        const quantity = merged.get(product._id.toString())!;
        if (product.stock < quantity) {
          throw Object.assign(new Error(`Insufficient stock for ${product.name}`), { status: 409 });
        }

        const update = await Product.updateOne(
          { _id: product._id, tenantId: req.user!.tenantId, stock: { $gte: quantity } },
          { $inc: { stock: -quantity } },
          { session }
        );

        if (update.modifiedCount !== 1) {
          throw Object.assign(new Error(`Insufficient stock for ${product.name}`), { status: 409 });
        }

        orderItems.push({
          productId: product._id,
          productName: product.name,
          quantity,
          salePrice: product.salePrice,
          costPrice: product.costPrice,
          lineTotal: product.salePrice * quantity
        });
      }

      const totalAmount = orderItems.reduce((sum, item) => sum + item.lineTotal, 0);
      const [order] = await Order.create(
        [{
          tenantId: req.user!.tenantId,
          cashierId: new Types.ObjectId(req.user!.userId),
          items: orderItems,
          totalAmount,
          status: "pending_payment"
        }],
        { session }
      );
      createdOrderId = order._id;
    });

    const order = await Order.findOne({ _id: createdOrderId, tenantId: req.user!.tenantId })
      .select("_id items.productId items.productName items.quantity items.salePrice items.lineTotal totalAmount status createdAt")
      .lean();

    res.status(201).json({ order });
  } catch (error) {
    const status = (error as { status?: number }).status ?? 500;
    if (status !== 500) {
      res.status(status).json({ message: (error as Error).message });
      return;
    }
    next(error);
  } finally {
    await session.endSession();
  }
});

ordersRouter.get("/:id/receipt", authenticate, async (req, res) => {
  const orderId = String(req.params.id);
  if (!Types.ObjectId.isValid(orderId)) {
    res.status(404).json({ message: "Order not found" });
    return;
  }

  const order = await Order.findOne({ _id: orderId, tenantId: req.user!.tenantId, status: "paid" })
    .select("_id items.productId items.productName items.quantity items.salePrice items.lineTotal totalAmount status paidAt createdAt")
    .lean();

  if (!order) {
    res.status(404).json({ message: "Paid receipt not found" });
    return;
  }

  res.json({ order });
});
