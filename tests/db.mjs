import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
const run = async (sql) => {
  try {
    return await db.exec(sql);
  } catch (e) {
    throw new Error(
      e.message +
        " " +
        e.where +
        " " +
        sql.slice(Math.max(0, e.position - 50), Number(e.position) + 60),
    );
  }
};
const driver = "00000000-0000-4000-8000-000000000001",
  admin = "00000000-0000-4000-8000-000000000002";
await run(`create role authenticated;create role anon;create schema auth; create schema storage;
create table auth.users(id uuid primary key,raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql as $$ select current_setting('test.uid',true)::uuid $$;
create table storage.objects(name text,bucket_id text);
create table storage.buckets(id text unique,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create function storage.foldername(text) returns text[] language sql as $$ select string_to_array($1,'/') $$;
grant usage on schema auth to authenticated;alter default privileges in schema public grant all on tables to authenticated;`);
for (const file of readdirSync("supabase/migrations").sort())
  await run(
    readFileSync("supabase/migrations/" + file, "utf8").replace(
      "create extension if not exists pgcrypto;",
      "",
    ),
  );
await run(`insert into auth.users(id) values('${driver}'),('${admin}');
insert into user_roles(user_id,role) values('${admin}','admin');
insert into stations(id,name,address,city,lat,lng,is_published) values('${driver}','Site','Road','Town',1,1,true);
insert into evses(id,station_id) values('${driver}','${driver}');
insert into connectors(id,evse_id,connector_type) values('${driver}','${driver}','CCS2');
set role authenticated;set test.uid='${driver}';
insert into host_applications(user_id,property_type,address,city,state,status) values('${driver}','hotel','Road','Town','State','submitted');
insert into enterprise_onboarding_requests(user_id,organization_name,business_type,contact_name,status) values('${driver}','Test','cpo','Driver','submitted');`);
for (const table of ["host_applications", "enterprise_onboarding_requests"])
  await assert.rejects(
    run("update " + table + " set status='approved'"),
    /cannot be changed/,
  );
const reserve = `select reserve('${driver}',now()+interval '1 day',60)`;
await run(reserve);
await assert.rejects(run(reserve), /Slot unavailable/);
await run("select cancel_slot(id) from reservations");
await run(reserve);
await run(
  `set test.uid='${admin}';update host_applications set status='approved';set test.uid='${driver}'`,
);
assert.equal((await db.query("select * from notifications")).rows.length, 1);
await assert.rejects(
  run("update host_applications set status='submitted'"),
  /cannot be changed/,
);
console.log(
  "Migrations, approval guards, notification, conflict and rebooking passed",
);
await run(
  `set test.uid='${admin}';update connectors set status='available',last_status_at=now();reset role;insert into sessions_ev(user_id,connector_id,meter_start,meter_stop,rate,ended) values('${driver}','${driver}',0,1500,2000,now())`,
);
assert.equal(
  (await db.query("select amount from sessions_ev")).rows[0].amount,
  3000,
);
assert.equal(
  (await db.query("select status from connector_status_events")).rows[0].status,
  "available",
);
assert.equal(
  (await db.query("select count(*)::int n from operator_organizations")).rows[0]
    .n,
  1,
);
await run(
  `insert into sessions_ev(user_id,connector_id,started,ended,meter_start,meter_stop,rate) select '${driver}','${driver}',now()-interval '1 day',now()-interval '23 hours',0,100,100 from generate_series(1,5);update connectors set status='charging',last_status_at=now();insert into sessions_ev(user_id,connector_id,started,meter_start,rate) values('${driver}','${driver}',now()-interval '10 minutes',10,100)`,
);
assert.equal(
  (await db.query(`select wait_minutes('${driver}') m`)).rows[0].m,
  50,
);
await db.close();
