import test from "node:test";
import assert from "node:assert/strict";
import { calcularAtividades } from "../src/services/activitiesHoursService.js";

const activity = (tipo_id, index, extras = {}) => ({
  tipo_id,
  nome_atividade: `Atividade ${index}`,
  periodo_data: "2026.1",
  pagina_comprovante: String(index),
  ...extras,
});

test("aplica o teto de 80 horas para pesquisa usando os máximos da tabela UFRA 2026", () => {
  const result = calcularAtividades([
    activity("pesq_periodico_internacional", 1),
    activity("pesq_periodico_internacional", 2),
  ]);
  assert.deepEqual(result.atividades.map((item) => item.carga_horaria_num), [70, 10]);
  assert.equal(result.totais_categoria.pesquisa, 80);
  assert.equal(result.total_horas, 80);
});

test("aplica os limites de cada atividade e o teto acumulado de extensão", () => {
  const result = calcularAtividades([
    activity("ext_estagio_nao_obrigatorio", 1),
    activity("ext_curso_area_afim", 2),
  ]);
  assert.deepEqual(result.atividades.map((item) => item.carga_horaria_num), [70, 10]);
  assert.equal(result.atividades[0].limite_atividade, 70);
  assert.equal(result.atividades[1].limite_atividade, 40);
  assert.equal(result.totais_categoria.extensao, 80);
});

test("usa as horas do comprovante quando legíveis e limita pelo máximo da atividade", () => {
  const result = calcularAtividades([
    activity("ext_curso_area_afim", 1, { horas_comprovadas: "25 horas" }),
    activity("ext_treinamento", 2, { horas_comprovadas: 55 }),
  ]);
  assert.deepEqual(result.atividades.map((item) => item.carga_horaria_num), [25, 40]);
  assert.equal(result.totais_categoria.extensao, 65);
  assert.match(result.atividades[1].observacao_regra, /limite máximo de 40 h/);
});

test("respeita o teto de 50 horas para atividades administrativas", () => {
  const result = calcularAtividades([
    activity("adm_conselhos_superiores", 1),
    activity("adm_conselhos_superiores", 2),
  ]);
  assert.deepEqual(result.atividades.map((item) => item.carga_horaria_num), [40, 10]);
  assert.equal(result.totais_categoria.administrativas, 50);
});

test("inclui os novos itens do Quadro 12 em Extensão, Ensino e Administrativas", () => {
  const result = calcularAtividades([
    activity("ext_opensource", 1),
    activity("ens_eletiva_excedente", 2),
    activity("adm_vice_representante_turma", 3),
  ]);
  assert.deepEqual(result.atividades.map((item) => item.carga_horaria_num), [30, 15, 15]);
  assert.deepEqual(result.totais_categoria, { pesquisa: 0, extensao: 30, ensino: 15, administrativas: 15 });
});

test("não calcula horas para tipo de atividade desconhecido", () => {
  assert.throws(
    () => calcularAtividades([activity("tipo_inexistente", 1)]),
    /tipo de atividade válido/,
  );
});

test("aceita data ilegível para revisão, mas exige página do comprovante", () => {
  const result = calcularAtividades([{ tipo_id: "ens_monitoria", nome_atividade: "Monitoria", pagina_comprovante: "1" }]);
  assert.equal(result.atividades[0].periodo_data, "");
  assert.match(result.atividades[0].observacao_regra, /Data\/período não identificado/);
  assert.throws(
    () => calcularAtividades([{ tipo_id: "ens_monitoria", nome_atividade: "Monitoria", periodo_data: "2026.1" }]),
    /página do comprovante/,
  );
});

test("aceita até 50 atividades e rejeita cargas maiores", () => {
  const items = Array.from({ length: 50 }, (_, index) => activity("ens_monitoria", index + 1));
  assert.equal(calcularAtividades(items).atividades.length, 50);
  const tooMany = Array.from({ length: 51 }, (_, index) => activity("ens_monitoria", index + 1));
  assert.throws(() => calcularAtividades(tooMany), /até 50 atividades/);
});

test("não credita horas quando a classificação por IA é de baixa confiança", () => {
  const result = calcularAtividades([{
    tipo_id: "pesq_evento_regional",
    nome_atividade: "Certificado com baixa legibilidade",
    periodo_data: "",
    pagina_comprovante: "1",
    confianca_ia: "baixa",
  }]);
  assert.equal(result.atividades[0].carga_horaria_num, 0);
  assert.match(result.atividades[0].observacao_regra, /baixa confiança/);
});

test("permite contabilizar atividade inicialmente classificada com baixa confiança após confirmação do discente", () => {
  const result = calcularAtividades([{
    tipo_id: "pesq_evento_regional",
    nome_atividade: "Participação em congresso regional",
    periodo_data: "2026.1",
    pagina_comprovante: "1",
    confianca_ia: "baixa",
    horas_comprovadas: 12,
    confirmado_pelo_discente: true,
  }]);
  assert.equal(result.atividades[0].carga_horaria_num, 12);
  assert.equal(result.atividades[0].confirmado_pelo_discente, true);
  assert.match(result.atividades[0].observacao_regra, /revisada e confirmada pelo discente/);
});
