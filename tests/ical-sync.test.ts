// Prueba la función de la base que aplica los eventos iCal (migración 0003 real, en PGlite).
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { beforeEach, describe, expect, it } from "vitest";

let db: PGlite;
let prop: string;
let airbnb: string;
let booking: string;

const TODAY = "2027-01-01";

beforeEach(async () => {
  db = await PGlite.create({ extensions: { btree_gist } });
  await db.exec(`
    create role authenticated; create role anon; create role service_role;
    create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb);
  `);
  for (const f of ["0001_base.sql", "0002_fix_profile_trigger.sql", "0003_ical_sync.sql"]) {
    await db.exec(readFileSync(path.join(__dirname, "../supabase/migrations", f), "utf8"));
  }
  prop = (await db.query<{ id: string }>(`insert into properties (name) values ('Depto') returning id`)).rows[0].id;
  const src = await db.query<{ id: string; platform: string }>(
    `insert into ical_sources (property_id, platform, url) values ($1, 'airbnb', 'https://a'), ($1, 'booking', 'https://b') returning id, platform`,
    [prop],
  );
  airbnb = src.rows.find((r) => r.platform === "airbnb")!.id;
  booking = src.rows.find((r) => r.platform === "booking")!.id;
});

type Ev = { uid: string; check_in: string; check_out: string; name?: string; is_block?: boolean };

async function apply(source: string, events: Ev[], today = TODAY) {
  const r = await db.query<{ r: Record<string, number> }>(`select apply_ical_events($1, $2::jsonb, $3) as r`, [
    source,
    JSON.stringify(events),
    today,
  ]);
  return r.rows[0].r;
}

async function rows() {
  const r = await db.query<{ source: string; external_uid: string | null; status: string; guest_name: string; check_in: string }>(
    `select source, external_uid, status, guest_name, check_in::text from bookings order by check_in, source`,
  );
  return r.rows;
}

async function manual(checkIn: string, checkOut: string) {
  await db.query(`insert into bookings (property_id, check_in, check_out, guest_name) values ($1, $2, $3, 'María')`, [
    prop,
    checkIn,
    checkOut,
  ]);
}

describe("apply_ical_events", () => {
  it("importa reservas nuevas y no las duplica", async () => {
    const ev = [{ uid: "a1", check_in: "2027-01-10", check_out: "2027-01-14", name: "Airbnb HM1" }];
    expect(await apply(airbnb, ev)).toMatchObject({ new: 1 });
    expect(await apply(airbnb, ev)).toMatchObject({ new: 0, changed: 0 });
    expect(await rows()).toEqual([
      { source: "airbnb", external_uid: "a1", status: "confirmada", guest_name: "Airbnb HM1", check_in: "2027-01-10" },
    ]);
    const s = await db.query<{ last_synced_at: string | null; n: number }>(
      `select last_synced_at, (select count(*)::int from sync_runs) as n from ical_sources where id = $1`,
      [airbnb],
    );
    expect(s.rows[0].last_synced_at).not.toBeNull();
    expect(s.rows[0].n).toBe(2);
  });

  it("actualiza fechas pero no pisa el nombre editado a mano", async () => {
    await apply(airbnb, [{ uid: "a1", check_in: "2027-01-10", check_out: "2027-01-14", name: "Airbnb" }]);
    await db.query(`update bookings set guest_name = 'Juan Pérez'`);
    await apply(airbnb, [{ uid: "a1", check_in: "2027-01-11", check_out: "2027-01-15", name: "Airbnb" }]);
    expect(await rows()).toMatchObject([{ guest_name: "Juan Pérez", check_in: "2027-01-11" }]);
  });

  it("cancela las futuras que desaparecen, pero no las que ya pasaron", async () => {
    await apply(airbnb, [
      { uid: "old", check_in: "2026-12-01", check_out: "2026-12-05" },
      { uid: "fut", check_in: "2027-02-01", check_out: "2027-02-05" },
    ]);
    expect(await apply(airbnb, [])).toMatchObject({ removed: 1 });
    expect((await rows()).map((r) => [r.external_uid, r.status])).toEqual([
      ["old", "confirmada"],
      ["fut", "cancelada"],
    ]);
  });

  it("reactiva una cancelada si vuelve a aparecer", async () => {
    const ev = [{ uid: "a1", check_in: "2027-01-10", check_out: "2027-01-14" }];
    await apply(airbnb, ev);
    await apply(airbnb, []);
    await apply(airbnb, ev);
    expect((await rows())[0].status).toBe("confirmada");
  });

  it("marca como conflicto si se pisa con una manual, sin fallar", async () => {
    await manual("2027-01-10", "2027-01-14");
    await apply(booking, [{ uid: "b1", check_in: "2027-01-12", check_out: "2027-01-16" }]);
    expect((await rows()).map((r) => [r.source, r.status])).toEqual([
      ["manual", "confirmada"],
      ["booking", "conflicto"],
    ]);
  });

  it("marca conflicto entre plataformas y lo levanta cuando se resuelve", async () => {
    await apply(airbnb, [{ uid: "a1", check_in: "2027-01-10", check_out: "2027-01-14" }]);
    await apply(booking, [{ uid: "b1", check_in: "2027-01-13", check_out: "2027-01-15" }]);
    expect((await rows()).find((r) => r.source === "booking")!.status).toBe("conflicto");
    await apply(airbnb, []); // se canceló en Airbnb
    await apply(booking, [{ uid: "b1", check_in: "2027-01-13", check_out: "2027-01-15" }]);
    expect((await rows()).find((r) => r.source === "booking")!.status).toBe("confirmada");
  });

  it("ignora el eco: mismas fechas que una reserva nuestra", async () => {
    await manual("2027-01-10", "2027-01-14");
    expect(await apply(booking, [{ uid: "b1", check_in: "2027-01-10", check_out: "2027-01-14" }])).toMatchObject({
      new: 0,
      skipped: 1,
    });
    expect(await rows()).toHaveLength(1);
  });

  it("ignora bloqueos de Airbnb que se pisan con otra reserva, pero muestra los sueltos", async () => {
    await manual("2027-01-10", "2027-01-14");
    await apply(airbnb, [
      { uid: "blk1", check_in: "2027-01-09", check_out: "2027-01-15", is_block: true },
      { uid: "blk2", check_in: "2027-03-01", check_out: "2027-03-03", is_block: true, name: "Airbnb (bloqueado)" },
    ]);
    expect((await rows()).map((r) => r.external_uid)).toEqual([null, "blk2"]);
  });

  it("dos eventos superpuestos en el mismo archivo: el segundo queda en conflicto", async () => {
    await apply(booking, [
      { uid: "b1", check_in: "2027-01-10", check_out: "2027-01-14" },
      { uid: "b2", check_in: "2027-01-12", check_out: "2027-01-16" },
    ]);
    expect((await rows()).map((r) => r.status)).toEqual(["confirmada", "conflicto"]);
  });

  it("se puede volver a correr la migración", async () => {
    const sql = readFileSync(path.join(__dirname, "../supabase/migrations/0003_ical_sync.sql"), "utf8");
    await expect(db.exec(sql)).resolves.toBeTruthy();
  });
});
