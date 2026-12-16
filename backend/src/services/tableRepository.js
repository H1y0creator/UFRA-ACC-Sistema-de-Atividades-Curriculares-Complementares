import fs from "node:fs/promises";
import path from "node:path";

const TABLES_DIRECTORY = path.resolve(
  process.env.ACC_TABLES_DIR || path.join(process.cwd(), "data", "tabelas-horas"),
);

function validateAdmissionYear(value) {
  const year = String(value ?? "").trim();
  if (!/^\d{4}$/.test(year)) {
    throw new Error("Ano de ingresso inválido. Ele deve conter os quatro primeiros dígitos da matrícula.");
  }
  return year;
}

export async function consultarTabelaPorAnoIngresso(value) {
  const year = validateAdmissionYear(value);
  const fileName = `${year}.pdf`;
  const fullPath = path.join(TABLES_DIRECTORY, fileName);

  try {
    const stats = await fs.stat(fullPath);
    if (!stats.isFile()) return { ano_ingresso: year, disponivel: false };
    if (stats.size > 15 * 1024 * 1024) {
      return {
        ano_ingresso: year,
        disponivel: false,
        mensagem: `A tabela cadastrada para ${year} ultrapassa 15 MB.`,
      };
    }
    return {
      ano_ingresso: year,
      disponivel: true,
      arquivo: fileName,
      tamanho_bytes: stats.size,
    };
  } catch (error) {
    if (error.code === "ENOENT") return { ano_ingresso: year, disponivel: false };
    throw error;
  }
}

export async function obterTabelaPorAnoIngresso(value) {
  const availability = await consultarTabelaPorAnoIngresso(value);
  if (!availability.disponivel) {
    throw new Error(
      availability.mensagem ||
      `Não há uma tabela de atividades complementares cadastrada para os alunos que ingressaram em ${availability.ano_ingresso}. Solicite ao responsável pela aplicação que coloque o PDF ${availability.ano_ingresso}.pdf na pasta backend/data/tabelas-horas.`,
    );
  }

  const fullPath = path.join(TABLES_DIRECTORY, availability.arquivo);
  const buffer = await fs.readFile(fullPath);
  if (buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
    throw new Error(`O arquivo ${availability.arquivo} não é um PDF válido. Substitua a tabela cadastrada.`);
  }

  return {
    buffer,
    size: buffer.length,
    mimetype: "application/pdf",
    originalname: availability.arquivo,
  };
}

export { TABLES_DIRECTORY };
