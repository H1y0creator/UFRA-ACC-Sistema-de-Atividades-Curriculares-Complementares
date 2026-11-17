import { useRef, useState } from "react";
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

function Home() {
  const [student, setStudent] = useState(emptyStudent);
  const [pdf, setPdf] = useState(null);
  const [hoursTablePdf, setHoursTablePdf] = useState(null);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const fileInputRef = useRef(null);
  const tableInputRef = useRef(null);

  function updateStudent(field, value) {
    setStudent((previous) => ({ ...previous, [field]: value }));
  }

  function selectPdf(file, target = "comprovantes") {
    setFeedback(null);
    if (!file) return;
    const isTable = target === "tabela";
    const setFile = isTable ? setHoursTablePdf : setPdf;
    const inputRef = isTable ? tableInputRef : fileInputRef;
    const maxSize = isTable ? 15 * 1024 * 1024 : 50 * 1024 * 1024;
    const fieldLabel = isTable ? "tabela de carga horária" : "comprovantes";

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setFile(null);
      setFeedback({ type: "error", message: `Selecione um arquivo PDF para a ${fieldLabel}.` });
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    if (file.size > maxSize) {
      setFile(null);
      setFeedback({ type: "error", message: isTable ? "A tabela de carga horária ultrapassa o limite de 15 MB." : "O PDF de comprovantes ultrapassa o limite de 50 MB." });
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    setFile(file);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFeedback(null);
    if (!student.nome.trim() || !student.matricula.trim() || !student.email.trim() || !student.ano_ingresso || !student.polo || !student.periodo_letivo) {
      setFeedback({ type: "error", message: "Preencha todos os campos obrigatórios dos dados do discente." });
      return;
    }
    if (!hoursTablePdf) {
      setFeedback({ type: "error", message: "Envie a tabela de carga horária em PDF correspondente ao PPC/ano aplicável ao discente." });
      return;
    }
    if (!pdf) {
      setFeedback({ type: "error", message: "Envie o PDF consolidado com os comprovantes." });
      return;
    }
    if (!/^\d{4}\.[12]$/.test(String(student.periodo_letivo).trim())) {
      setFeedback({ type: "error", message: "Informe o período letivo no formato AAAA.1 ou AAAA.2, por exemplo 2025.2." });
      return;
    }

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append("student", JSON.stringify(student));
      formData.append("tabelaHorasPdf", hoursTablePdf);
      formData.append("comprovantesPdf", pdf);
      const response = await api.post("/documento", formData, { responseType: "blob" });
      const blob = new Blob([response.data], { type: response.headers["content-type"] || "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
      if (!blob.size) throw new Error("O servidor retornou um documento vazio.");
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `formulario-acc-${student.matricula.replace(/[^a-zA-Z0-9-]/g, "") || "ufra"}.docx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      setFeedback({ type: "success", message: "Documento gerado e baixado. Revise as atividades identificadas pela IA e a carga horária antes de entregar à UFRA." });
    } catch (error) {
      let message = error.message || "Não foi possível gerar o formulário.";
      if (error.response?.data instanceof Blob) {
        try {
          const responseText = await error.response.data.text();
          const payload = JSON.parse(responseText);
          message = payload.message || payload.erro || payload.error || message;
        } catch { /* mantém a mensagem padrão */ }
      } else if (error.response?.data?.message) {
        message = error.response.data.message;
      }
      setFeedback({ type: "error", message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <MainLayout>
      <div className="page-intro">
        <p>Consolide todos os seus certificados em <strong>um único arquivo PDF</strong> antes de enviar. Documentos soltos não serão aceitos.</p>
      </div>

      {feedback && <div className={`feedback feedback-${feedback.type}`} role="status">{feedback.message}</div>}

      <form onSubmit={handleSubmit} className="form-stack">
        <section className="panel" aria-labelledby="student-title">
          <div className="section-heading"><span className="heading-mark" /><h2 id="student-title">Dados do Discente</h2></div>
          <div className="form-grid">
            <Field label="Nome completo" required>
              <input autoComplete="name" value={student.nome} onChange={(e) => updateStudent("nome", e.target.value)} placeholder="Seu nome completo" required />
            </Field>
            <Field label="Matrícula" required>
              <input autoComplete="off" value={student.matricula} onChange={(e) => updateStudent("matricula", e.target.value)} placeholder="Número da matrícula" required />
            </Field>
            <Field label="E-mail" required>
              <input type="email" autoComplete="email" value={student.email} onChange={(e) => updateStudent("email", e.target.value)} placeholder="seu@email.com" required />
            </Field>
            <Field label="Ano de ingresso (turma)" required>
              <input type="number" min="1980" max={new Date().getFullYear()} value={student.ano_ingresso} onChange={(e) => updateStudent("ano_ingresso", e.target.value)} placeholder="Ex.: 2022" required />
            </Field>
            <Field label="Polo / Campus" required>
              <select value={student.polo} onChange={(e) => updateStudent("polo", e.target.value)} required>
                <option value="">Selecione o polo/campus</option>
                {campusOptions.map((campus) => <option key={campus} value={campus}>{campus}</option>)}
              </select>
            </Field>
            <Field label="Período letivo" required hint="Formato: AAAA.1 ou AAAA.2">
              <input inputMode="numeric" pattern="[0-9]{4}\.[12]" maxLength={6} value={student.periodo_letivo} onChange={(e) => updateStudent("periodo_letivo", e.target.value)} placeholder="Ex.: 2025.2" required />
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
        </section>

        <section className="panel" aria-labelledby="table-title">
          <div className="section-heading"><span className="heading-mark" /><h2 id="table-title">Tabela de carga horária por PPC/ano</h2></div>
          <p className="panel-description">Envie o Quadro 12 completo da tabela de atividades complementares aplicável ao seu curso. O sistema extrai os limites por atividade e os tetos por categoria diretamente do PDF enviado, sem reutilizar valores de outra edição.</p>
          <input ref={tableInputRef} id="table-upload" className="visually-hidden-file" type="file" accept="application/pdf,.pdf" onChange={(e) => selectPdf(e.target.files?.[0], "tabela")} />
          <label
            htmlFor="table-upload"
            className={`upload-drop${hoursTablePdf ? " upload-drop-selected" : ""}`}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); selectPdf(event.dataTransfer.files?.[0], "tabela"); }}
          >
            <span className="upload-icon" aria-hidden="true">↑</span>
            <strong>{hoursTablePdf ? hoursTablePdf.name : "Clique ou arraste a tabela de carga horária em PDF"}</strong>
            <span>{hoursTablePdf ? `${(hoursTablePdf.size / (1024 * 1024)).toFixed(2)} MB • tabela selecionada` : "PDF com texto selecionável • máximo 15 MB • até 10 páginas"}</span>
          </label>
          {hoursTablePdf && <button type="button" className="text-button" onClick={() => { setHoursTablePdf(null); if (tableInputRef.current) tableInputRef.current.value = ""; }}>Remover tabela</button>}
          <div className="processing-note">
            <span className="info-dot" aria-hidden="true">i</span>
            <p><strong>Importante:</strong> envie o quadro completo com Pesquisa, Extensão, Ensino e Atividades Administrativas. O PDF precisa ter texto selecionável; digitalizações sem OCR não podem ser interpretadas com segurança. O leitor reconhece as 44 atividades do Quadro 12, inclusive linhas quebradas, e valida os valores extraídos antes de calcular as horas.</p>
          </div>
        </section>

        <section className="panel" aria-labelledby="file-title">
          <div className="section-heading"><span className="heading-mark" /><h2 id="file-title">Comprovantes das atividades</h2></div>
          <p className="panel-description">Junte todos os certificados e comprovantes em um único PDF, mantendo cada documento legível. A IA identificará as atividades e o sistema calculará as horas de acordo com a tabela enviada acima.</p>
          <input ref={fileInputRef} id="pdf-upload" className="visually-hidden-file" type="file" accept="application/pdf,.pdf" onChange={(e) => selectPdf(e.target.files?.[0], "comprovantes")} />
          <label
            htmlFor="pdf-upload"
            className={`upload-drop${pdf ? " upload-drop-selected" : ""}`}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); selectPdf(event.dataTransfer.files?.[0], "comprovantes"); }}
          >
            <span className="upload-icon" aria-hidden="true">↑</span>
            <strong>{pdf ? pdf.name : "Clique ou arraste o PDF consolidado das ACCs"}</strong>
            <span>{pdf ? `${(pdf.size / (1024 * 1024)).toFixed(2)} MB • comprovantes selecionados` : "PDF • máximo 50 MB • até 30 páginas por envio"}</span>
          </label>
          {pdf && <button type="button" className="text-button" onClick={() => { setPdf(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}>Remover comprovantes</button>}
          <div className="processing-note">
            <span className="info-dot" aria-hidden="true">i</span>
            <p><strong>Como funciona:</strong> primeiro o sistema lê os limites máximos por atividade e os tetos de Pesquisa (80h), Extensão (80h), Ensino (80h) e Administrativas (50h) no PDF da tabela. Depois, identifica as atividades nos comprovantes e, quando a duração estiver legível, usa as horas comprovadas até o máximo permitido para aquela atividade. Quando não identificar a duração, aplica o teto como referência e marca o item para revisão. Revise as classificações e os totais antes da entrega; a geração não substitui a validação oficial da UFRA.</p>
          </div>
        </section>

        <div className="submit-panel">
          <div><strong>Pronto para gerar?</strong><p>O sistema vai analisar a tabela de carga horária e os comprovantes e baixar o formulário DOCX preenchido. Limite de 30 páginas de comprovantes e 50 atividades por envio.</p></div>
          <button type="submit" className="button button-primary submit-button" disabled={loading || !pdf || !hoursTablePdf}>
            {loading ? <><span className="spinner" /> Analisando comprovantes...</> : <>Analisar e gerar formulário <span aria-hidden="true">→</span></>}
          </button>
        </div>
      </form>
    </MainLayout>
  );
}

export default Home;
