import multer from "multer";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const isPdf = file.mimetype === "application/pdf" || String(file.originalname || "").toLowerCase().endsWith(".pdf");
    if (!isPdf) return callback(new Error("Envie o PDF consolidado dos comprovantes."));
    callback(null, true);
  },
});
export default upload;
