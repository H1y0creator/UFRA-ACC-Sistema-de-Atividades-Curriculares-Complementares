import multer from "multer";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024, files: 2 },
  fileFilter: (_req, file, callback) => {
    const isPdf = file.mimetype === "application/pdf" || String(file.originalname || "").toLowerCase().endsWith(".pdf");
    if (!isPdf) return callback(new Error("Envie a tabela de carga horária e os comprovantes em arquivos PDF."));
    callback(null, true);
  },
});
export default upload;
