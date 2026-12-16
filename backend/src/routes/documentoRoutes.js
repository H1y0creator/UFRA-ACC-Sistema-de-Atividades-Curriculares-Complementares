import express from "express";
import { analisarDocumento, gerarDocumentoRevisado, gerarDocumentoWord, consultarTabelaHoras } from "../controllers/documentoController.js";
import upload from "../middlewares/upload.js";

const router = express.Router();
const comprovanteUpload = upload.fields([{ name: "comprovantesPdf", maxCount: 1 }]);

router.get("/tabelas-horas/:ano", consultarTabelaHoras);
router.post("/documento/analisar", comprovanteUpload, analisarDocumento);
router.post("/documento/gerar-revisado", comprovanteUpload, gerarDocumentoRevisado);
router.post("/documento/gerar", gerarDocumentoWord);

// Compatibilidade temporária com a rota antiga
router.post("/documento", comprovanteUpload, analisarDocumento);

export default router;
