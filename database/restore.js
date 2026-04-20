import { MongoClient } from "mongodb";
import fs from "fs";
import { EJSON } from "bson";

const uri = "mongodb://admin:adminpassword@localhost:27017/";
const dbName = "test";
const path = "./database/backup";

// ⚠️ opcional: limpiar colecciones antes de insertar
const DROP_COLLECTION = true;

async function restore() {
  const client = new MongoClient(uri);

  try {
    await client.connect();
    console.log("✅ Conectado a MongoDB");

    const db = client.db(dbName);

    const files = fs.readdirSync(path).filter(f => f.endsWith(".json"));

    for (const file of files) {
      console.log(`\n📂 Procesando archivo: ${file}`);

      // 🔥 CORRECCIÓN AQUÍ
      const collectionName = file
        .replace(/^temporal_/, "")
        .replace(/_\d{4}-\d{2}-\d{2}\.json$/, "");

      console.log(`➡️ Colección detectada: ${collectionName}`);

      const raw = fs.readFileSync(`${path}/${file}`);

      // 👇 clave: mantener ObjectId
      const data = EJSON.parse(raw);

      if (!Array.isArray(data) || data.length === 0) {
        console.log(`⚠️ Colección vacía: ${collectionName}`);
        continue;
      }

      const collection = db.collection(collectionName);

      // 🧹 limpiar colección si está activa la opción
      if (DROP_COLLECTION) {
        await collection.deleteMany({});
        console.log(`🗑️ Colección limpiada: ${collectionName}`);
      }

      await collection.insertMany(data);

      console.log(`✅ Restaurada: ${collectionName} (${data.length} documentos)`);
    }

    console.log("\n🚀 Restauración completa");
  } catch (error) {
    console.error("❌ Error durante la restauración:", error);
  } finally {
    await client.close();
    console.log("🔌 Conexión cerrada");
  }
}

restore();