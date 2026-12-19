// Data layer for the practice/training tool, backed by Supabase (see supabase/schema.sql for the
// tables, policies and seed data). Shaped like the Base44 entities client (list/filter/get/create/
// update/delete/bulkCreate) so the production screens didn't need to change their calling code —
// only the import at the top of each file: `base44.entities.X` → `db.entities.X`.
import { supabase } from "@/lib/supabaseClient";

const TABLES = {
  ProductoMaster: "producto_master",
  LoteInsumo: "lote_insumo",
  OrdenProduccion: "orden_produccion",
  InsumoOrden: "insumo_orden",
};

function parseSort(sort) {
  if (!sort) return null;
  const desc = sort.startsWith("-");
  return { column: desc ? sort.slice(1) : sort, ascending: !desc };
}

function applyFilters(query, filters) {
  if (!filters) return query;
  for (const [key, val] of Object.entries(filters)) {
    if (val && typeof val === "object" && !Array.isArray(val) && "$in" in val) {
      query = query.in(key, val.$in);
    } else {
      query = query.eq(key, val);
    }
  }
  return query;
}

function unwrap({ data, error }) {
  if (error) throw new Error(error.message);
  return data;
}

function createEntity(table) {
  return {
    async list(opts = {}) {
      let q = supabase.from(table).select("*");
      const sort = parseSort(opts.sort);
      if (sort) q = q.order(sort.column, { ascending: sort.ascending });
      if (opts.limit) q = q.limit(opts.limit);
      return unwrap(await q) || [];
    },
    async filter(filters, opts = {}) {
      let q = supabase.from(table).select("*");
      q = applyFilters(q, filters);
      const sort = parseSort(opts.sort);
      if (sort) q = q.order(sort.column, { ascending: sort.ascending });
      if (opts.limit) q = q.limit(opts.limit);
      return unwrap(await q) || [];
    },
    async get(id) {
      return unwrap(await supabase.from(table).select("*").eq("id", id).single());
    },
    async create(data) {
      return unwrap(await supabase.from(table).insert(data).select().single());
    },
    async update(id, data) {
      return unwrap(await supabase.from(table).update(data).eq("id", id).select().single());
    },
    async delete(id) {
      return unwrap(await supabase.from(table).delete().eq("id", id));
    },
    async bulkCreate(rows) {
      return unwrap(await supabase.from(table).insert(rows).select());
    },
  };
}

// Operaciones de supabase/etapas.sql: cada una corre en una sola transacción.
async function rpc(nombre, params) {
  const { data, error } = await supabase.rpc(nombre, params);
  if (error?.code === "PGRST202") {
    throw new Error("Falta actualizar la base de datos: ejecute supabase/etapas.sql en el SQL Editor de Supabase.");
  }
  return unwrap({ data, error });
}

export const db = {
  rpc,
  entities: Object.fromEntries(Object.entries(TABLES).map(([key, table]) => [key, createEntity(table)])),
};
