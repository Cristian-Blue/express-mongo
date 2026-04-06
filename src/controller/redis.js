
import { Router } from "express";

const app = Router();
const redis= createClient({url: "redis://localhost:6380"});
await redis.connect();
app.get("/", async (req , res)=> {

    await redis.set("session:user", JSON.stringify( {
        name: "Cristian",
        apellido: "Rojas",
        edad: 50
    }), {EX : 60})
    res.send("Hello World");
})

app.get("/get", async (req , res)=> {

    const data = await redis.get("session:user");
    console.log(typeof data); 
    res.send(data);
})

app.get("/hset", async (req , res)=> {

    redis.hSet("user:100", {
        name: "Cristian",
        apellido: "Rojas",
        edad: "50"
    });
    res.send("guardado");
})

app.get("/udapteH", async (req , res)=> {

    // Actualizar solo el campo "name"
    await redis.hSet("user:100", "name", "Carlos");

    // Leer todos los campos
    const user = await redis.hGetAll("user:100");
    res.send(user);
})


export default app;