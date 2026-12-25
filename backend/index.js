
import "dotenv/config";
import express from "express";
import db from "./db/db.config.js";
import mainRouter from "./src/api/main.routes.js";
import { errorHandler } from "./src/api/middleware/error-handler.js";
import cors from "cors";

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api", mainRouter);

app.use(errorHandler);

async function startServer() {
  try {
    const connection = await db.getConnection();
    connection.release();

    console.log("Connected to Database");

    const PORT = process.env.PORT || 3777;

    app.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}/`);
    });
  } catch (error) {
    console.error("Error Starting Server:", error.message);
  }
}

startServer();
