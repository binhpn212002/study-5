import * as bcrypt from "bcrypt";
import { DataSource } from "typeorm";
import { User } from "../entities/user.entity";
import { UserRole, UserStatus } from "../../common/constants/user.constant";

export async function seedUsers(db: DataSource) {
  const users = db.getRepository(User);
  const email = "admin@gmail.com";
  const local =
    process.env.NODE_ENV === "development" &&
    ["localhost", "127.0.0.1"].includes(process.env.DB_HOST ?? "localhost");
  const existing = await users.findOneBy({ email });
  if (existing && !(local && process.env.RESET_LOCAL_ADMIN === "1")) return;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (
    !password ||
    password.length < (local ? 6 : 10) ||
    Buffer.byteLength(password) > 72
  )
    throw new Error(
      "Set SEED_ADMIN_PASSWORD (6+ characters locally, otherwise 10+, max 72 bytes)",
    );
  if (existing) {
    if (existing.role !== UserRole.ADMIN)
      throw new Error("Expected admin account");
    await users.update(existing.id, {
      passwordHash: await bcrypt.hash(password, 12),
    });
    return;
  }
  await users.insert({
    email,
    phone: "0900000001",
    firstName: "Local",
    lastName: "Admin",
    role: UserRole.ADMIN,
    status: UserStatus.ACTIVE,
    passwordHash: await bcrypt.hash(password, 12),
  });
}
