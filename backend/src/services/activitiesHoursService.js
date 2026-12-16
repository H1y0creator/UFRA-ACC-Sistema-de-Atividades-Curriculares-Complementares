import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const catalogPath = path.join(__dirname, "..", "data", "activities-catalog.json");
const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));


function parseHours(value) {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  const match = String(value).replace(",", ".").match(/\d+(?:\.\d+)?/);
  if (!match) return null;
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

/**
 * Applies the maximum per activity and category from the catalog passed for this submission.
 * The bundled Quadro 12 catalog is only a fallback for direct library calls and tests.
 * The document endpoint supplies the catalog extracted from the cohort-specific PDF in the internal repository.
 * Credited hours are recalculated from the table limits and are never trusted from the AI/client.
 */
export function calcularAtividades(atividades = [], catalogoSolicitado = catalog) {
  const catalogo = catalogoSolicitado || catalog;
  if (!catalogo || !Array.isArray(catalogo.categories) || catalogo.categories.length === 0) {
    throw new Error("A tabela de carga horária não contém categorias válidas. Envie a tabela completa do PPC/ano aplicável.");
  }
  for (const category of catalogo.categories) {
    if (!category.id || !Number.isFinite(Number(category.maxTotal)) || !Array.isArray(category.activities)) {
      throw new Error("A tabela de carga horária possui uma categoria com limite inválido.");
    }
    for (const activity of category.activities) {
      if (!activity.id || !activity.label || !Number.isFinite(Number(activity.maxHours)) || Number(activity.maxHours) < 0) {
        throw new Error(`A tabela possui uma regra inválida na categoria ${category.label || category.id}.`);
      }
    }
  }
  const activityTypes = new Map(catalogo.categories.flatMap((category) =>
    category.activities.map((activity) => [activity.id, {
      ...activity,
      maxHours: Number(activity.maxHours),
      categoryId: category.id,
      categoryLabel: category.label,
      categoryMax: Number(category.maxTotal),
    }])
  ));

  if (!Array.isArray(atividades)) {
    throw new Error("A lista de atividades deve ser um array.");
  }
  if (atividades.length > 50) {
    throw new Error("O formulário comporta até 50 atividades por geração nesta versão. Divida os comprovantes em mais de um envio.");
  }

  const totais = Object.fromEntries(catalogo.categories.map((category) => [category.id, 0]));
  const calculadas = atividades.map((input, index) => {
    const tipoId = input?.tipo_id || input?.tipoId;
    const tipo = activityTypes.get(tipoId);
    if (!tipo) {
      throw new Error(`Atividade ${index + 1}: selecione um tipo de atividade válido da tabela de carga horária enviada.`);
    }

    const horasComprovadas = parseHours(input.horas_comprovadas ?? input.horasComprovadas);
    const nome = String(input.nome_atividade || input.nome || input.descricao || tipo.label).trim();
    const periodo = String(input.periodo_data || input.data || input.periodo || "").trim();
    const pagina = String(input.pagina_comprovante || input.pagina || "").trim();
    const observacoes = [];
    if (!periodo) observacoes.push("Data/período não identificado; confira o comprovante antes da entrega.");
    if (!pagina) throw new Error(`Atividade ${index + 1}: informe a página do comprovante no PDF.`);

    // A coluna da tabela é um teto, não uma carga horária automática.
    // Quando o certificado informa horas, usamos o valor comprovado limitado pelo teto.
    let base = horasComprovadas === null ? tipo.maxHours : Math.min(horasComprovadas, tipo.maxHours);
    if (horasComprovadas === null) {
      observacoes.push(`Carga horária não identificada no comprovante; usado o teto de referência de ${tipo.maxHours} h da tabela. Confira manualmente.`);
    } else if (horasComprovadas > tipo.maxHours) {
      observacoes.push(`O comprovante informa ${horasComprovadas} h; aplicado o limite máximo de ${tipo.maxHours} h por atividade da tabela.`);
    }
    const confianca = String(input.confianca_ia || input.confidence || "alta").toLowerCase();
    const confirmadoPeloDiscente = input.confirmado_pelo_discente === true;
    if (["baixa", "low", "low confidence"].includes(confianca) && !confirmadoPeloDiscente) {
      base = 0;
      observacoes.push("Classificação de baixa confiança pela IA; nenhuma hora foi contabilizada antes da conferência do discente.");
    } else if (["baixa", "low", "low confidence"].includes(confianca) && confirmadoPeloDiscente) {
      observacoes.push("Classificação inicialmente marcada com baixa confiança pela IA; atividade revisada e confirmada pelo discente.");
    }
    if (tipo.minCertifiedHours !== undefined) {
      if (horasComprovadas === null) {
        base = 0;
        observacoes.push(`Informe a carga horária indicada no comprovante; mínimo exigido: ${tipo.minCertifiedHours} h.`);
      } else if (horasComprovadas < tipo.minCertifiedHours) {
        base = 0;
        observacoes.push(`Não atingiu o mínimo de ${tipo.minCertifiedHours} h da tabela enviada; nenhuma hora foi contabilizada.`);
      }
    }

    const restante = Math.max(0, tipo.categoryMax - totais[tipo.categoryId]);
    const creditadas = Math.min(base, restante);
    if (base > restante) {
      observacoes.push(`Limite da categoria (${tipo.categoryMax} h) atingido; foram creditadas apenas ${creditadas} h nesta atividade.`);
    }
    totais[tipo.categoryId] += creditadas;

    return {
      ...input,
      tipo_id: tipo.id,
      categoria_id: tipo.categoryId,
      categoria: tipo.categoryLabel,
      tipo_atividade: tipo.label,
      nome_atividade: nome || tipo.label,
      especificacao: nome || tipo.label,
      periodo_data: periodo,
      pagina_comprovante: pagina,
      horas_comprovadas: horasComprovadas,
      limite_atividade: tipo.maxHours,
      carga_horaria_num: creditadas,
      carga_horaria: `${creditadas}h`,
      observacao_regra: observacoes.join(" "),
      confirmado_pelo_discente: confirmadoPeloDiscente,
    };
  });

  return {
    atividades: calculadas,
    totais_categoria: Object.fromEntries(Object.entries(totais).map(([id, horas]) => [id, horas])),
    total_horas: calculadas.reduce((soma, atividade) => soma + atividade.carga_horaria_num, 0),
    catalogo,
  };
}

export function obterCatalogoAtividades() {
  return catalog;
}
