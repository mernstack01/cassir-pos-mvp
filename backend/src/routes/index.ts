import { Router } from "express";
import { authRouter } from "../modules/auth/auth.routes.js";
import { productsRouter } from "../modules/products/products.routes.js";
import { ordersRouter } from "../modules/orders/orders.routes.js";
import { paymentWebhookRouter } from "../modules/webhooks/payment.routes.js";
import { reportsRouter } from "../modules/reports/reports.routes.js";
import { devRouter } from "../modules/dev/dev.routes.js";

export const apiRouter = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use("/products", productsRouter);
apiRouter.use("/orders", ordersRouter);
apiRouter.use("/webhooks", paymentWebhookRouter);
apiRouter.use("/reports", reportsRouter);
apiRouter.use("/dev", devRouter);
