import axios from "axios";
import FormData from "form-data";

const ANALYSIS_WEBHOOK_URL = process.env.N8N_ANALYSIS_WEBHOOK_URL
  || "http://n8n:5678/webhook/analisar-comprovantes";
const GENERATION_WEBHOOK_URL = process.env.N8N_GENERATE_WEBHOOK_URL
  || process.env.N8N_WEBHOOK_URL
  || "http://n8n:5678/webhook/gerar-relatorio";

function asJsonPayload(value, label) {
  if (typeof value === "string") {
    try { return JSON.parse(value); }
    catch { throw new Error(`O n8n retornou uma resposta inválida durante ${label}.`); }
  }
  return value;
}

function assertDocx(buffer) {
  const document = Buffer.from(buffer || []);
  // DOCX é um pacote ZIP e começa com PK.
  if (document.length < 4 || document[0] !== 0x50 || document[1] !== 0x4b) {
    const payload = document.toString("utf8").slice(0, 4000);
    let detail = payload;
    try {
      const parsed = JSON.parse(payload);
      detail = parsed.message || parsed.error || parsed.description || payload;
    } catch { /* A resposta pode ser texto simples. */ }
    throw new Error(`O n8n não retornou um DOCX válido. Confira se o workflow de geração está ativo. Detalhe: ${String(detail).slice(0, 500)}`);
  }
  return document;
}

/** Envia as páginas convertidas para a etapa de análise por IA. */
export async function analisarComprovantesNoN8N({ student, pages, catalog, tableSource }) {
  const form = new FormData();
  form.append("student", JSON.stringify(student));
  form.append("source", "UFRA-ACC-cohort-table-repository");
  form.append("tabelaHorasCatalog", JSON.stringify(catalog || {}));
  form.append("tabelaHorasFonte", String(tableSource || "tabela interna selecionada pelo ano de ingresso"));

  for (const page of pages || []) {
    form.append(`comprovante_${page.indice}`, page.buffer, {
      filename: page.filename,
      contentType: page.mimetype || "image/jpeg",
      knownLength: page.buffer.length,
    });
    // A camada de texto é preferível para certificados exportados digitalmente.
    // A imagem é mantida para PDFs escaneados ou quando a camada textual é insuficiente.
    form.append(`texto_comprovante_${page.indice}`, String(page.texto || ""));
  }

  let response;
  try {
    response = await axios.post(ANALYSIS_WEBHOOK_URL, form, {
      headers: form.getHeaders(),
      responseType: "json",
      timeout: 180000,
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
    });
  } catch (error) {
    const detail = error.response?.data?.message || error.response?.data?.error || error.message;
    throw new Error(`Falha ao analisar os comprovantes no n8n: ${String(detail).slice(0, 700)}`);
  }

  const payload = asJsonPayload(response.data, "análise dos comprovantes");
  if (!payload || !Array.isArray(payload.atividades)) {
    throw new Error("O workflow de análise não retornou a lista de atividades. Confira o nó de resposta do webhook.");
  }
  return payload;
}

/** Envia ao segundo webhook as correções confirmadas pelo discente e as imagens dos comprovantes. */
export async function gerarDocxNoN8N({ student, activities, pages, catalog, tableSource }) {
  const comprovantes = (pages || []).map((page) => ({
    indice: page.indice,
    nome_arquivo: page.filename || `comprovante-pagina-${page.indice}.jpg`,
    mime_type: page.mimetype || "image/jpeg",
    data: page.buffer.toString("base64"),
  }));

  const payload = {
    aluno: student,
    student,
    atividades: activities,
    comprovantes,
    tabela_horas_catalog: catalog,
    tabela_horas_fonte: tableSource || catalog?.source || "",
    ano_sem: student.periodo_letivo,
    confirmacao_discente: true,
  };

  let response;
  try {
    response = await axios.post(GENERATION_WEBHOOK_URL, payload, {
      responseType: "arraybuffer",
      timeout: 300000,
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    let detail = error.response?.data;
    if (Buffer.isBuffer(detail) || detail instanceof ArrayBuffer) {
      detail = Buffer.from(detail).toString("utf8").slice(0, 1000);
      try { detail = JSON.parse(detail).message || detail; } catch { /* texto simples */ }
    } else {
      detail = detail?.message || error.message;
    }
    throw new Error(`Falha ao gerar o DOCX no n8n: ${String(detail).slice(0, 700)}`);
  }

  return assertDocx(response.data);
}
