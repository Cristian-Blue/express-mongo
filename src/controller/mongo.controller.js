import { Router } from "express";
import { MongoClient, ObjectId } from "mongodb";

const app = Router();

const client = new MongoClient("mongodb://admin:adminpassword@localhost:27017");


/**
 
Operadores comunes de filtros

$eq: igual (implícito si usas { campo: valor })

$ne: diferente

$gt: mayor que

$gte: mayor o igual que

$lt: menor que

$lte: menor o igual que

$in: está en un array de valores

$nin: no está en un array

$regex: filtro con expresión regular (para texto)
 */
const connection = async () => {
  try{
    await client.connect();
    return client.db("test");
  }catch(err){
    console.log(err);
  }
}

app.get("/insertOne", async (req, res) => {
  console.log('holaaa')
  const db = await connection();
  const tournaments = db.collection("tournaments");
  console.log(req.body);
  const result = await tournaments.insertOne({
    name: "Valorant Clash Madrid",
    year: 2026,
    date_init: "10/03/2026",
    date_end: "25/06/2026",
    location: "Madrid, España",
    status: "scheduled",
    game: "Valorant",
  });
  res.json(result);
});

app.post("/tournament", async (req, res) => {
  const db = await connection();
  const tournaments = db.collection("tournaments");
  console.log(req.body);
  const result = await tournaments.insertOne(req.body);
  res.json(result);
});

app.post("/tournamentMany", async (req, res) => {
  const db = await connection();
  const tournaments = db.collection("tournaments");
  console.log(req.body);
  const result = await tournaments.insertMany(req.body);
  res.json(result);
});

app.get("/tournament/:id", async (req, res) => {
  const { id } = req.params;
  const db = await connection();
  console.log(id);
  const objectId = new ObjectId(id);
  const tournament = await db.collection("tournaments").findOne({ _id: objectId });
  res.json(tournament);
});

app.get("/filter", async (req, res) => {
  const filtros = {
   // year: 2026,
    //status: "active",
    "awards.first": { $gte: 10000 },  // premio primero mayor o igual a 10,000
    // location: { $in: ["Madrid", "Barcelona"] } // ubicación sea Madrid o Barcelona
  };

  const db = await connection();
  const resultados = await db.collection('tournaments').find(filtros).toArray(); 
  res.json(resultados);
});

app.get("/tournament", async (req, res) => {
  const db = await connection();
  const tournaments = await db.collection("tournaments").find({}).toArray();
  res.json(tournaments);
});
app.get('/aggregate', async () => {
  const db = await connection();
  const tournaments = await db.collection('tournaments').aggregate().toArray();
  res.json(tournaments);
});
app.get('/apuestas/curso', async (req, res) => {
  const db = await connection();

    const data = await db.collection("tournaments")
        .find({}, { projection: { name: 1, year: 1, _id : 0 } })
        .toArray();
    res.json(data);
});

// apuestas en curso
app.get('/apuestas/curso', async (req, res) => {
    const data = await db.collection("apuestas")
        .find({ estado: "en curso" }, { projection: { monto: 1, posible_ganancia: 1 } })
        .toArray();
    res.json(data);
});

// cuota_local > 2
app.get('/eventos/cuota', async (req, res) => {
    const data = await db.collection("eventos")
        .find({ cuota_local: { $gt: 2 } })
        .toArray();
    res.json(data);
});

// usuarios que apostaron en baloncesto (con aggregate)
app.get('/usuarios/baloncesto', async (req, res) => {
    const data = await db.collection("apuestas").aggregate([
        {
            $lookup: {
                from: "eventos",
                localField: "evento",
                foreignField: "_id",
                as: "evento"
            }
        },
        { $unwind: "$evento" },
        { $match: { "evento.deporte": "baloncesto" } },
        {
            $lookup: {
                from: "usuarios",
                localField: "usuario",
                foreignField: "_id",
                as: "usuario"
            }
        },
        { $unwind: "$usuario" },
        {
            $project: {
                correo: "$usuario.correo",
                pais: "$usuario.pais"
            }
        }
    ]).toArray();

    res.json(data);
});

// sumar saldo
app.put('/usuario/:id', async (req, res) => {
    await db.collection("usuarios").updateOne(
        { _id: new ObjectId(req.params.id) },
        { $inc: { saldo: req.body.ganancia } }
    );
    res.send("Saldo actualizado");
});

// cambiar estado
app.put('/apuesta/:id', async (req, res) => {
    await db.collection("apuestas").updateOne(
        { _id: new ObjectId(req.params.id) },
        { $set: { estado: req.body.estado } }
    );
    res.send("Estado actualizado");
});

// modificar cuota
app.put('/evento/:id', async (req, res) => {
    await db.collection("eventos").updateOne(
        { _id: new ObjectId(req.params.id) },
        { $set: { cuota_visitante: req.body.cuota } }
    );
    res.send("Evento actualizado");
});

// eliminar evento
app.delete('/evento/:id', async (req, res) => {
    await db.collection("eventos").deleteOne({
        _id: new ObjectId(req.params.id)
    });
    res.send("Evento eliminado");
});

// eliminar usuario y apuestas
app.delete('/usuario/:id', async (req, res) => {
    const id = new ObjectId(req.params.id);

    await db.collection("apuestas").deleteMany({ usuario: id });
    await db.collection("usuarios").deleteOne({ _id: id });

    res.send("Usuario eliminado");
});

// total apostado por usuario
app.get('/total-apostado', async (req, res) => {
    const data = await db.collection("apuestas").aggregate([
        { $group: { _id: "$usuario", total: { $sum: "$monto" } } }
    ]).toArray();

    res.json(data);
});

// promedio cuotas por deporte
app.get('/promedio-cuotas', async (req, res) => {
    const data = await db.collection("eventos").aggregate([
        { $group: { _id: "$deporte", promedio: { $avg: "$cuota_local" } } }
    ]).toArray();

    res.json(data);
});

// mayor ganancia
app.get('/mayor-ganancia', async (req, res) => {
    const data = await db.collection("apuestas").aggregate([
        { $match: { estado: "ganada" } },
        { $group: { _id: "$usuario", total: { $sum: "$posible_ganancia" } } },
        { $sort: { total: -1 } }
    ]).toArray();

    res.json(data);
});

app.get('/reporte', async (req, res) => {
    const data = await db.collection("apuestas").aggregate([
        {
            $lookup: {
                from: "usuarios",
                localField: "usuario",
                foreignField: "_id",
                as: "usuario"
            }
        },
        { $unwind: "$usuario" },
        {
            $lookup: {
                from: "eventos",
                localField: "evento",
                foreignField: "_id",
                as: "evento"
            }
        },
        { $unwind: "$evento" },
        {
            $project: {
                nombre: "$usuario.nombre",
                deporte: "$evento.deporte",
                monto: 1,
                posible_ganancia: 1,
                estado: 1
            }
        }
    ]).toArray();

    res.json(data);
});
export default app;