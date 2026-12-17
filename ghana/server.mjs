import express from "express";
import pg from "pg";
import { PGlite } from "@electric-sql/pglite";
const app = express(),
  db = process.env.DATABASE_URL
    ? new pg.Pool({ connectionString: process.env.DATABASE_URL })
    : new PGlite("./.data");
const query = async (sql, args = []) => (await db.query(sql, args)).rows;
await db.exec(`CREATE TABLE IF NOT EXISTS nest(id serial primary key,area text unique,city text,kind text,price int,beds int,pic text,active boolean default true);
CREATE TABLE IF NOT EXISTS tours(id serial primary key,home int references nest,day text,status text default 'Pending');
INSERT INTO nest(area,city,kind,price,beds,pic) VALUES
('East Legon','Accra','Rent',6500,3,'01'),('Nhyiaeso','Kumasi','Buy',1450000,4,'10'),('Community 25','Tema','Rent',3200,2,'07'),('Beach Road','Takoradi','Buy',980000,3,'04'),('Cantonments','Accra','Buy',2900000,4,'05'),('Ahodwo','Kumasi','Rent',2800,2,'12') ON CONFLICT(area) DO NOTHING;`);
app.use(express.json({ limit: "2kb" }), express.static("public"));
app.get("/photo/:id", (req, res) =>
  /^[0-9]{2}$/.test(req.params.id)
    ? res.sendFile("img_" + req.params.id + ".jpg", {
        root: "../public/assets/images/listing",
      })
    : res.sendStatus(404),
);
app.get("/homes", async (req, res) =>
  res.json(await query("select * from nest where active order by id")),
);
app.post("/tour", async (req, res) => {
  const { id, day } = req.body || {};
  if (
    !Number.isSafeInteger(id) ||
    typeof day != "string" ||
    !/^\d{4}-\d\d-\d\d$/.test(day) ||
    !(Date.parse(day) > Date.now()) ||
    new Date(day).toISOString().slice(0, 10) != day
  )
    return res.sendStatus(400);
  const rows = await query(
    "insert into tours(home,day) select id,$1 from nest where active and id=$2 returning id",
    [day, id],
  );
  res.status(rows.length ? 201 : 404).json(rows);
});
app.use("/agent", (req, res, next) =>
  process.env.AGENT_KEY &&
  req.headers.authorization === "Bearer " + process.env.AGENT_KEY
    ? next()
    : res.sendStatus(403),
);
app.get("/agent", async (req, res) =>
  res.json({
    homes: await query("select * from nest order by id"),
    tours: await query(
      "select tours.*,area from tours join nest on home=nest.id order by tours.id desc",
    ),
  }),
);
app.post("/agent", async (req, res) => {
  const { id, price, active, status } = req.body || {};
  if (!Number.isInteger(id)) return res.sendStatus(400);
  if (["Approved", "Declined"].includes(status))
    await query("update tours set status=$1 where id=$2", [status, id]);
  else if (
    Number.isInteger(price) &&
    price > 0 &&
    price < 1e9 &&
    typeof active == "boolean"
  )
    await query("update nest set price=$1,active=$2 where id=$3", [
      price,
      active,
      id,
    ]);
  else return res.sendStatus(400);
  res.json(true);
});
app.listen(process.env.PORT || 3100, "127.0.0.1", () => console.log("Ready"));
