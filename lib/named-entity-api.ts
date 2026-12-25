import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, validateStoredSession } from "@/lib/auth";
import { getPool } from "@/lib/db";

type AllowedTable = "restaurant_tables" | "restaurant_attenders";

interface EntityRow extends RowDataPacket {
  id: number;
  name: string;
  created_at: Date | string;
}

interface EntityConfig {
  table: AllowedTable;
  label: string;
  pluralKey: "tables" | "attenders";
  singularKey: "table" | "attender";
}

function serializeEntity(row: EntityRow) {
  return {
    id: Number(row.id),
    name: row.name,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

function isDuplicateError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "ER_DUP_ENTRY"
  );
}

export async function handleListEntities(
  request: NextRequest,
  config: EntityConfig
) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  try {
    const user = token ? await validateStoredSession(token) : null;
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const pool = getPool();
    const [rows] = await pool.execute<EntityRow[]>(
      `SELECT id, name, created_at FROM ${config.table} ORDER BY id DESC`
    );

    return NextResponse.json({
      [config.pluralKey]: rows.map(serializeEntity),
    });
  } catch (error) {
    console.error(`Fetch ${config.pluralKey} error:`, error);
    return NextResponse.json(
      { error: `Unable to load ${config.pluralKey}.` },
      { status: 500 }
    );
  }
}

export async function handleCreateEntity(
  request: NextRequest,
  config: EntityConfig
) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  try {
    const user = token ? await validateStoredSession(token) : null;
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";

    if (!name || name.length > 100) {
      return NextResponse.json(
        {
          error: `${config.label} name is required (max 100 characters).`,
        },
        { status: 400 }
      );
    }

    const pool = getPool();
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO ${config.table} (name, created_by) VALUES (?, ?)`,
      [name, user.id]
    );

    const [rows] = await pool.execute<EntityRow[]>(
      `SELECT id, name, created_at FROM ${config.table} WHERE id = ? LIMIT 1`,
      [result.insertId]
    );

    return NextResponse.json(
      { [config.singularKey]: serializeEntity(rows[0]) },
      { status: 201 }
    );
  } catch (error) {
    if (isDuplicateError(error)) {
      return NextResponse.json(
        { error: `This ${config.label.toLowerCase()} already exists.` },
        { status: 409 }
      );
    }
    console.error(`Create ${config.singularKey} error:`, error);
    return NextResponse.json(
      { error: `Unable to create ${config.label.toLowerCase()}.` },
      { status: 500 }
    );
  }
}

export async function handleUpdateEntity(
  request: NextRequest,
  rawId: string,
  config: EntityConfig
) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  try {
    const user = token ? await validateStoredSession(token) : null;
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: `Invalid ${config.label.toLowerCase()} ID.` },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";

    if (!name || name.length > 100) {
      return NextResponse.json(
        {
          error: `${config.label} name is required (max 100 characters).`,
        },
        { status: 400 }
      );
    }

    const pool = getPool();
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [result] = await connection.execute<ResultSetHeader>(
        `UPDATE ${config.table} SET name = ? WHERE id = ?`,
        [name, id]
      );

      if (result.affectedRows === 0) {
        await connection.rollback();
        return NextResponse.json(
          { error: `${config.label} not found.` },
          { status: 404 }
        );
      }

      if (config.table === "restaurant_tables") {
        await connection.execute(
          `UPDATE bills SET table_name = ? WHERE table_id = ?`,
          [name, id]
        );
      } else {
        await connection.execute(
          `UPDATE bills SET attender_name = ? WHERE attender_id = ?`,
          [name, id]
        );
      }

      await connection.commit();

      const [rows] = await connection.execute<EntityRow[]>(
        `SELECT id, name, created_at FROM ${config.table} WHERE id = ? LIMIT 1`,
        [id]
      );

      return NextResponse.json({
        [config.singularKey]: serializeEntity(rows[0]),
      });
    } catch (txError) {
      await connection.rollback();
      throw txError;
    } finally {
      connection.release();
    }
  } catch (error) {
    if (isDuplicateError(error)) {
      return NextResponse.json(
        { error: `This ${config.label.toLowerCase()} already exists.` },
        { status: 409 }
      );
    }
    console.error(`Update ${config.singularKey} error:`, error);
    return NextResponse.json(
      { error: `Unable to update ${config.label.toLowerCase()}.` },
      { status: 500 }
    );
  }
}

export async function handleDeleteEntity(
  request: NextRequest,
  rawId: string,
  config: EntityConfig
) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  try {
    const user = token ? await validateStoredSession(token) : null;
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: `Invalid ${config.label.toLowerCase()} ID.` },
        { status: 400 }
      );
    }

    const pool = getPool();
    const [result] = await pool.execute<ResultSetHeader>(
      `DELETE FROM ${config.table} WHERE id = ?`,
      [id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: `${config.label} not found.` },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(`Delete ${config.singularKey} error:`, error);
    return NextResponse.json(
      { error: `Unable to delete ${config.label.toLowerCase()}.` },
      { status: 500 }
    );
  }
}
