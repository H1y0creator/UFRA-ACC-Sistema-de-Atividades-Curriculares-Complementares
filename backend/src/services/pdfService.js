import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { execFile } from "node:child_process";

const execFileAsync = promisify(execFile);
const MAX_PDF_PAGES = 30;

export async function converterPdfParaImagens(file) {
  if (!file?.buffer?.length) throw new Error("Envie um PDF consolidado com os comprovantes.");
  if (file.mimetype !== "application/pdf" && !String(file.originalname || "").toLowerCase().endsWith(".pdf")) {
    throw new Error("O arquivo enviado precisa estar no formato PDF.");
  }
  if (file.buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
    throw new Error("O arquivo enviado não parece ser um PDF válido.");
  }

  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "ufra-acc-pdf-"));
  const inputPath = path.join(dir, "comprovantes.pdf");
  const prefix = path.join(dir, "pagina");
  try {
    await fs.writeFile(inputPath, file.buffer);
    const { stdout: info } = await execFileAsync("pdfinfo", [inputPath], { timeout: 30000, maxBuffer: 1024 * 1024 });
    const pageMatch = info.match(/^Pages:\s+(\d+)/m);
    const pageCount = pageMatch ? Number(pageMatch[1]) : 0;
    if (!pageCount) throw new Error("Não foi possível identificar as páginas do PDF.");
    if (pageCount > MAX_PDF_PAGES) {
      throw new Error(`O PDF contém ${pageCount} páginas. Nesta versão, o limite de processamento é ${MAX_PDF_PAGES} páginas por formulário.`);
    }

    await execFileAsync("pdftoppm", ["-jpeg", "-jpegopt", "quality=78,optimize=y", "-r", "100", inputPath, prefix], {
      timeout: 120000,
      maxBuffer: 4 * 1024 * 1024,
    });

    const files = (await fs.readdir(dir))
      .filter((name) => /^pagina-\d+\.jpg$/i.test(name))
      .sort((a, b) => Number(a.match(/-(\d+)\.jpg/i)[1]) - Number(b.match(/-(\d+)\.jpg/i)[1]));

    if (files.length !== pageCount) {
      throw new Error(`A conversão do PDF produziu ${files.length} de ${pageCount} páginas. Verifique se o arquivo não está corrompido.`);
    }

    return await Promise.all(files.map(async (name, index) => ({
      buffer: await fs.readFile(path.join(dir, name)),
      filename: `comprovante-pagina-${index + 1}.jpg`,
      mimetype: "image/jpeg",
      indice: index + 1,
    })));
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new Error("O conversor de PDF não está instalado. Reconstrua os contêineres com docker compose up --build.");
    }
    throw error;
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

/** Extracts selectable text from the user-supplied activity-hours table PDF. */
export async function extrairTextoPdf(file) {
  if (!file?.buffer?.length) throw new Error("Envie a tabela de carga horária correspondente ao PPC/ano do discente.");
  if (file.size > 15 * 1024 * 1024) throw new Error("A tabela de carga horária ultrapassa o limite de 15 MB.");
  if (file.mimetype !== "application/pdf" && !String(file.originalname || "").toLowerCase().endsWith(".pdf")) {
    throw new Error("A tabela de carga horária deve ser enviada em PDF.");
  }
  if (file.buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
    throw new Error("O arquivo da tabela de carga horária não parece ser um PDF válido.");
  }

  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "ufra-acc-tabela-"));
  const inputPath = path.join(dir, "tabela-carga-horaria.pdf");
  try {
    await fs.writeFile(inputPath, file.buffer);
    const { stdout: info } = await execFileAsync("pdfinfo", [inputPath], { timeout: 30000, maxBuffer: 1024 * 1024 });
    const pageMatch = info.match(/^Pages:\s+(\d+)/m);
    const pageCount = pageMatch ? Number(pageMatch[1]) : 0;
    if (!pageCount) throw new Error("Não foi possível identificar as páginas da tabela de carga horária.");
    if (pageCount > 10) throw new Error("A tabela de carga horária deve ter até 10 páginas.");

    const { stdout } = await execFileAsync("pdftotext", ["-layout", inputPath, "-"], {
      timeout: 30000,
      maxBuffer: 5 * 1024 * 1024,
    });
    const text = String(stdout || "").trim();
    if (text.replace(/\s/g, "").length < 80) {
      throw new Error("Não consegui extrair texto da tabela enviada. Exporte a tabela para PDF com texto selecionável ou aplique OCR antes de enviar.");
    }
    return text;
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new Error("As ferramentas PDF não estão instaladas no backend. Reconstrua o contêiner com docker compose up --build.");
    }
    throw error;
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}
