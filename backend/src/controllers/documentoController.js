import { analisarComprovantesNoN8N, gerarDocxNoN8N } from "../services/n8nService.js";
import { gerarDocx } from "../services/documentService.js";
import { converterPdfParaImagens, extrairTextoPdf } from "../services/pdfService.js";
import { construirCatalogoDaTabela } from "../services/activityTableService.js";
import { calcularAtividades } from "../services/activitiesHoursService.js";
import { mesclarAnaliseComTexto } from "../services/certificateTextService.js";
import { consultarTabelaPorAnoIngresso, obterTabelaPorAnoIngresso } from "../services/tableRepository.js";

function parseJsonField(value, label) {
  if (typeof value !== "string") return value || {};
  try { return JSON.parse(value); }
  catch { throw new Error(`O campo ${label} não contém JSON válido.`); }
}

function validarDiscente(input) {
  const student = { ...(input || {}) };
  if (!student.nome || !student.matricula || !student.email) {
    throw new Error("Preencha nome completo, matrícula e e-mail.");
  }
  const matriculaNumerica = String(student.matricula).replace(/\D/g, "");
  const admissionYear = matriculaNumerica.slice(0, 4);
  const currentYear = new Date().getFullYear();
  if (!/^20\d{2}$/.test(admissionYear) || Number(admissionYear) > currentYear) {
    throw new Error("Não foi possível identificar um ano de ingresso válido nos quatro primeiros dígitos da matrícula.");
  }
  student.matricula = matriculaNumerica;
  student.ano_ingresso = admissionYear;
  if (!student.polo || !student.periodo_letivo) {
    throw new Error("Preencha polo/campus e período letivo.");
  }
  if (!/^\d{4}\.[12]$/.test(String(student.periodo_letivo).trim())) {
    throw new Error("Período letivo inválido. Use o formato AAAA.1 ou AAAA.2, por exemplo 2026.2.");
  }
  return student;
}

async function obterCatalogoDaTurma(admissionYear) {
  const tabelaHorasPdf = await obterTabelaPorAnoIngresso(admissionYear);
  const textoTabela = await extrairTextoPdf(tabelaHorasPdf);
  const catalog = construirCatalogoDaTabela(textoTabela, tabelaHorasPdf.originalname);
  return {
    catalog,
    tableSource: `Tabela da turma ${admissionYear} (${tabelaHorasPdf.originalname})`,
  };
}

function criarMapaDeAtividades(catalog) {
  const map = new Map();
  for (const category of catalog.categories || []) {
    for (const activity of category.activities || []) {
      map.set(String(activity.id), {
        ...activity,
        categoryId: category.id,
        categoryLabel: category.label,
        categoryMax: Number(category.maxTotal),
      });
    }
  }
  return map;
}


function normalizarHorasComprovadas(value) {
  if (value === null || value === undefined || String(value).trim() === "") return "";
  if (typeof value === "number") return Number.isFinite(value) && value >= 0 ? value : "";
  const match = String(value).replace(",", ".").match(/\d+(?:\.\d+)?/);
  if (!match) return "";
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : "";
}

function normalizarConfianca(value) {
  const confidence = String(value || "baixa").toLowerCase();
  if (confidence.includes("alta") || confidence === "high") return "alta";
  if (confidence.includes("media") || confidence.includes("média") || confidence === "medium") return "media";
  return "baixa";
}

/** Primeira etapa: recebe comprovantes e devolve sugestões editáveis, sem gerar DOCX. */
export async function analisarDocumento(req, res) {
  try {
    const student = validarDiscente(parseJsonField(req.body?.student, "student"));
    const comprovantesPdf = req.files?.comprovantesPdf?.[0];
    if (!comprovantesPdf) return res.status(400).json({ message: "Envie um único PDF consolidado com os comprovantes." });

    const { catalog, tableSource } = await obterCatalogoDaTurma(student.ano_ingresso);
    const pages = await converterPdfParaImagens(comprovantesPdf);
    let analysis;
    let workflowWarning = "";
    try {
      analysis = await analisarComprovantesNoN8N({ student, pages, catalog, tableSource });
    } catch (workflowError) {
      // Se o n8n/OpenAI falhar, ainda é possível recuperar certificados digitais
      // pela camada textual do PDF e permitir que o aluno revise a classificação.
      workflowWarning = workflowError.message || "A análise visual do workflow não foi concluída.";
      console.warn("Workflow de análise indisponível; tentando recuperação por texto do PDF:", workflowWarning);
      analysis = { atividades: [], observacoes: [] };
    }
    analysis = mesclarAnaliseComTexto(analysis, pages, catalog);
    if (workflowWarning) {
      analysis.observacoes = [...(analysis.observacoes || []), `Aviso do workflow: ${workflowWarning}`];
    }
    const activityMap = criarMapaDeAtividades(catalog);

    const activities = analysis.atividades.map((candidate, index) => {
      const typeId = String(candidate.tipo_id || "").trim();
      const type = activityMap.get(typeId);
      const confidence = normalizarConfianca(candidate.confianca_ia);
      return {
        id: `acc-${index + 1}`,
        tipo_id: type ? type.id : "",
        categoria_id: type?.categoryId || "",
        categoria: type?.categoryLabel || "Não classificada",
        tipo_atividade: type?.label || "Selecione uma atividade da tabela",
        nome_atividade: String(candidate.nome_atividade || type?.label || "").trim(),
        instituicao: String(candidate.instituicao || "").trim(),
        periodo_data: String(candidate.periodo_data || "").trim(),
        horas_comprovadas: normalizarHorasComprovadas(candidate.horas_comprovadas),
        pagina_comprovante: String(candidate.pagina_comprovante || candidate.pageNumber || 1),
        confianca_ia: confidence,
        observacoes_ia: String(candidate.observacoes || candidate.observacao || "").trim(),
        limite_atividade: type?.maxHours ?? null,
        minimo_horas_comprovadas: type?.minCertifiedHours ?? null,
      };
    });

    return res.json({
      ok: true,
      student,
      atividades: activities,
      categorias: catalog.categories,
      fonte_tabela: tableSource,
      ano_tabela: catalog.referenceYear || student.ano_ingresso,
      quantidade_paginas: pages.length,
      observacoes: Array.isArray(analysis.observacoes) ? analysis.observacoes : [],
      aviso: activities.length === 0
        ? "Não foi possível identificar automaticamente atividades nos comprovantes. Confira se o PDF está legível; você ainda pode adicionar e classificar linhas manualmente."
        : workflowWarning
          ? "Alguns dados foram recuperados diretamente do texto do PDF porque o workflow não concluiu a análise visual. Confira todos os campos e a classificação antes de confirmar."
          : "Confira cada atividade, corrija os campos necessários e confirme para gerar o DOCX.",
    });
  } catch (error) {
    console.error("Erro ao analisar comprovantes de ACC:", error);
    const status = /obrigatório|preencha|limite|máximo|PDF|tabela|ano de ingresso|período letivo|páginas|não há uma tabela/i.test(error.message) ? 400 : 502;
    return res.status(status).json({ message: error.message || "Não foi possível analisar os comprovantes." });
  }
}

/** Segunda etapa: recebe as correções confirmadas e solicita ao workflow a geração do DOCX. */
export async function gerarDocumentoRevisado(req, res) {
  try {
    const student = validarDiscente(parseJsonField(req.body?.student, "student"));
    const activities = parseJsonField(req.body?.atividades, "atividades");
    if (!Array.isArray(activities) || activities.length === 0) {
      return res.status(400).json({ message: "Revise e confirme pelo menos uma atividade antes de gerar o DOCX." });
    }
    if (activities.length > 50) return res.status(400).json({ message: "O limite é de 50 atividades por formulário." });

    const comprovantesPdf = req.files?.comprovantesPdf?.[0];
    if (!comprovantesPdf) return res.status(400).json({ message: "O PDF original dos comprovantes não foi reenviado para a geração." });

    const { catalog, tableSource } = await obterCatalogoDaTurma(student.ano_ingresso);
    const activityMap = criarMapaDeAtividades(catalog);
    const pages = await converterPdfParaImagens(comprovantesPdf);

    const reviewedActivities = activities.map((activity, index) => {
      const type = activityMap.get(String(activity.tipo_id || "").trim());
      if (!type) throw new Error(`Atividade ${index + 1}: selecione uma atividade válida da tabela da turma ${student.ano_ingresso}.`);
      const page = Number(activity.pagina_comprovante || 0);
      if (!Number.isInteger(page) || page < 1 || page > pages.length) {
        throw new Error(`Atividade ${index + 1}: informe uma página existente do PDF (1 a ${pages.length}).`);
      }
      const name = String(activity.nome_atividade || "").trim();
      if (!name) throw new Error(`Atividade ${index + 1}: informe a descrição da atividade.`);
      return {
        ...activity,
        tipo_id: type.id,
        categoria_id: type.categoryId,
        categoria: type.categoryLabel,
        tipo_atividade: type.label,
        nome_atividade: name,
        especificacao: name,
        instituicao: String(activity.instituicao || "").trim(),
        periodo_data: String(activity.periodo_data || "").trim(),
        pagina_comprovante: String(page),
        limite_atividade: type.maxHours,
        horas_comprovadas: activity.horas_comprovadas === "" ? null : activity.horas_comprovadas,
        confirmado_pelo_discente: true,
      };
    });

    // Validação antecipada: garante que os IDs e os limites da tabela desta turma são utilizáveis.
    calcularAtividades(reviewedActivities, catalog);

    const document = await gerarDocxNoN8N({
      student,
      activities: reviewedActivities,
      pages,
      catalog,
      tableSource,
    });

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    res.setHeader("Content-Disposition", 'attachment; filename="formulario-atividades-complementares.docx"');
    res.setHeader("Content-Length", document.length);
    return res.send(document);
  } catch (error) {
    console.error("Erro ao gerar formulário revisado de ACC:", error);
    const status = /obrigatório|preencha|limite|máximo|PDF|atividade|página|tabela|ano de ingresso|período letivo|confirm/i.test(error.message) ? 400 : 502;
    return res.status(status).json({ message: error.message || "Não foi possível gerar o documento revisado." });
  }
}

/** Endpoint interno chamado pelo workflow de geração do n8n. */
export async function gerarDocumentoWord(req, res) {
  try {
    const body = req.body || {};
    const aluno = validarDiscente(body.aluno || body.student || {});
    if (!Array.isArray(body.atividades) || body.atividades.length === 0) {
      return res.status(400).json({ message: "O workflow precisa encaminhar ao menos uma atividade revisada." });
    }
    if (body.atividades.some((activity) => activity.confirmado_pelo_discente !== true)) {
      return res.status(400).json({ message: "As atividades precisam ser confirmadas pelo discente na interface antes da geração." });
    }
    const tabelaHorasCatalog = parseJsonField(body.tabela_horas_catalog, "tabela_horas_catalog");
    if (!(tabelaHorasCatalog?.selectedFromRepository || tabelaHorasCatalog?.selectedFromUpload) || !Array.isArray(tabelaHorasCatalog.categories)) {
      return res.status(400).json({ message: "A tabela de carga horária selecionada para o ano de ingresso não chegou ao gerador DOCX." });
    }
    if (!Array.isArray(body.comprovantes) || body.comprovantes.length === 0) {
      return res.status(400).json({ message: "O workflow precisa encaminhar as páginas do PDF consolidado." });
    }
    if (body.comprovantes.length > 30) return res.status(400).json({ message: "O limite deste workflow é de 30 páginas de comprovantes por formulário." });

    const calculo = calcularAtividades(body.atividades, tabelaHorasCatalog);
    const documento = await gerarDocx({
      ...body,
      aluno,
      student: aluno,
      tabela_horas_catalog: tabelaHorasCatalog,
      atividades: calculo.atividades,
    });
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    res.setHeader("Content-Disposition", 'attachment; filename="formulario-atividades-complementares.docx"');
    res.setHeader("Content-Length", documento.length);
    return res.send(documento);
  } catch (error) {
    console.error("Erro ao gerar documento Word:", error);
    return res.status(400).json({ message: error.message || "Erro ao gerar documento Word." });
  }
}

export async function consultarTabelaHoras(req, res) {
  try {
    const status = await consultarTabelaPorAnoIngresso(req.params.ano);
    if (!status.disponivel) return res.json(status);
    const tabelaPdf = await obterTabelaPorAnoIngresso(req.params.ano);
    const textoTabela = await extrairTextoPdf(tabelaPdf);
    const catalogo = construirCatalogoDaTabela(textoTabela, tabelaPdf.originalname);
    return res.json({
      ...status,
      validada: true,
      edicao_detectada: catalogo.referenceYear,
      categorias: catalogo.categories.map((category) => ({
        nome: category.label,
        teto_horas: category.maxTotal,
        quantidade_atividades: category.activities.length,
      })),
    });
  } catch (error) {
    return res.status(400).json({ message: error.message || "Não foi possível consultar a tabela de carga horária." });
  }
}
