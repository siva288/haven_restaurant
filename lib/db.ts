import mysql from "mysql2/promise";

declare global {
  var mysqlPool: mysql.Pool | undefined;
}

export function parseMysqlConnectionConfig(rawUrl: string): mysql.PoolOptions {
  // Handle passwords containing unescaped '@' or '#' by splitting on the last '@'
  const match = rawUrl.match(/^mysql:\/\/([^:]+):(.+)@([^@/:]+)(?::(\d+))?\/([^?]+)(?:\?(.*))?$/);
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

export function getPool(): mysql.Pool {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL environment variable is not set.");
  }

  if (!globalThis.mysqlPool) {
    globalThis.mysqlPool = mysql.createPool({
      ...parseMysqlConnectionConfig(url),
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });
  }
  return globalThis.mysqlPool;
}
