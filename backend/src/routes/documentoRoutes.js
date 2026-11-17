import express from "express";
import { gerarDocumento, gerarDocumentoWord } from "../controllers/documentoController.js";
import upload from "../middlewares/upload.js";

const router = express.Router();
router.post("/documento", upload.fields([{ name: "comprovantesPdf", maxCount: 1 }, { name: "tabelaHorasPdf", maxCount: 1 }]), gerarDocumento);
router.post("/documento/gerar", gerarDocumentoWord);
export default router;
