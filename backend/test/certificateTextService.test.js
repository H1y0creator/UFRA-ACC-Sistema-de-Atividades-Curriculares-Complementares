import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { analisarCertificadoPorTexto, mesclarAnaliseComTexto } from "../src/services/certificateTextService.js";
import { construirCatalogoDaTabela } from "../src/services/activityTableService.js";

const tablePath = fileURLToPath(new URL("../data/tabelas-horas/2026.pdf", import.meta.url));
const tableText = execFileSync("pdftotext", ["-layout", tablePath, "-"], { encoding: "utf8" });
const catalog2026 = construirCatalogoDaTabela(tableText, "2026.pdf");

const certificate100 = `
CERTIFICADO DE RECONHECIMENTO E PARTICIPAÇÃO
A Secretaria Municipal de Educação de Paragominas certifica que
NOME DO DISCENTE
participou do desenvolvimento e implementação do projeto “Agente de Inteligência Artificial para Atendimento aos Alunos via WhatsApp”, contribuindo para a modernização dos canais de comunicação e suporte da Rede Municipal de Ensino.
CARGA HORÁRIA TOTAL: 100 HORAS
Paragominas – PA, 10 de novembro de 2026.
Secretaria Municipal de Educação – SEMEC
`;

const certificate120 = `
CERTIFICADO DE RECONHECIMENTO E PARTICIPAÇÃO
A Secretaria Municipal de Educação de Paragominas certifica que
NOME DO DISCENTE
participou do desenvolvimento, implementação e aprimoramento do projeto “Sistema Automatizado de Geração e Correção de Cartões-Resposta”, contribuindo para a modernização dos processos de avaliação da Rede Municipal de Ensino.
CARGA HORÁRIA TOTAL: 120 HORAS
Paragominas – PA, 10 de novembro de 2026.
Secretaria Municipal de Educação – SEMEC
`;

test("recupera título, instituição, data e 100h de certificado digital", () => {
  const activity = analisarCertificadoPorTexto(certificate100, { catalog: catalog2026, pageNumber: 1 });
  assert.ok(activity);
  assert.equal(activity.nome_atividade, "Agente de Inteligência Artificial para Atendimento aos Alunos via WhatsApp");
  assert.equal(activity.horas_comprovadas, 100);
  assert.match(activity.instituicao, /Secretaria Municipal de Educação de Paragominas/i);
  assert.match(activity.periodo_data, /10 de novembro de 2026/i);
  assert.equal(activity.tipo_id, "ext_auxilio_aplicativos");
});

test("recupera título, instituição, data e 120h de certificado digital", () => {
  const activity = analisarCertificadoPorTexto(certificate120, { catalog: catalog2026, pageNumber: 1 });
  assert.ok(activity);
  assert.equal(activity.nome_atividade, "Sistema Automatizado de Geração e Correção de Cartões-Resposta");
  assert.equal(activity.horas_comprovadas, 120);
  assert.match(activity.instituicao, /Secretaria Municipal de Educação de Paragominas/i);
  assert.match(activity.periodo_data, /10 de novembro de 2026/i);
  assert.equal(activity.tipo_id, "ext_auxilio_aplicativos");
});

test("não força uma categoria que não exista na tabela da turma", () => {
  const activity = analisarCertificadoPorTexto(certificate100, { catalog: { categories: [] }, pageNumber: 1 });
  assert.ok(activity);
  assert.equal(activity.tipo_id, "");
  assert.equal(activity.horas_comprovadas, 100);
  assert.match(activity.observacoes, /não atribuiu uma categoria automaticamente/i);
});

test("texto selecionável preenche campos e prevalece sobre leitura visual incompleta", () => {
  const merged = mesclarAnaliseComTexto({ atividades: [{
    tipo_id: "ext_auxilio_aplicativos",
    nome_atividade: "descrição genérica da imagem",
    horas_comprovadas: null,
    instituicao: "",
  }] }, [{ indice: 1, texto: certificate100 }], catalog2026);
  assert.equal(merged.atividades[0].nome_atividade, "Agente de Inteligência Artificial para Atendimento aos Alunos via WhatsApp");
  assert.equal(merged.atividades[0].horas_comprovadas, 100);
  assert.match(merged.atividades[0].instituicao, /Secretaria Municipal de Educação/i);
});
