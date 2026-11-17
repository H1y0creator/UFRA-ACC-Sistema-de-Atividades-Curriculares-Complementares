import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function normalize(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// PDFs exportados pelo Word podem inserir zero-width spaces junto a "a)"/"b)".
// Eles não são espaços para as expressões regulares e impediam o reconhecimento das linhas.
function cleanLine(value) {
  return String(value ?? "")
    .replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, "")
    .replace(/\u00A0/g, " ")
    .replace(/[\t ]+/g, " ")
    .trim();
}

function lastNumber(value) {
  const matches = [...String(value ?? "").matchAll(/(\d+(?:[.,]\d+)?)/g)];
  if (!matches.length) return null;
  const number = Number(matches[matches.length - 1][1].replace(",", "."));
  return Number.isFinite(number) && number >= 0 ? number : null;
}

function terminalNumber(value) {
  const match = cleanLine(value).match(/(\d+(?:[.,]\d+)?)\s*(?:h(?:oras?)?)?\s*[.;:]?$/i);
  if (!match) return null;
  const number = Number(match[1].replace(",", "."));
  return Number.isFinite(number) && number >= 0 ? number : null;
}

function parseCategoryMaximum(line) {
  const match = normalize(line).match(/ch maxima\s*(\d+(?:[.,]\d+)?)/);
  return match ? Number(match[1].replace(",", ".")) : null;
}

const categoryDefinitions = [
  {
    id: "pesquisa",
    label: "Atividades de pesquisa",
    header: /atividades de pesquisa/,
    groups: [
      {
        letter: "a",
        signature: ["apresentacao", "oral", "banner"],
        entries: [
          ["regional", "pesq_apresentacao_regional", "Apresentação oral/banner de trabalhos em eventos técnico-científicos da área — Regional"],
          ["nacional", "pesq_apresentacao_nacional", "Apresentação oral/banner de trabalhos em eventos técnico-científicos da área — Nacional"],
          ["internacional", "pesq_apresentacao_internacional", "Apresentação oral/banner de trabalhos em eventos técnico-científicos da área — Internacional"],
        ],
      },
      {
        letter: "b",
        signature: ["participacao", "eventos", "cientificos"],
        entries: [
          ["regional", "pesq_evento_regional", "Participação em eventos científicos da área — Regional"],
          ["nacional", "pesq_evento_nacional", "Participação em eventos científicos da área — Nacional"],
          ["internacional", "pesq_evento_internacional", "Participação em eventos científicos da área — Internacional"],
        ],
      },
      {
        letter: "c",
        signature: ["publicacao", "anais", "nacionais"],
        entries: [
          ["resumos simples", "pesq_anais_nacional_resumo_simples", "Publicação em anais de eventos científicos nacionais — Resumo simples"],
          ["resumos expandidos", "pesq_anais_nacional_resumo_expandido", "Publicação em anais de eventos científicos nacionais — Resumo expandido"],
          ["artigos completos", "pesq_anais_nacional_artigo_completo", "Publicação em anais de eventos científicos nacionais — Artigo completo"],
        ],
      },
      {
        letter: "d",
        signature: ["publicacao", "anais", "internacionais"],
        entries: [
          ["resumos simples", "pesq_anais_internacional_resumo_simples", "Publicação em anais de eventos científicos internacionais — Resumo simples"],
          ["resumos expandidos", "pesq_anais_internacional_resumo_expandido", "Publicação em anais de eventos científicos internacionais — Resumo expandido"],
          ["artigos completos", "pesq_anais_internacional_artigo_completo", "Publicação em anais de eventos científicos internacionais — Artigo completo"],
        ],
      },
      {
        letter: "e",
        signature: ["artigos", "periodicos", "indexados"],
        entries: [
          ["nacionais", "pesq_periodico_nacional", "Publicação de artigos completos em periódicos indexados — Nacional"],
          ["internacionais", "pesq_periodico_internacional", "Publicação de artigos completos em periódicos indexados — Internacional"],
        ],
      },
      {
        letter: "f",
        signature: ["bolsista", "voluntario", "iniciacao", "cientifica"],
        activity: ["pesq_iniciacao_cientifica", "Bolsista ou voluntário em projetos de iniciação científica ou de inovação"],
      },
      {
        letter: "g",
        signature: ["registro", "software", "patente"],
        activity: ["pesq_software_patente", "Registro de software ou patente"],
      },
    ],
  },
  {
    id: "extensao",
    label: "Atividades de extensão",
    header: /atividades de extensao/,
    groups: [
      {
        letter: "a",
        signature: ["participacao", "eventos", "extensao"],
        entries: [
          ["regional", "ext_evento_regional", "Participação em eventos de extensão universitária — Regional"],
          ["nacional", "ext_evento_nacional", "Participação em eventos de extensão universitária — Nacional"],
          ["internacional", "ext_evento_internacional", "Participação em eventos de extensão universitária — Internacional"],
        ],
      },
      { letter: "b", signature: ["comissao", "organizadora", "eventos"], activity: ["ext_comissao_evento", "Membro de comissão organizadora de eventos"] },
      { letter: "c", signature: ["membro", "pet"], activity: ["ext_pet", "Membro de PET"] },
      { letter: "d", signature: ["publicacoes", "produtos", "academicos", "extensao"], activity: ["ext_publicacao_produto", "Publicações e produtos acadêmicos decorrentes das ações de extensão"] },
      { letter: "e", signature: ["bolsista", "programa", "institucional", "extensao"], activity: ["ext_bolsista_programa", "Bolsista em programa institucional de extensão"] },
      { letter: "f", signature: ["participacao", "estagios", "obrigatorios"], activity: ["ext_estagio_nao_obrigatorio", "Participação em estágios não obrigatórios"] },
      { letter: "g", signature: ["participacao", "treinamentos"], activity: ["ext_treinamento", "Participação em treinamentos"] },
      { letter: "h", signature: ["participacao", "equipes", "esportivas"], activity: ["ext_equipes_esportivas", "Participação em equipes esportivas institucionais"] },
      { letter: "i", signature: ["participacao", "cursos", "online", "presenciais", "afins"], activity: ["ext_curso_area_afim", "Participação em cursos online/presenciais em áreas afins do curso"] },
      { letter: "j", signature: ["participacao", "programas", "intercambio", "interinstitucional"], activity: ["ext_intercambio", "Participação em programas de intercâmbio interinstitucional"] },
      { letter: "k", signature: ["participacao", "grupo", "empreendedorismo"], activity: ["ext_empreendedorismo", "Participação em grupo de empreendedorismo"] },
      { letter: "l", signature: ["participacao", "hackathons", "desafios", "programacao", "simulacao"], activity: ["ext_hackathons", "Participação em hackathons e desafios de programação e simulação"] },
      { letter: "m", signature: ["auxilio", "criacao", "aplicativos", "modulos"], activity: ["ext_auxilio_aplicativos", "Auxílio na criação de aplicativos ou módulos para empresas, entes governamentais etc."] },
      { letter: "n", signature: ["contribuicoes", "projetos", "opensource"], activity: ["ext_opensource", "Contribuições em projetos open source"] },
    ],
  },
  {
    id: "ensino",
    label: "Atividades de ensino",
    header: /atividades de ensino/,
    groups: [
      { letter: "a", signature: ["monitoria", "academica"], activity: ["ens_monitoria", "Monitoria acadêmica"] },
      { letter: "b", signature: ["aprovacao", "disciplinas", "optativas", "ufra"], activity: ["ens_optativa_ufra", "Aprovação em disciplinas optativas na própria UFRA"] },
      { letter: "c", signature: ["aprovacao", "disciplinas", "optativas", "ifes"], activity: ["ens_optativa_outra_ifes", "Aprovação em disciplinas optativas em outras IFES"] },
      { letter: "d", signature: ["participacao", "grupo", "estudos", "cadastrados"], activity: ["ens_grupo_estudos", "Participação em grupo de estudos cadastrados"] },
      { letter: "e", signature: ["participacao", "cursos", "idiomas"], activity: ["ens_idiomas", "Participação em cursos de idiomas"] },
      { letter: "f", signature: ["aprovacao", "exame", "proficiencia", "lingua", "estrangeira"], activity: ["ens_proficiencia", "Aprovação em exame de proficiência em língua estrangeira"] },
      { letter: "g", signature: ["carga", "horaria", "excedente", "disciplina", "eletiva"], activity: ["ens_eletiva_excedente", "Carga horária excedente de disciplina eletiva de 45h (além das 30h computadas como Eletiva I/II)"] },
    ],
  },
  {
    id: "administrativas",
    label: "Atividades administrativas",
    header: /atividades administrativas/,
    groups: [
      { letter: "a", signature: ["membro", "conselhos", "superiores"], activity: ["adm_conselhos_superiores", "Membro de conselhos superiores"] },
      { letter: "b", signature: ["apoio", "coordenacao", "curso"], activity: ["adm_apoio_coordenacao", "Apoio à coordenação de curso"] },
      { letter: "c", signature: ["membro", "colegiado", "campus"], activity: ["adm_colegiado_campus", "Membro de colegiado de campus"] },
      { letter: "d", signature: ["representante", "turma"], activity: ["adm_representante_turma", "Representante de turma"] },
      { letter: "e", signature: ["vice", "representante", "turma"], activity: ["adm_vice_representante_turma", "Vice-representante de turma"] },
    ],
  },
];

/**
 * Lê o Quadro 12 da tabela da UFRA a partir do PDF enviado pelo usuário.
 * Os tetos por categoria e por atividade são sempre extraídos do próprio PDF;
 * os IDs e os nomes funcionam apenas como identificadores do formato conhecido.
 * Não há fallback silencioso para o catálogo antigo.
 */
export function construirCatalogoDaTabela(textoTabela, nomeArquivo = "tabela-carga-horaria.pdf") {
  const text = String(textoTabela ?? "").replace(/\f/g, "\n");
  if (normalize(text).length < 80) {
    throw new Error("Não foi possível ler o texto da tabela enviada. Envie um PDF com texto selecionável ou aplique OCR antes de enviar.");
  }

  const lines = text.split(/\r?\n/).map(cleanLine).filter(Boolean);
  const categoryMaxima = {};
  const groups = new Map();
  let activeCategory = null;
  let activeGroup = null;

  for (const line of lines) {
    const normalized = normalize(line);
    const header = categoryDefinitions.find((candidate) => candidate.header.test(normalized));
    if (header) {
      activeCategory = header.id;
      activeGroup = null;
      const max = parseCategoryMaximum(line);
      if (max !== null) categoryMaxima[header.id] = max;
      continue;
    }

    // Removemos caracteres invisíveis antes de reconhecer marcadores como "j)".
    const row = line.match(/^([a-z])\)\s*(.*)$/i);
    if (row && activeCategory) {
      const key = `${activeCategory}:${row[1].toLowerCase()}`;
      activeGroup = { category: activeCategory, letter: row[1].toLowerCase(), lines: [row[2]] };
      groups.set(key, activeGroup);
      continue;
    }

    if (activeGroup) activeGroup.lines.push(line);
  }

  const missing = [];
  const hoursById = new Map();

  for (const category of categoryDefinitions) {
    if (categoryMaxima[category.id] === undefined) {
      missing.push(`teto da categoria: ${category.label}`);
    }

    for (const definition of category.groups) {
      const key = `${category.id}:${definition.letter}`;
      const group = groups.get(key);
      if (!group) {
        missing.push(`estrutura da atividade ${key}`);
        continue;
      }

      const groupText = normalize(group.lines.join(" "));
      const signatureIsValid = definition.signature.every((word) => groupText.includes(normalize(word)));
      if (!signatureIsValid) {
        missing.push(`estrutura da atividade ${key}`);
        continue;
      }

      if (definition.entries) {
        for (const [qualifier, id] of definition.entries) {
          const expected = normalize(qualifier);
          const valueLine = group.lines.find((candidate) => {
            const candidateText = normalize(candidate);
            return candidateText === expected || candidateText.startsWith(`${expected} `);
          });
          const hours = valueLine ? terminalNumber(valueLine) : null;
          if (hours === null) missing.push(id);
          else hoursById.set(id, hours);
        }
      } else {
        const hours = terminalNumber(group.lines[0]) ?? lastNumber(group.lines.join(" "));
        if (hours === null) missing.push(definition.activity[0]);
        else hoursById.set(definition.activity[0], hours);
      }
    }
  }

  const expectedActivities = categoryDefinitions.flatMap((category) => category.groups.flatMap((group) =>
    group.entries
      ? group.entries.map(([, id, label]) => ({ id, label }))
      : [{ id: group.activity[0], label: group.activity[1] }]
  ));

  for (const activity of expectedActivities) {
    if (!hoursById.has(activity.id)) missing.push(activity.id);
  }

  if (missing.length) {
    const activityLabels = new Map(expectedActivities.map((activity) => [activity.id, `limite de "${activity.label}"`]));
    const describeMissing = (item) => {
      const groupMatch = item.match(/^estrutura da atividade ([a-z_]+):([a-z])$/);
      if (groupMatch) {
        const category = categoryDefinitions.find((candidate) => candidate.id === groupMatch[1]);
        const definition = category?.groups.find((candidate) => candidate.letter === groupMatch[2]);
        const activityName = definition?.entries
          ? definition.entries.map((entry) => entry[2]).join(" / ")
          : definition?.activity?.[1];
        return category && activityName
          ? `grupo ${category.label}: ${activityName}`
          : item;
      }
      return activityLabels.get(item) || item;
    };
    const uniqueMissing = [...new Set(missing)].map(describeMissing);
    throw new Error(
      `Não consegui identificar todos os limites da tabela enviada. Itens não reconhecidos: ${uniqueMissing.slice(0, 8).join("; ")}${uniqueMissing.length > 8 ? "; e outros itens" : ""}. Confira se o PDF contém o Quadro 12 completo, com Pesquisa, Extensão, Ensino e Atividades Administrativas.`
    );
  }

  const filenameYear = String(nomeArquivo).match(/20\d{2}/)?.[0];
  const textYear = String(text).match(/(?:ppc|quadro|carga horaria)[^\n]{0,70}(20\d{2})/i)?.[1];
  const year = textYear || filenameYear || "não identificado";
  const categories = categoryDefinitions.map((category) => ({
    id: category.id,
    label: category.label,
    maxTotal: categoryMaxima[category.id],
    activities: category.groups.flatMap((group) => group.entries
      ? group.entries.map(([, id, label]) => ({ id, label, maxHours: hoursById.get(id) }))
      : [{ id: group.activity[0], label: group.activity[1], maxHours: hoursById.get(group.activity[0]) }]
    ),
  }));

  return {
    source: `Tabela enviada pelo usuário: ${pathSafeName(nomeArquivo)}`,
    version: 3,
    referenceYear: year,
    selectedFromUpload: true,
    categories,
  };
}

function pathSafeName(value) {
  return String(value || "tabela-carga-horaria.pdf").replace(/[\\/\r\n]/g, "_").slice(0, 160);
}
