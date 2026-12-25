import fs from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";

async function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), "../.env.local");
  try {
    const content = await fs.readFile(envPath, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIndex = trimmed.indexOf("=");
      if (eqIndex === -1) continue;
      const key = trimmed.slice(0, eqIndex).trim();
      let value = trimmed.slice(eqIndex + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  } catch (error) {
    // .env.local optional if variables are already in environment
  }
}

function parseMysqlUrl(rawUrl) {
  const match = rawUrl.match(
    /^mysql:\/\/([^:]+):(.+)@([^@/:]+)(?::(\d+))?\/([^?]+)(?:\?(.*))?$/
  );
  if (!match) {
    return { uri: rawUrl };
  }
  const [, user, password, host, port, database] = match;
  return {
    host,
    port: port ? Number(port) : 3306,
    user: decodeURIComponent(user),
    password,
    database,
  };
}

async function main() {
  await loadEnvLocal();
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not set.");
  }

  const schemaPath = path.resolve(process.cwd(), "../db/schema.sql");
  const schemaSql = await fs.readFile(schemaPath, "utf8");

  const connection = await mysql.createConnection({
    ...parseMysqlUrl(databaseUrl),
    multipleStatements: true,
  });

  try {
    await connection.query(schemaSql);

    const seedEmail = "admin@havenrestaurant.com";
    const seedPassword = process.env.SEED_STAFF_PASSWORD || "qwerty123";
    const passwordHash = await bcrypt.hash(seedPassword, 12);

    await connection.execute(
      `INSERT INTO staff_users (email, password_hash, full_name, role, is_active)
       VALUES (?, ?, ?, 'manager', TRUE)
       ON DUPLICATE KEY UPDATE
         full_name = VALUES(full_name),
         is_active = TRUE`,
      [seedEmail, passwordHash, "admin"]
    );

    console.log("Database schema applied and staff user seeded:", seedEmail);
  } finally {
    await connection.end();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
