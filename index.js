import express from "express";

import nodemailer from "nodemailer";
const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/", (await import("./src/controller/index.controller.js")).Mongo);

app.use('/correo', async (req, res) =>{
    const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: 'correo',
        pass:'clave  de aplicaciones externas',
    },
    });

    await transporter.sendMail({
    from: `"Mi App" <caafanadord@ufpso.edu.co>`,
    to: 'crsitanblue@gmail.com',  
    subject:  '/Esto es el asunto',
    html: `
        <h1>Hola 👋</h1>
        <p>Este es un correo con <b>HTML</b></p>
    `,
    });
})

app.listen(3000, () => {
    console.log("Server running on port 3000");
}); 