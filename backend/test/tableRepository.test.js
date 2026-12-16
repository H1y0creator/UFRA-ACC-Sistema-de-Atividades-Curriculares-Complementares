import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
process.env.ACC_TABLES_DIR = path.resolve(__dirname, "..", "data", "tabelas-horas");
const { consultarTabelaPorAnoIngresso, obterTabelaPorAnoIngresso } = await import("../src/services/tableRepository.js");

test("localiza a tabela pelo ano de ingresso e retorna apenas metadados na consulta", async () => {
  const result = await consultarTabelaPorAnoIngresso("2026");
  assert.equal(result.disponivel, true);
  assert.equal(result.arquivo, "2026.pdf");
  assert.equal(typeof result.tamanho_bytes, "number");
});

test("não reutiliza uma tabela de outro ano quando o arquivo não existe", async () => {
  const result = await consultarTabelaPorAnoIngresso("2099");
  assert.equal(result.ano_ingresso, "2099");
  assert.equal(result.disponivel, false);
});

test("carrega um PDF válido do repositório interno", async () => {
  const file = await obterTabelaPorAnoIngresso("2026");
  assert.equal(file.originalname, "2026.pdf");
  assert.equal(file.mimetype, "application/pdf");
  assert.equal(file.buffer.subarray(0, 5).toString("ascii"), "%PDF-");
  assert.equal(fs.statSync(path.resolve(__dirname, "..", "data", "tabelas-horas", "2026.pdf")).size, file.size);
});

test("rejeita ano de ingresso malformado", async () => {
  await assert.rejects(() => consultarTabelaPorAnoIngresso("../2026"), /Ano de ingresso inválido/);
});
