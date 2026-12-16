import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { construirCatalogoDaTabela } from "../src/services/activityTableService.js";
import { calcularAtividades } from "../src/services/activitiesHoursService.js";
import { extrairTextoPdf } from "../src/services/pdfService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const tablePdf = path.resolve(__dirname, "..", "..", "docs", "Tabela-Atividade-Complementar-UFRA-2026.pdf");

function readExampleTable() {
  assert.ok(fs.existsSync(tablePdf), "O PDF de referência do Quadro 12 da UFRA 2026 precisa estar em docs/.");
  return execFileSync("pdftotext", ["-layout", tablePdf, "-"], { encoding: "utf8" });
}

function activityLookup(catalog) {
  return new Map(catalog.categories.flatMap((category) => category.activities.map((activity) => [activity.id, activity])));
}

test("lê a tabela UFRA 2026 completa, inclusive as linhas com caracteres invisíveis", () => {
  const catalog = construirCatalogoDaTabela(readExampleTable(), "Tabela-Atividade-Complementar-UFRA-2026.pdf");
  const lookup = activityLookup(catalog);

  assert.equal(catalog.selectedFromRepository, true);
  assert.equal(catalog.referenceYear, "2026");
  assert.deepEqual(catalog.categories.map((category) => category.maxTotal), [80, 80, 80, 50]);
  assert.deepEqual(catalog.categories.map((category) => category.activities.length), [16, 16, 7, 5]);
  assert.equal(lookup.size, 44);

  assert.equal(lookup.get("pesq_apresentacao_regional").maxHours, 15);
  assert.equal(lookup.get("pesq_periodico_internacional").maxHours, 70);
  assert.equal(lookup.get("pesq_software_patente").maxHours, 70);
  assert.equal(lookup.get("ext_intercambio").maxHours, 40);
  assert.equal(lookup.get("ext_opensource").maxHours, 30);
  assert.equal(lookup.get("ens_eletiva_excedente").maxHours, 15);
  assert.equal(lookup.get("adm_vice_representante_turma").maxHours, 15);

  const bundled = JSON.parse(fs.readFileSync(path.resolve(__dirname, "..", "src", "data", "activities-catalog.json"), "utf8"));
  const bundledRules = new Map(bundled.categories.flatMap((category) => category.activities.map((activity) => [activity.id, activity.maxHours])));
  const parsedRules = new Map(catalog.categories.flatMap((category) => category.activities.map((activity) => [activity.id, activity.maxHours])));
  assert.deepEqual([...parsedRules.entries()], [...bundledRules.entries()], "Os limites extraídos devem continuar compatíveis com os 44 itens da tabela de referência.");
});

test("extrai o texto do PDF original antes de montar o catálogo", async () => {
  const buffer = fs.readFileSync(tablePdf);
  const text = await extrairTextoPdf({
    buffer,
    size: buffer.length,
    mimetype: "application/pdf",
    originalname: "Tabela-Atividade-Complementar-UFRA-2026.pdf",
  });
  const catalog = construirCatalogoDaTabela(text, "Tabela-Atividade-Complementar-UFRA-2026.pdf");
  assert.equal(catalog.categories.length, 4);
  assert.equal(catalog.categories[1].activities.find((item) => item.id === "ext_intercambio").maxHours, 40);
});

test("recalcula as horas usando o limite da tabela enviada, e não valores antigos", () => {
  const catalog = construirCatalogoDaTabela(readExampleTable(), "Tabela-Atividade-Complementar-UFRA-2026.pdf");
  const result = calcularAtividades([{
    tipo_id: "ext_intercambio",
    nome_atividade: "Programa de intercâmbio interinstitucional",
    periodo_data: "2026.1",
    pagina_comprovante: "1",
  }], catalog);

  assert.equal(result.atividades[0].limite_atividade, 40);
  assert.equal(result.atividades[0].carga_horaria_num, 40);
  assert.equal(result.totais_categoria.extensao, 40);
  assert.equal(result.catalogo.referenceYear, "2026");
});

test("interrompe a geração quando não consegue reconhecer a estrutura da tabela", () => {
  assert.throws(
    () => construirCatalogoDaTabela("Tabela qualquer sem categorias nem limites de horas."),
    /Não foi possível ler o texto|Não consegui identificar/,
  );
});


test("aceita variações de redação e novas linhas da tabela sem exigir IDs fixos", () => {
  const source = readExampleTable()
    .replace("Contribuições em projetos opensource", "Contribuições em projetos open source")
    .replace(/^j\)/m, "z)")
    .replace("II – ATIVIDADES DE EXTENSÃO", "h)     Atividade complementar criada em nova edição do PPC                         12\nII – ATIVIDADES DE EXTENSÃO");
  const catalog = construirCatalogoDaTabela(source, "Tabela-Atividade-Complementar-UFRA-2026.pdf");
  assert.equal(catalog.categories[0].activities.length, 17);
  const newActivity = catalog.categories[0].activities.find((activity) => activity.label.toLowerCase().includes("atividade complementar criada"));
  assert.equal(newActivity.maxHours, 12);
  assert.match(newActivity.id, /^pesquisa_h_/);
  assert.equal(catalog.categories[1].activities.find((activity) => activity.id === "ext_opensource").maxHours, 30);
});
