// Corre la migración real sobre un Postgres en memoria (PGlite) y prueba
// que la base bloquee superposiciones.
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { beforeAll, describe, expect, it } from "vitest";

let db: PGlite;
let propA: string;
let propB: string;

// Lo mínimo de Supabase que la migración necesita.
const SUPABASE_STUB = `
  create role authenticated;
  create role anon;
  create role service_role;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb);
`;

beforeAll(async () => {
  db = await PGlite.create({ extensions: { btree_gist } });
  await db.exec(SUPABASE_STUB);
  for (const f of ["0001_base.sql", "0002_fix_profile_trigger.sql", "0003_ical_sync.sql", "0004_avisos.sql"]) {
    await db.exec(readFileSync(path.join(__dirname, "../supabase/migrations", f), "utf8"));
  }
  const res = await db.query<{ id: string }>(
    `insert into properties (name) values ('Depto Centro'), ('Casa Playa') returning id`,
  );
  [propA, propB] = res.rows.map((r) => r.id);
});

async function book(property: string, checkIn: string, checkOut: string, status = "confirmada") {
  return db.query(
    `insert into bookings (property_id, check_in, check_out, guest_name, status) values ($1, $2, $3, 'x', $4)`,
    [property, checkIn, checkOut, status],
  );
}

describe("migración", () => {
  it("bloquea reservas superpuestas en la misma propiedad", async () => {
    await book(propA, "2027-01-10", "2027-01-14");
    await expect(book(propA, "2027-01-12", "2027-01-16")).rejects.toMatchObject({ code: "23P01" });
  });

  it("permite entrar el día que sale otro", async () => {
    await expect(book(propA, "2027-01-14", "2027-01-16")).resolves.toBeTruthy();
  });

  it("permite las mismas fechas en otra propiedad", async () => {
    await expect(book(propB, "2027-01-10", "2027-01-14")).resolves.toBeTruthy();
  });

  it("no cuenta canceladas ni conflictos", async () => {
    await expect(book(propA, "2027-01-11", "2027-01-12", "cancelada")).resolves.toBeTruthy();
    await expect(book(propA, "2027-01-11", "2027-01-12", "conflicto")).resolves.toBeTruthy();
  });

  it("rechaza salida antes de llegada", async () => {
    await expect(book(propB, "2027-02-10", "2027-02-10")).rejects.toMatchObject({ code: "23514" });
  });

  it("crea el perfil al crear un usuario", async () => {
    await db.query(`insert into auth.users (email, raw_user_meta_data) values ('a@b.com', '{"full_name":"Ana"}')`);
    const r = await db.query<{ full_name: string }>(`select full_name from profiles where email = 'a@b.com'`);
    expect(r.rows[0].full_name).toBe("Ana");
  });
});

describe("migración repetida", () => {
  it("se puede volver a correr sin error", async () => {
    const sql = readFileSync(path.join(__dirname, "../supabase/migrations/0001_base.sql"), "utf8");
    await expect(db.exec(sql)).resolves.toBeTruthy();
    const r = await db.query<{ n: number }>(`select count(*)::int as n from properties`);
    expect(r.rows[0].n).toBe(2);
  });
});

describe("avisos (0004)", () => {
  it("export_changed_at cambia con las fechas, no con las notas", async () => {
    const r = await db.query<{ id: string; t: string }>(
      `insert into bookings (property_id, check_in, check_out, guest_name) values ($1, '2027-05-01', '2027-05-03', 'y')
       returning id, export_changed_at::text as t`,
      [propB],
    );
    const { id, t } = r.rows[0];
    const at = async () =>
      (await db.query<{ t: string }>(`select export_changed_at::text as t from bookings where id = $1`, [id])).rows[0].t;
    await db.exec(`select pg_sleep(0.01)`);
    await db.query(`update bookings set notes = 'hola' where id = $1`, [id]);
    expect(await at()).toBe(t);
    await db.query(`update bookings set check_out = '2027-05-04' where id = $1`, [id]);
    expect(await at()).not.toBe(t);
  });

  it("guarda la última lectura por propiedad y plataforma", async () => {
    await db.query(`insert into ical_export_fetches (property_id, platform) values ($1, 'airbnb')`, [propA]);
    await expect(
      db.query(`insert into ical_export_fetches (property_id, platform) values ($1, 'airbnb')`, [propA]),
    ).rejects.toBeTruthy();
    await expect(
      db.query(`insert into ical_export_fetches (property_id, platform) values ($1, 'otro')`, [propA]),
    ).rejects.toBeTruthy();
  });

  it("se puede volver a correr", async () => {
    const sql = readFileSync(path.join(__dirname, "../supabase/migrations/0004_avisos.sql"), "utf8");
    await expect(db.exec(sql)).resolves.toBeTruthy();
  });
});
