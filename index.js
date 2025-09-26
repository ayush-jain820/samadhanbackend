import express, { json } from "express";
import { connect } from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
dotenv.config();


import otpRoutes from "./routes/otproutes.js";
import reportrouter from "./routes/report_routes.js";
import updaterouter from "./routes/updatedroutes.js";

const app = express();

app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type"],
}));

app.use(json({ limit: "10mb" }));

app.use("/api/auth", otpRoutes);
app.use("/api/profile", updaterouter);
app.use("/api/reports", reportrouter);

const db = process.env.MONGO_URI;

connect(db)
  .then(() => {
    console.log("MongoDB connected");
    const PORT = process.env.PORT || 3000;
    app.listen(PORT,"0.0.0.0", () => {
      console.log(`Server is running on port http://localhost:3000`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err);
  });
