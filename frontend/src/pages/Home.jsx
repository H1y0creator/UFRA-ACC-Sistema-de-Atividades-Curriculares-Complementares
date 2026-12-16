import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import MainLayout from "../layout/MainLayout";
import api from "../services/api";

const emptyStudent = {
  nome: "",
  matricula: "",
  email: "",
  ano_ingresso: "",
  polo: "",
  periodo_letivo: "",
  data_nascimento: "",
  telefone: "",
  rg: "",
  cpf: "",
};

const campusOptions = [
  "Campus Belém",
  "Campus Capanema",
  "Campus Capitão-Poço",
  "Campus Paragominas",
  "Campus Parauapebas",
  "Campus Tomé-Açu",
];

function Field({ label, required = false, hint, children }) {
  return (
    <label className="field">
      <span className="field-label">{label}{required && <b className="required"> *</b>}</span>
      {children}
      {hint && <small className="field-hint">{hint}</small>}
    </label>
  );
}

function parsePositiveNumber(value) {
  if (value === "" || value === null || value === undefined) return null;
  const parsed = Number(String(value).replace(",", "."));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function makePreview(activities, categories) {
  const typeMap = new Map();
  (categories || []).forEach((category) => {
    (category.activities || []).forEach((type) => typeMap.set(type.id, {
      ...type,
      categoryId: category.id,
      categoryLabel: category.label,
      categoryMax: Number(category.maxTotal),
    }));
  });
  const totals = {};
  return activities.map((activity) => {
    const type = typeMap.get(activity.tipo_id);
    if (!type) return { ...activity, previewHours: null };
    const certified = parsePositiveNumber(activity.horas_comprovadas);
    let eligible = certified === null ? Number(type.maxHours) : Math.min(certified, Number(type.maxHours));
    if (type.minCertifiedHours !== undefined && (certified === null || certified < Number(type.minCertifiedHours))) eligible = 0;
    const already = totals[type.categoryId] || 0;
    const remaining = Math.max(0, type.categoryMax - already);
    const previewHours = Math.min(eligible, remaining);
    totals[type.categoryId] = already + previewHours;
    return { ...activity, previewHours, limite_atividade: Number(type.maxHours), categoria: type.categoryLabel };
  });
}

function Home() {
  const [student, setStudent] = useState(emptyStudent);
  const [pdf, setPdf] = useState(null);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [checkingTable, setCheckingTable] = useState(false);
  const [tableStatus, setTableStatus] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [activities, setActivities] = useState([]);
  const fileInputRef = useRef(null);

  const previewActivities = useMemo(
    () => makePreview(activities, analysisResult?.categorias || []),
    [activities, analysisResult],
  );

  function updateStudent(field, value) {
    setFeedback(null);
    if (field === "matricula") {
      const digits = String(value ?? "").replace(/\D/g, "");
      const admissionYear = digits.slice(0, 4);
      setStudent((previous) => ({
        ...previous,
        matricula: digits,
        ano_ingresso: /^20\d{2}$/.test(admissionYear) ? admissionYear : "",
      }));
    } else {
      setStudent((previous) => ({ ...previous, [field]: value }));
    }
    if (step === 2 && analysisResult) {
      setAnalysisResult(null);
      setActivities([]);
    }
  }

  useEffect(() => {
    const year = String(student.ano_ingresso || "").trim();
    let active = true;
    if (!/^20\d{2}$/.test(year)) {
      setTableStatus(null);
      setCheckingTable(false);
      return () => { active = false; };
    }
    setCheckingTable(true);
    setTableStatus(null);
    api.get(`/tabelas-horas/${year}`)
      .then(({ data }) => { if (active) setTableStatus(data); })
      .catch((error) => {
        if (!active) return;
        setTableStatus({
          ano_ingresso: year,
          disponivel: false,
          mensagem: error.response?.data?.message || "Não foi possível consultar a tabela desta turma. Verifique a conexão com o servidor.",
        });
      })
      .finally(() => { if (active) setCheckingTable(false); });
    return () => { active = false; };
  }, [student.ano_ingresso]);

  function validateStudent() {
    if (!student.nome.trim() || !student.matricula.trim() || !student.email.trim() || !student.polo || !student.periodo_letivo) {
      return "Preencha todos os campos obrigatórios dos dados do discente.";
    }
    const admissionYear = student.matricula.replace(/\D/g, "").slice(0, 4);
    if (!/^20\d{2}$/.test(admissionYear)) return "A matrícula precisa começar com um ano válido de quatro dígitos, por exemplo 2023.";
    if (student.ano_ingresso !== admissionYear) return "O ano de ingresso não corresponde aos quatro primeiros dígitos da matrícula.";
    if (!/^\d{4}\.[12]$/.test(String(student.periodo_letivo).trim())) return "Informe o período letivo no formato AAAA.1 ou AAAA.2, por exemplo 2026.2.";
    return null;
  }

  function handleContinue(event) {
    event.preventDefault();
    setFeedback(null);
    const error = validateStudent();
    if (error) return setFeedback({ type: "error", message: error });
    if (checkingTable) return setFeedback({ type: "error", message: "Aguarde enquanto verificamos a tabela de carga horária da sua turma." });
    if (!tableStatus?.disponivel) {
      return setFeedback({ type: "error", message: tableStatus?.mensagem || `Não existe uma tabela cadastrada para a turma ${student.ano_ingresso}.` });
    }
    setStep(2);
  }

  function selectProofPdf(file) {
    setFeedback(null);
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setPdf(null);
      setFeedback({ type: "error", message: "Selecione um arquivo PDF para os comprovantes." });
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setPdf(null);
      setFeedback({ type: "error", message: "O PDF de comprovantes ultrapassa o limite de 50 MB." });
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setPdf(file);
    setAnalysisResult(null);
    setActivities([]);
  }

  async function handleAnalyze(event) {
    event.preventDefault();
    setFeedback(null);
    const validationError = validateStudent();
    if (validationError) return setFeedback({ type: "error", message: validationError });
    if (!tableStatus?.disponivel || checkingTable) return setFeedback({ type: "error", message: "A tabela correspondente à sua turma não está disponível." });
    if (!pdf) return setFeedback({ type: "error", message: "Envie o PDF consolidado com os comprovantes." });

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append("student", JSON.stringify(student));
      formData.append("comprovantesPdf", pdf);
      const { data } = await api.post("/documento/analisar", formData, { timeout: 300000 });
      if (!Array.isArray(data.atividades) || !Array.isArray(data.categorias)) {
        throw new Error("A análise retornou um formato inesperado. Confira o workflow de análise no n8n.");
      }
      setAnalysisResult(data);
      setActivities(data.atividades.map((activity, index) => ({ ...activity, id: activity.id || `acc-${index + 1}` })));
      setStep(3);
      setFeedback({
        type: data.atividades.length ? "success" : "error",
        message: data.aviso || (data.atividades.length ? "Análise concluída. Confira e corrija as informações antes de gerar o documento." : "Nenhuma atividade foi identificada automaticamente. Você pode adicionar as atividades manualmente."),
      });
    } catch (error) {
      setFeedback({ type: "error", message: error.response?.data?.message || error.message || "Não foi possível analisar os comprovantes." });
    } finally {
      setLoading(false);
    }
  }

  function updateActivity(index, field, value) {
    setActivities((previous) => previous.map((activity, itemIndex) => itemIndex === index
      ? { ...activity, [field]: value }
      : activity));
  }

  function changeActivityType(index, typeId) {
    const categories = analysisResult?.categorias || [];
    const category = categories.find((item) => item.activities?.some((activity) => activity.id === typeId));
    const type = category?.activities?.find((activity) => activity.id === typeId);
    setActivities((previous) => previous.map((activity, itemIndex) => {
      if (itemIndex !== index) return activity;
      const shouldReplaceName = !activity.nome_atividade || activity.nome_atividade === activity.tipo_atividade;
      return {
        ...activity,
        tipo_id: type?.id || "",
        categoria_id: category?.id || "",
        categoria: category?.label || "Não classificada",
        tipo_atividade: type?.label || "Selecione uma atividade da tabela",
        nome_atividade: shouldReplaceName ? (type?.label || "") : activity.nome_atividade,
        limite_atividade: type?.maxHours ?? null,
        minimo_horas_comprovadas: type?.minCertifiedHours ?? null,
      };
    }));
  }

  function addManualActivity() {
    setActivities((previous) => [...previous, {
      id: `manual-${Date.now()}-${previous.length}`,
      tipo_id: "",
      categoria_id: "",
      categoria: "Não classificada",
      tipo_atividade: "Selecione uma atividade da tabela",
      nome_atividade: "",
      instituicao: "",
      periodo_data: "",
      horas_comprovadas: "",
      pagina_comprovante: "1",
      confianca_ia: "baixa",
      observacoes_ia: "Linha adicionada manualmente pelo discente.",
      limite_atividade: null,
    }]);
  }

  function validateActivities() {
    if (!activities.length) return "Não há atividades para confirmar. Adicione pelo menos uma linha.";
    const pageCount = Number(analysisResult?.quantidade_paginas || 0);
    for (let index = 0; index < activities.length; index += 1) {
      const activity = activities[index];
      if (!activity.tipo_id) return `Atividade ${index + 1}: selecione a categoria/atividade correspondente à tabela.`;
      if (!String(activity.nome_atividade || "").trim()) return `Atividade ${index + 1}: informe a descrição da atividade.`;
      const page = Number(activity.pagina_comprovante);
      if (!Number.isInteger(page) || page < 1 || page > pageCount) return `Atividade ${index + 1}: informe uma página válida entre 1 e ${pageCount}.`;
      const hours = parsePositiveNumber(activity.horas_comprovadas);
      if (activity.horas_comprovadas !== "" && hours === null) return `Atividade ${index + 1}: informe uma quantidade de horas válida.`;
    }
    return null;
  }

  async function handleConfirmAndGenerate(event) {
    event.preventDefault();
    setFeedback(null);
    const studentError = validateStudent();
    if (studentError) return setFeedback({ type: "error", message: studentError });
    const activityError = validateActivities();
    if (activityError) return setFeedback({ type: "error", message: activityError });
    if (!pdf) return setFeedback({ type: "error", message: "O PDF original dos comprovantes não está mais selecionado. Volte e anexe o arquivo novamente." });

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append("student", JSON.stringify(student));
      formData.append("atividades", JSON.stringify(activities.map((activity) => ({ ...activity, confirmado_pelo_discente: true }))));
      formData.append("comprovantesPdf", pdf);
      const response = await api.post("/documento/gerar-revisado", formData, {
        responseType: "blob",
        timeout: 300000,
      });
      const blob = new Blob([response.data], {
        type: response.headers["content-type"] || "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      });
      if (!blob.size) throw new Error("O servidor retornou um documento vazio.");
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `formulario-acc-${student.matricula.replace(/[^a-zA-Z0-9-]/g, "") || "ufra"}.docx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      setFeedback({ type: "success", message: "Informações confirmadas. O documento DOCX foi gerado e baixado; confira o resultado antes de entregá-lo à UFRA." });
    } catch (error) {
      let message = error.message || "Não foi possível gerar o formulário.";
      if (error.response?.data instanceof Blob) {
        try {
          const payload = JSON.parse(await error.response.data.text());
          message = payload.message || payload.erro || payload.error || message;
        } catch { /* Mantém a mensagem original. */ }
      } else if (error.response?.data?.message) {
        message = error.response.data.message;
      }
      setFeedback({ type: "error", message });
    } finally {
      setLoading(false);
    }
  }

  function renderStudentFields() {
    return (
      <>
        <div className="form-grid">
          <Field label="Nome completo" required>
            <input autoComplete="name" value={student.nome} onChange={(e) => updateStudent("nome", e.target.value)} placeholder="Seu nome completo" required />
          </Field>
          <Field label="Matrícula" required hint="O ano de ingresso é identificado automaticamente pelos quatro primeiros dígitos.">
            <input inputMode="numeric" autoComplete="off" value={student.matricula} onChange={(e) => updateStudent("matricula", e.target.value)} placeholder="Ex.: 2023011312" required />
          </Field>
          <Field label="E-mail" required>
            <input type="email" autoComplete="email" value={student.email} onChange={(e) => updateStudent("email", e.target.value)} placeholder="seu@email.com" required />
          </Field>
          <Field label="Ano de ingresso (turma)" required hint="Preenchido automaticamente a partir da matrícula.">
            <input type="number" value={student.ano_ingresso} readOnly placeholder="Será preenchido pela matrícula" required />
          </Field>
          <Field label="Polo / Campus" required>
            <select value={student.polo} onChange={(e) => updateStudent("polo", e.target.value)} required>
              <option value="">Selecione o polo/campus</option>
              {campusOptions.map((campus) => <option key={campus} value={campus}>{campus}</option>)}
            </select>
          </Field>
          <Field label="Período letivo" required hint="Formato: AAAA.1 ou AAAA.2">
            <input inputMode="numeric" pattern="[0-9]{4}\.[12]" maxLength={6} value={student.periodo_letivo} onChange={(e) => updateStudent("periodo_letivo", e.target.value)} placeholder="Ex.: 2026.2" required />
          </Field>
        </div>
        <details className="optional-fields">
          <summary>Dados adicionais do modelo oficial (opcional)</summary>
          <div className="form-grid optional-grid">
            <Field label="Data de nascimento"><input type="date" value={student.data_nascimento} onChange={(e) => updateStudent("data_nascimento", e.target.value)} /></Field>
            <Field label="Telefone"><input type="tel" value={student.telefone} onChange={(e) => updateStudent("telefone", e.target.value)} placeholder="(xx) xxxxx-xxxx" /></Field>
            <Field label="RG"><input value={student.rg} onChange={(e) => updateStudent("rg", e.target.value)} /></Field>
            <Field label="CPF"><input value={student.cpf} onChange={(e) => updateStudent("cpf", e.target.value)} /></Field>
          </div>
        </details>
      </>
    );
  }

  function renderActivityTable() {
    const categories = analysisResult?.categorias || [];
    return (
      <div className="activity-review-wrap">
        <div className="activity-review-scroll">
          <table className="activity-review-table">
            <thead>
              <tr>
                <th>Categoria</th>
                <th>Atividade da tabela</th>
                <th>Descrição identificada</th>
                <th>Instituição</th>
                <th>Data / período</th>
                <th>Horas no comprovante</th>
                <th>Página</th>
                <th>Leitura IA</th>
                <th>Limite</th>
                <th>Crédito estimado</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              {previewActivities.map((activity, index) => (
                <Fragment key={activity.id || index}>
                <tr>
                  <td>
                    <span className="review-category">{activity.categoria || "Não classificada"}</span>
                    {activity.confianca_ia === "baixa" && <small className="review-warning">Requer conferência</small>}
                  </td>
                  <td>
                    <select
                      aria-label={`Atividade da tabela da linha ${index + 1}`}
                      value={activity.tipo_id || ""}
                      onChange={(event) => changeActivityType(index, event.target.value)}
                      required
                    >
                      <option value="">Selecione...</option>
                      {categories.map((category) => (
                        <optgroup key={category.id} label={`${category.label} — teto ${category.maxTotal}h`}>
                          {(category.activities || []).map((type) => (
                            <option key={type.id} value={type.id}>{type.label} (máx. {type.maxHours}h)</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </td>
                  <td><input aria-label={`Descrição da atividade ${index + 1}`} value={activity.nome_atividade || ""} onChange={(event) => updateActivity(index, "nome_atividade", event.target.value)} placeholder="Descrição do certificado" /></td>
                  <td><input aria-label={`Instituição da atividade ${index + 1}`} value={activity.instituicao || ""} onChange={(event) => updateActivity(index, "instituicao", event.target.value)} placeholder="Instituição" /></td>
                  <td><input aria-label={`Data ou período da atividade ${index + 1}`} value={activity.periodo_data || ""} onChange={(event) => updateActivity(index, "periodo_data", event.target.value)} placeholder="Data/período" /></td>
                  <td>
                    <input aria-label={`Horas do comprovante da atividade ${index + 1}`} type="number" min="0" step="0.5" value={activity.horas_comprovadas ?? ""} onChange={(event) => updateActivity(index, "horas_comprovadas", event.target.value)} placeholder="Não identificadas" />
                    {(activity.horas_comprovadas === "" || activity.horas_comprovadas === null) && <small className="review-warning">Não identificadas; confira o certificado.</small>}
                  </td>
                  <td><input aria-label={`Página do comprovante da atividade ${index + 1}`} className="page-number-input" type="number" min="1" max={analysisResult?.quantidade_paginas || 30} value={activity.pagina_comprovante || "1"} onChange={(event) => updateActivity(index, "pagina_comprovante", event.target.value)} /></td>
                  <td><span className={`confidence-pill confidence-${activity.confianca_ia || "baixa"}`}>{activity.confianca_ia === "alta" ? "Alta" : activity.confianca_ia === "media" ? "Média" : "Baixa"}</span></td>
                  <td className="number-cell">{activity.limite_atividade ?? "—"}h</td>
                  <td className="number-cell credit-preview">{activity.previewHours === null ? "—" : `${activity.previewHours}h`}</td>
                  <td><button type="button" className="remove-row-button" onClick={() => setActivities((previous) => previous.filter((_, itemIndex) => itemIndex !== index))}>Remover</button></td>
                </tr>
                {activity.observacoes_ia && <tr><td className="activity-inline-note" colSpan={11}>{activity.observacoes_ia}</td></tr>}
                </Fragment>
              ))}
              {activities.length === 0 && (
                <tr><td colSpan={11} className="empty-review-row">Nenhuma atividade foi identificada automaticamente. Use “Adicionar atividade” para cadastrar uma linha manualmente com base no comprovante.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="activity-review-footer">
          <button type="button" className="button button-secondary" onClick={addManualActivity}>+ Adicionar atividade</button>
          <span>{activities.length} atividade(s) • {analysisResult?.quantidade_paginas || 0} página(s) analisada(s)</span>
        </div>
      </div>
    );
  }

  return (
    <MainLayout>
      <div className="acc-navigation">
        <Link to="/" className="acc-back-button">← Voltar ao portal acadêmico</Link>
      </div>
      <div className="portal-welcome acc-welcome">
        <div>
          <span className="eyebrow">ATIVIDADES COMPLEMENTARES CURRICULARES · ACC</span>
          <h2>Envio e análise de certificados</h2>
          <p>Informe seus dados, envie os comprovantes em um único PDF e revise as informações identificadas pela IA antes de gerar o formulário.</p>
        </div>
        <img className="portal-welcome-logo" src="/ufra-logo.png" alt="Brasão da Universidade Federal Rural da Amazônia" />
      </div>

      {feedback && <div className={`feedback feedback-${feedback.type}`} role="status">{feedback.message}</div>}

      <div className="pilot-step-indicator" aria-label={`Etapa ${step} de 3`}>
        <span className={step === 1 ? "pilot-step-active" : step > 1 ? "pilot-step-complete" : ""}>1. Dados do discente</span>
        <span className={step === 2 ? "pilot-step-active" : step > 2 ? "pilot-step-complete" : ""}>2. Envio dos comprovantes</span>
        <span className={step === 3 ? "pilot-step-active" : ""}>3. Revisão das atividades</span>
      </div>

      {step === 1 && (
        <form onSubmit={handleContinue} className="form-stack">
          <section className="panel" aria-labelledby="student-title">
            <div className="section-heading"><span className="heading-mark" /><h2 id="student-title">Dados do Discente</h2></div>
            {renderStudentFields()}
          </section>
          {student.ano_ingresso && (
            <section className="panel table-selection-panel" aria-live="polite">
              <div className="section-heading"><span className="heading-mark" /><h2>Tabela correspondente à sua turma</h2></div>
              {checkingTable ? <p className="table-status table-status-pending">Consultando a tabela cadastrada para {student.ano_ingresso}...</p>
                : tableStatus?.disponivel ? <div className="table-status table-status-ok"><strong>✓ Tabela encontrada: {tableStatus.arquivo}</strong><span>Essa tabela será a referência para a análise dos seus comprovantes.</span></div>
                  : <div className="table-status table-status-error"><strong>Não há tabela cadastrada para a turma {student.ano_ingresso}.</strong><span>{tableStatus?.mensagem || "Entre em contato com o responsável pela aplicação."}</span></div>}
            </section>
          )}
          <div className="submit-panel">
            <div><strong>Próxima etapa: enviar comprovantes</strong><p>Você poderá conferir seus dados novamente antes da análise.</p></div>
            <button type="submit" className="button button-primary submit-button" disabled={checkingTable || !tableStatus?.disponivel}>Continuar <span aria-hidden="true">→</span></button>
          </div>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleAnalyze} className="form-stack">
          <section className="panel" aria-labelledby="student-review-title">
            <div className="section-heading"><span className="heading-mark" /><h2 id="student-review-title">Confira seus dados</h2></div>
            <p className="panel-description">Faça os ajustes necessários antes de analisar os documentos.</p>
            {renderStudentFields()}
          </section>
          <section className="panel" aria-labelledby="table-title">
            <div className="section-heading"><span className="heading-mark" /><h2 id="table-title">Tabela de carga horária selecionada</h2></div>
            {checkingTable ? <p className="table-status table-status-pending">Verificando tabela...</p>
              : tableStatus?.disponivel ? <div className="table-status table-status-ok"><strong>✓ {tableStatus.arquivo}</strong><span>Selecionada pelo ano de ingresso {student.ano_ingresso} da matrícula {student.matricula}.</span></div>
                : <div className="table-status table-status-error"><strong>Tabela não encontrada.</strong><span>Volte e confira a matrícula ou solicite o cadastro do PDF correspondente.</span></div>}
          </section>
          <section className="panel" aria-labelledby="file-title">
            <div className="section-heading"><span className="heading-mark" /><h2 id="file-title">Comprovantes das atividades</h2></div>
            <p className="panel-description">Reúna os certificados e comprovantes em um único PDF. O arquivo será analisado página por página.</p>
            <input ref={fileInputRef} id="pdf-upload" className="visually-hidden-file" type="file" accept="application/pdf,.pdf" onChange={(event) => selectProofPdf(event.target.files?.[0])} />
            <label htmlFor="pdf-upload" className={`upload-drop${pdf ? " upload-drop-selected" : ""}`} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); selectProofPdf(event.dataTransfer.files?.[0]); }}>
              <span className="upload-icon" aria-hidden="true">↑</span>
              <strong>{pdf ? pdf.name : "Clique ou arraste o PDF consolidado das ACCs"}</strong>
              <span>{pdf ? `${(pdf.size / (1024 * 1024)).toFixed(2)} MB • arquivo selecionado` : "PDF • máximo 50 MB • até 30 páginas por envio"}</span>
            </label>
            {pdf && <button type="button" className="text-button" onClick={() => { setPdf(null); setAnalysisResult(null); setActivities([]); if (fileInputRef.current) fileInputRef.current.value = ""; }}>Remover comprovantes</button>}
            <div className="processing-note"><span className="info-dot" aria-hidden="true">i</span><p><strong>Etapa de análise:</strong> a IA vai sugerir a classificação, descrição, instituição, período e carga horária de cada comprovante. Você poderá corrigir tudo na próxima tela. Nenhum DOCX será gerado nesta etapa.</p></div>
          </section>
          <div className="submit-panel">
            <div><strong>Próxima etapa: revisar o que a IA identificou</strong><p>O documento só será gerado depois que você conferir a tabela e confirmar as informações.</p></div>
            <div className="review-actions">
              <button type="button" className="button button-secondary" onClick={() => { setFeedback(null); setStep(1); }} disabled={loading}>← Voltar</button>
              <button type="submit" className="button button-primary submit-button" disabled={loading || checkingTable || !tableStatus?.disponivel || !pdf}>
                {loading ? <><span className="spinner" /> Analisando comprovantes...</> : <>Analisar comprovantes <span aria-hidden="true">→</span></>}
              </button>
            </div>
          </div>
        </form>
      )}

      {step === 3 && (
        <form onSubmit={handleConfirmAndGenerate} className="form-stack">
          <section className="panel student-summary-panel">
            <div className="section-heading"><span className="heading-mark" /><h2>Discente e tabela aplicada</h2></div>
            <div className="student-summary-grid">
              <div><small>Nome</small><strong>{student.nome}</strong></div>
              <div><small>Matrícula</small><strong>{student.matricula}</strong></div>
              <div><small>Ano de ingresso</small><strong>{student.ano_ingresso}</strong></div>
              <div><small>Período letivo</small><strong>{student.periodo_letivo}</strong></div>
              <div><small>Campus</small><strong>{student.polo}</strong></div>
              <div><small>Tabela utilizada</small><strong>{analysisResult?.fonte_tabela || tableStatus?.arquivo}</strong></div>
            </div>
            <button type="button" className="text-button" onClick={() => { setStep(2); setFeedback(null); }}>Voltar e alterar dados ou comprovantes</button>
          </section>

          <section className="panel" aria-labelledby="activities-review-title">
            <div className="section-heading section-heading-between">
              <div className="heading-title"><span className="heading-mark" /><h2 id="activities-review-title">Revise as atividades identificadas</h2></div>
              <span className="count-pill">{activities.length} atividade(s)</span>
            </div>
            <p className="panel-description">Confira cada linha. Você pode alterar a classificação, descrição, instituição, data, horas identificadas e página do comprovante. Se a IA classificou incorretamente, selecione a atividade correta no campo correspondente.</p>
            {activities.some((activity) => activity.confianca_ia !== "alta") && (
              <div className="review-alert"><strong>Algumas leituras precisam de atenção.</strong> Linhas com confiança média ou baixa devem ser comparadas com o certificado original. Você pode corrigir a atividade ou os dados antes de confirmar.</div>
            )}
            {renderActivityTable()}
            <div className="calculation-hint"><span className="info-dot" aria-hidden="true">i</span><span>O limite por atividade e o teto acumulado por categoria são obtidos da tabela oficial da turma. A prévia é estimativa; o backend recalculará as horas ao gerar o DOCX. Quando as horas não forem legíveis, a aplicação sinalizará que o valor precisa de conferência.</span></div>
          </section>

          <div className="submit-panel confirm-review-panel">
            <div><strong>Confirmação das informações</strong><p>Ao confirmar, você declara que revisou os dados extraídos e autoriza o envio das informações corrigidas ao workflow para gerar o documento DOCX.</p></div>
            <div className="review-actions">
              <button type="button" className="button button-secondary" onClick={() => { setStep(2); setFeedback(null); }} disabled={loading}>← Voltar</button>
              <button type="submit" className="button button-primary submit-button" disabled={loading || activities.length === 0}>
                {loading ? <><span className="spinner" /> Gerando documento...</> : <>Confirmar informações e gerar DOCX <span aria-hidden="true">✓</span></>}
              </button>
            </div>
          </div>
        </form>
      )}
    </MainLayout>
  );
}

export default Home;
