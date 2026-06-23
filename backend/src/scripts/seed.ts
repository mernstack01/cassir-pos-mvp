import bcrypt from "bcryptjs";
import { connectDb } from "../config/db.js";
import { redis } from "../config/redis.js";
import { Tenant } from "../models/Tenant.js";
import { User } from "../models/User.js";
import { Product } from "../models/Product.js";

const tenants = [
  { _id: "tenant-a", name: "North Market" },
  { _id: "tenant-b", name: "South Market" }
];

const products = [
  ["Coffee Beans", 1299, 700, 50],
  ["Green Tea", 899, 420, 35],
  ["Chocolate Bar", 299, 120, 80],
  ["Notebook", 499, 210, 45],
  ["Sparkling Water", 199, 80, 100],
  ["Olive Oil", 1599, 920, 25]
] as const;

await connectDb();

for (const tenant of tenants) {
  await Tenant.updateOne({ _id: tenant._id }, { $set: tenant }, { upsert: true });

  const passwordHash = await bcrypt.hash("password123", 10);
  await User.updateOne(
    { tenantId: tenant._id, email: `admin@${tenant._id}.test` },
    { $set: { tenantId: tenant._id, email: `admin@${tenant._id}.test`, passwordHash, role: "admin", name: `${tenant.name} Admin` } },
    { upsert: true }
  );
  await User.updateOne(
    { tenantId: tenant._id, email: `cashier@${tenant._id}.test` },
    { $set: { tenantId: tenant._id, email: `cashier@${tenant._id}.test`, passwordHash, role: "cashier", name: `${tenant.name} Cashier` } },
    { upsert: true }
  );

  for (const [name, salePrice, costPrice, stock] of products) {
    await Product.updateOne(
      { tenantId: tenant._id, name },
      { $set: { tenantId: tenant._id, name, salePrice, costPrice, stock } },
      { upsert: true }
    );
  }
}

await redis.flushdb();
console.log("Seed complete. Password for all users: password123");
process.exit(0);
