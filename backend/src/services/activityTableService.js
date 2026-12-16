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

/** Sanitiza o nome do PDF de referência incluído no catálogo. */
function pathSafeName(value) {
  return String(value || "tabela-carga-horaria.pdf").replace(/[\\/\r\n]/g, "_").slice(0, 160);
}


const qualifierPatterns = [
  { id: "regional", label: "Regional", pattern: /^regional\b/ },
  { id: "nacional", label: "Nacional", pattern: /^nacion(?:al|ais)\b/ },
  { id: "internacional", label: "Internacional", pattern: /^internacion(?:al|ais)\b/ },
  { id: "resumos_simples", label: "Resumos simples", pattern: /^resumos simples\b/ },
  { id: "resumos_expandidos", label: "Resumos expandidos", pattern: /^resumos expandidos\b/ },
  { id: "artigos_completos", label: "Artigos completos", pattern: /^artigos completos\b/ },
];

function slugify(value) {
  return normalize(value).replace(/\s+/g, "_").replace(/^_+|_+$/g, "").slice(0, 70) || "atividade";
}

function lineQualifier(line) {
  const normalized = normalize(line);
  return qualifierPatterns.find((qualifier) => qualifier.pattern.test(normalized)) || null;
}

function stripTrailingHours(line) {
  return cleanLine(line)
    .replace(/\s+\d+(?:[.,]\d+)?\s*(?:h(?:oras?)?)?\s*[.;:]?$/i, "")
    .trim();
}

function groupDescription(lines) {
  const parts = lines
    .filter((line) => !lineQualifier(line))
    .map(stripTrailingHours)
    .filter(Boolean);
  return cleanLine(parts.join(" ")).replace(/[.;:,]+$/g, "").trim();
}

function findHoursForQualifier(lines, qualifierText) {
  const expected = normalize(qualifierText);
  const line = lines.find((candidate) => {
    const normalized = normalize(candidate);
    return normalized === expected || normalized.startsWith(`${expected} `);
  });
  return line ? terminalNumber(line) : null;
}

function createDynamicId(categoryId, letter, qualifierId, label) {
  return `${categoryId}_${letter}_${qualifierId || slugify(label)}`;
}

/**
 * Interpreta as linhas do Quadro de Atividades Complementares da tabela
 * armazenada para o ano de ingresso. A numeração identifica os blocos, mas
 * os IDs conhecidos são associados pelo conteúdo, nunca apenas pela letra.
 * Descrições novas recebem IDs dinâmicos a partir do texto do próprio PDF.
 */
export function construirCatalogoDaTabela(textoTabela, nomeArquivo = "tabela-carga-horaria.pdf") {
  const text = String(textoTabela ?? "")
    .replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, "")
    .replace(/\u00A0/g, " ")
    .replace(/\f/g, "\n");

  if (normalize(text).length < 80) {
    throw new Error("Não foi possível ler o texto da tabela cadastrada. Confira se o PDF possui texto selecionável ou aplique OCR antes de cadastrá-lo.");
  }

  const lines = text.split(/\r?\n/).map(cleanLine).filter(Boolean);
  const categoryMaxima = {};
  const categoryGroups = new Map(categoryDefinitions.map((category) => [category.id, []]));
  let activeCategory = null;
  let activeGroup = null;

  for (const line of lines) {
    const normalized = normalize(line);
    const header = categoryDefinitions.find((candidate) => candidate.header.test(normalized));
    if (header) {
      activeCategory = header.id;
      activeGroup = null;
      const maximum = parseCategoryMaximum(line);
      if (maximum !== null) categoryMaxima[header.id] = maximum;
      continue;
    }

    const row = line.match(/^([a-z])\)\s*(.*)$/i);
    if (row && activeCategory) {
      activeGroup = {
        category: activeCategory,
        letter: row[1].toLowerCase(),
        lines: [cleanLine(row[2])],
      };
      categoryGroups.get(activeCategory).push(activeGroup);
      continue;
    }

    if (activeCategory && activeGroup) activeGroup.lines.push(line);
    else if (activeCategory && categoryMaxima[activeCategory] === undefined) {
      const maximum = parseCategoryMaximum(line);
      if (maximum !== null) categoryMaxima[activeCategory] = maximum;
    }
  }

  const missing = [];
  const categories = [];

  for (const category of categoryDefinitions) {
    const categoryMaximum = categoryMaxima[category.id];
    if (categoryMaximum === undefined) missing.push(`teto da categoria: ${category.label}`);

    const groups = categoryGroups.get(category.id) || [];
    if (!groups.length) missing.push(`nenhuma atividade encontrada em ${category.label}`);

    const activities = [];

    for (const group of groups) {
      const description = groupDescription(group.lines);
      // Resolve IDs estáveis pelo conteúdo da atividade, e não pela letra da linha.
      // Isso evita classificar uma atividade errada quando uma edição do PPC
      // insere, remove ou reordena itens (a), b), c)...).
      const normalizedDescriptionWords = new Set(normalize(description).split(/\s+/).filter(Boolean));
      const definition = [...category.groups]
        .filter((candidate) => candidate.signature?.length && candidate.signature.every((term) => {
          const normalizedTerm = normalize(term).replace(/\s+/g, "");
          if (normalizedDescriptionWords.has(normalizedTerm)) return true;
          // Algumas edições escrevem "open source" separado e outras "opensource".
          return normalizedTerm === "opensource"
            && normalizedDescriptionWords.has("open")
            && normalizedDescriptionWords.has("source");
        }))
        .sort((a, b) => b.signature.length - a.signature.length)[0];
      const activityName = description || definition?.activity?.[1] || `Atividade ${group.letter.toUpperCase()}`;

      if (definition?.entries) {
        const presentEntries = definition.entries.filter(([qualifier]) =>
          group.lines.some((line) => {
            const normalizedLine = normalize(line);
            const expected = normalize(qualifier);
            return normalizedLine === expected || normalizedLine.startsWith(`${expected} `);
          }),
        );

        if (presentEntries.length) {
          for (const [qualifier, id, knownLabel] of presentEntries) {
            const hours = findHoursForQualifier(group.lines, qualifier);
            if (hours === null) {
              missing.push(`limite da atividade ${activityName} — ${qualifier}`);
              continue;
            }
            activities.push({
              id,
              label: `${activityName} — ${knownLabel.split("—").pop().trim() || qualifier}`,
              maxHours: hours,
            });
          }
          continue;
        }
        // Se uma edição posterior transformar uma atividade subdividida em
        // uma atividade simples, aceite o limite direto lido da própria linha.
      }

      const discoveredQualifiers = group.lines
        .map((line) => ({ line, qualifier: lineQualifier(line), hours: terminalNumber(line) }))
        .filter((item) => item.qualifier && item.hours !== null);

      if (!definition?.activity && discoveredQualifiers.length >= 2) {
        for (const item of discoveredQualifiers) {
          activities.push({
            id: createDynamicId(category.id, group.letter, item.qualifier.id, activityName),
            label: `${activityName} — ${item.qualifier.label}`,
            maxHours: item.hours,
          });
        }
        continue;
      }

      const hours = group.lines.map(terminalNumber).find((value) => value !== null && value !== undefined);
      if (hours === undefined) {
        missing.push(`limite da atividade ${activityName}`);
        continue;
      }
      activities.push({
        id: definition?.activity?.[0] || createDynamicId(category.id, group.letter, null, activityName),
        label: activityName,
        maxHours: hours,
      });
    }

    categories.push({
      id: category.id,
      label: category.label,
      maxTotal: categoryMaximum,
      activities,
    });
  }

  const normalizedActivities = categories.flatMap((category) => category.activities);
  if (!normalizedActivities.length) missing.push("nenhuma atividade com limite legível");

  // Não exigir uma lista fixa de 44 IDs permite que versões posteriores do PPC
  // adicionem, removam ou renomeiem atividades sem alterar o código do leitor.
  const duplicateIds = normalizedActivities
    .map((activity) => activity.id)
    .filter((id, index, all) => all.indexOf(id) !== index);
  if (duplicateIds.length) missing.push(`IDs duplicados na tabela: ${[...new Set(duplicateIds)].join(", ")}`);

  if (missing.length) {
    const uniqueMissing = [...new Set(missing)];
    throw new Error(
      `Não consegui interpretar todos os limites da tabela cadastrada (${uniqueMissing.slice(0, 8).join("; ")}${uniqueMissing.length > 8 ? "; e outros itens" : ""}). Confira se o PDF contém o quadro completo, os valores máximos por atividade e os tetos das quatro categorias.`,
    );
  }

  const filenameYear = String(nomeArquivo).match(/20\d{2}/)?.[0];
  const textYear = String(text).match(/(?:ppc|quadro|carga horaria)[^\n]{0,70}(20\d{2})/i)?.[1];
  const year = filenameYear || textYear || "não identificado";

  return {
    source: `Tabela cadastrada para a turma ${year}: ${pathSafeName(nomeArquivo)}`,
    version: 4,
    referenceYear: year,
    selectedFromRepository: true,
    categories,
  };
}
