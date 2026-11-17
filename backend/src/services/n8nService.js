import axios from "axios";
import FormData from "form-data";

const WEBHOOK_URL = process.env.N8N_WEBHOOK_URL || "http://n8n:5678/webhook/gerar-relatorio";

export async function enviarParaN8N({ student, pages, catalog, tableSource }) {
  const form = new FormData();
  form.append("student", JSON.stringify(student));
  form.append("source", "UFRA-ACC-table-upload");
  form.append("tabelaHorasCatalog", JSON.stringify(catalog || {}));
  form.append("tabelaHorasFonte", String(tableSource || "tabela enviada pelo usuário"));

  for (const page of pages || []) {
    form.append(`comprovante_${page.indice}`, page.buffer, {
      filename: page.filename,
      contentType: page.mimetype || "image/jpeg",
      knownLength: page.buffer.length,
    });
  }

  const response = await axios.post(WEBHOOK_URL, form, {
    headers: form.getHeaders(),
    responseType: "arraybuffer",
    timeout: 300000,
    maxBodyLength: Infinity,
    maxContentLength: Infinity,
  });
  const document = Buffer.from(response.data);
  // DOCX is a ZIP package. Do not let a workflow error page be downloaded as .docx.
  if (document.length < 4 || document[0] !== 0x50 || document[1] !== 0x4b) {
    const payload = document.toString("utf8").slice(0, 4000);
    let detail = payload;
    try {
      const parsed = JSON.parse(payload);
      detail = parsed.message || parsed.error || parsed.description || payload;
    } catch { /* the response may be plain text */ }
    throw new Error(`O n8n não retornou um documento DOCX válido. Verifique se o workflow está ativo. Detalhe: ${String(detail).slice(0, 500)}`);
  }
  return document;
}
