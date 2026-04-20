import { MongoClient } from "mongodb";
import fs from "fs";
import { EJSON } from "bson";

const uri = "mongodb://admin:adminpassword@localhost:27017/";
const dbName = "test";
const patch = "./database/backup/";

async function backup() {
  const client = new MongoClient(uri);
  await client.connect();

  const db = client.db(dbName);
  const collections = await db.listCollections().toArray();
  const fecha = new Date();
  const fecha_yyyymmdd = fecha.toISOString().slice(0, 10);

  for (const col of collections) {
    const data = await db.collection(col.name).find().toArray();

    const filePath = `${patch}${dbName}_${col.name}_${fecha_yyyymmdd}.json`;

    // 👇 clave: EJSON
    fs.writeFileSync(filePath, EJSON.stringify(data, null, 2));

    console.log(`Backup creado: ${filePath}`);
  }

  await client.close();
}

backup();