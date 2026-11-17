import { enviarParaN8N } from "../services/n8nService.js";
import { gerarDocx } from "../services/documentService.js";
import { converterPdfParaImagens, extrairTextoPdf } from "../services/pdfService.js";
import { construirCatalogoDaTabela } from "../services/activityTableService.js";
import { calcularAtividades } from "../services/activitiesHoursService.js";

function parseJsonField(value, label) {
  if (typeof value !== "string") return value || {};
  try {
    return JSON.parse(value);
  } catch {
    throw new Error(`O campo ${label} não contém JSON válido.`);
  }
}

export async function gerarDocumento(req, res) {
  try {
    const student = parseJsonField(req.body?.student, "student");
    if (!student.nome || !student.matricula || !student.email) {
      return res.status(400).json({ message: "Preencha nome completo, matrícula e e-mail." });
    }
    if (!student.ano_ingresso || !student.polo || !student.periodo_letivo) {
      return res.status(400).json({ message: "Preencha ano de ingresso, polo/campus e período letivo." });
    }
    if (!/^\d{4}\.[12]$/.test(String(student.periodo_letivo).trim())) {
      return res.status(400).json({ message: "Período letivo inválido. Use o formato AAAA.1 ou AAAA.2, por exemplo 2025.2." });
    }

    const comprovantesPdf = req.files?.comprovantesPdf?.[0];
    const tabelaHorasPdf = req.files?.tabelaHorasPdf?.[0];
    if (!comprovantesPdf) {
      return res.status(400).json({ message: "Envie um único PDF consolidado com os comprovantes." });
    }
    if (!tabelaHorasPdf) {
      return res.status(400).json({ message: "Envie também o PDF da tabela de carga horária correspondente ao PPC/ano do discente." });
    }

    // A tabela enviada nesta requisição torna-se a referência de carga horária desta geração.
    const textoTabela = await extrairTextoPdf(tabelaHorasPdf);
    const tabelaHorasCatalog = construirCatalogoDaTabela(textoTabela, tabelaHorasPdf.originalname);
    const pages = await converterPdfParaImagens(comprovantesPdf);
    const documento = await enviarParaN8N({
      student,
      pages,
      catalog: tabelaHorasCatalog,
      tableSource: tabelaHorasPdf.originalname,
    });

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    res.setHeader("Content-Disposition", 'attachment; filename="formulario-atividades-complementares.docx"');
    res.setHeader("Content-Length", documento.length);
    return res.send(documento);
  } catch (error) {
    console.error("Erro ao gerar formulário de ACC:", error);
    const status = /obrigatório|precisa|preencha|limite|máximo|PDF|atividade.*PPC|array|tabela de carga horária|tabela enviada|não consegui identificar|estrutura da atividade|período letivo inválido/i.test(error.message) ? 400 : 502;
    return res.status(status).json({ message: error.message || "Não foi possível gerar o documento." });
  }
}

export async function gerarDocumentoWord(req, res) {
  try {
    const body = req.body || {};
    const aluno = body.aluno || body.student || {};
    if (!aluno.nome || !aluno.matricula || !aluno.email || !aluno.ano_ingresso || !aluno.polo || !aluno.periodo_letivo) {
      return res.status(400).json({ message: "Dados obrigatórios do discente ausentes no workflow." });
    }
    if (!Array.isArray(body.atividades) || body.atividades.length === 0) {
      return res.status(400).json({ message: "O workflow precisa encaminhar ao menos uma atividade validada." });
    }
    const tabelaHorasCatalog = parseJsonField(body.tabela_horas_catalog, "tabela_horas_catalog");
    if (!tabelaHorasCatalog?.selectedFromUpload || !Array.isArray(tabelaHorasCatalog.categories)) {
      return res.status(400).json({ message: "A tabela de carga horária enviada pelo usuário não chegou ao gerador DOCX. Reimporte o workflow atualizado." });
    }
    if (!Array.isArray(body.comprovantes) || body.comprovantes.length === 0) {
      return res.status(400).json({ message: "O workflow precisa encaminhar as páginas do PDF consolidado." });
    }
    if (body.comprovantes.length > 30) {
      return res.status(400).json({ message: "O limite deste workflow é de 30 páginas de comprovantes por formulário." });
    }
    const calculo = calcularAtividades(body.atividades, tabelaHorasCatalog);
    const documento = await gerarDocx({ ...body, aluno, tabela_horas_catalog: tabelaHorasCatalog, atividades: calculo.atividades });
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    res.setHeader("Content-Disposition", 'attachment; filename="formulario-atividades-complementares.docx"');
    res.setHeader("Content-Length", documento.length);
    return res.send(documento);
  } catch (error) {
    console.error("Erro ao gerar documento Word:", error);
    return res.status(400).json({ message: error.message || "Erro ao gerar documento Word." });
  }
}
