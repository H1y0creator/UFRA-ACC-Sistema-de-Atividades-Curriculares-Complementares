function collapse(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function normalize(value) {
  return collapse(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function extractHours(text) {
  const match = String(text).match(/(?:carga\s*hor[aá]ria(?:\s*total)?|total\s+de\s+horas)\s*[:\-]?\s*(\d{1,4}(?:[.,]\d+)?)\s*(?:h\b|horas?\b)/i);
  if (!match) return null;
  const hours = Number(match[1].replace(",", "."));
  return Number.isFinite(hours) && hours >= 0 ? hours : null;
}

function extractProjectTitle(text) {
  const match = String(text).match(/\bprojeto\s*[“\"']([\s\S]{3,260}?)\s*[”\"']/i);
  return match ? collapse(match[1]) : "";
}

function extractInstitution(text) {
  const source = String(text);
  const match = source.match(/A\s+(Secretaria\s+Municipal\s+de\s+Educa[cç][aã]o\s+de\s+Paragominas)\s+certifica\s+que/i);
  if (match) return collapse(match[1]);
  const generic = source.match(/(?:institui[cç][aã]o|empresa|universidade|secretaria)\s*[:\-]\s*([^\n]{3,140})/i);
  return generic ? collapse(generic[1]) : "";
}

function extractIssueDate(text) {
  const match = String(text).match(/(?:Paragominas\s*[–—-]\s*PA,?\s*)?(\d{1,2}\s+de\s+[A-Za-zÀ-ÿ]+\s+de\s+\d{4})/i);
  return match ? `Emissão: ${collapse(match[1])}` : "";
}

function findSoftwareActivity(catalog, text) {
  const normalizedText = normalize(text);
  const looksLikeSoftwareProject = /\b(sistema|software|aplicativo|aplicativos|modulo|whatsapp|cartoes? resposta|cartao resposta|inteligencia artificial|desenvolvimento de sistema)\b/.test(normalizedText);
  if (!looksLikeSoftwareProject) return null;

  for (const category of catalog?.categories || []) {
    for (const activity of category.activities || []) {
      const label = normalize(activity.label);
      if (label.includes("auxilio na criacao de aplicativos") || label.includes("auxilio na criacao de aplicativos ou modulos")) {
        return { category, activity };
      }
    }
  }
  return null;
}

/**
 * Read a digitally-generated certificate when the vision model fails or returns
 * no activity. This extracts only explicit text and never invents missing hours.
 */
export function analisarCertificadoPorTexto(text, { catalog, pageNumber = 1 } = {}) {
  const raw = String(text || "").trim();
  if (raw.replace(/\s/g, "").length < 50) return null;

  const hours = extractHours(raw);
  const projectTitle = extractProjectTitle(raw);
  if (hours === null || !projectTitle) return null;

  const instituicao = extractInstitution(raw);
  const issueDate = extractIssueDate(raw);
  const match = findSoftwareActivity(catalog, raw);

  const notes = [
    "Dados extraídos diretamente do texto selecionável do PDF.",
    "A data identificada é a data de emissão do certificado; confira se o formulário exige o período de realização da atividade.",
  ];
  if (!match) {
    notes.push("A leitura encontrou o projeto e a carga horária, mas não atribuiu uma categoria automaticamente. Escolha a atividade correta na tabela da turma antes de confirmar.");
  } else {
    notes.push("Sugestão de classificação automática; confira a correspondência com a tabela da sua turma.");
  }

  return {
    tipo_id: match?.activity.id || "",
    nome_atividade: projectTitle,
    instituicao,
    periodo_data: issueDate,
    horas_comprovadas: hours,
    confianca_ia: "media",
    observacoes: notes.join(" "),
    pagina_comprovante: String(pageNumber),
  };
}

export function mesclarAnaliseComTexto(analysis, pages, catalog) {
  const activities = Array.isArray(analysis?.atividades) ? [...analysis.atividades] : [];
  const observations = Array.isArray(analysis?.observacoes) ? [...analysis.observacoes] : [];

  for (const page of pages || []) {
    const fallback = analisarCertificadoPorTexto(page.texto, { catalog, pageNumber: page.indice });
    if (!fallback) continue;

    const existingIndex = activities.findIndex((activity) => Number(activity.pagina_comprovante || activity.pageNumber || 1) === Number(page.indice));
    if (existingIndex === -1) {
      activities.push(fallback);
      observations.push(`Página ${page.indice}: campos recuperados do texto do PDF para não perder informações do certificado.`);
      continue;
    }

    const existing = activities[existingIndex] || {};
    activities[existingIndex] = {
      ...existing,
      tipo_id: String(existing.tipo_id || "").trim() || fallback.tipo_id,
      // Campos explicitamente escritos no PDF têm prioridade sobre uma possível leitura visual equivocada da IA.
      nome_atividade: fallback.nome_atividade || String(existing.nome_atividade || "").trim(),
      instituicao: fallback.instituicao || String(existing.instituicao || "").trim(),
      periodo_data: fallback.periodo_data || String(existing.periodo_data || "").trim(),
      horas_comprovadas: fallback.horas_comprovadas ?? existing.horas_comprovadas ?? "",
      observacoes: [String(existing.observacoes || existing.observacao || "").trim(), fallback.observacoes].filter(Boolean).join(" "),
      pagina_comprovante: existing.pagina_comprovante || fallback.pagina_comprovante,
      confianca_ia: existing.confianca_ia || fallback.confianca_ia,
    };
  }

  return { ...(analysis || {}), atividades: activities, observacoes: observations };
}
