import express from "express";
import cors from "cors";
import documentoRoutes from "./routes/documentoRoutes.js";

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "64mb" }));
app.use(express.urlencoded({ extended: true, limit: "64mb" }));
app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "ufra-acc-backend" }));
app.use("/api", documentoRoutes);
app.use((error, _req, res, _next) => {
  if (error?.code === "LIMIT_FILE_SIZE") return res.status(413).json({ message: "O PDF de comprovantes ultrapassa o limite de tamanho permitido (50 MB)." });
  if (error?.code === "LIMIT_FILE_COUNT") return res.status(400).json({ message: "Envie somente um PDF consolidado dos comprovantes." });
  if (error instanceof SyntaxError) return res.status(400).json({ message: "Requisição inválida." });
  return res.status(400).json({ message: error?.message || "Erro ao processar a requisição." });
});
export default app;
