import express from "express";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/", (await import("./src/controller/index.controller.js")).Mongo);

app.listen(3000, () => {
    console.log("Server running on port 3000");
}); 