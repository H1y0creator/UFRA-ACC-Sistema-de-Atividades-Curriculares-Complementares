import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import MainLayout from "../layout/MainLayout";

const esoDocuments = [
  "Anexo 1 - Requisição de matrícula",
  "Anexo 2 - Plano de trabalho",
  "Anexo 3 - Carta de aceite",
  "Anexo 4 - Termo de compromisso",
  "Anexo 5 - Declaração de carga horária",
  "Anexo 6 - Ficha de frequência",
  "Anexo 7 - Ficha de avaliação do supervisor",
  "Anexo 8 - Modelo de relatório",
  "Anexo 9 - Ofício de entrega de relatório",
  "Anexo 10 - Ficha de avaliação do relatório",
  "Anexo 11 - Parecer do orientador",
  "Anexo 12 - Ata de avaliação",
  "Anexo 13 - Declaração de correção final",
];

function FilePicker({ id, label, file, onChange, required = true, hint }) {
  const inputRef = useRef(null);
  function removeFile() {
    if (inputRef.current) inputRef.current.value = "";
    onChange(null);
  }
  return (
    <div className={`protocol-file ${file ? "has-file" : ""}`}>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="application/pdf,.pdf"
        onChange={(event) => onChange(event.target.files?.[0] || null)}
      />
      <label htmlFor={id} className="protocol-file-label">
        <span className="file-symbol">PDF</span>
        <span className="file-copy">
          <strong>{label}{required && <i> *</i>}</strong>
          <small>{file ? file.name : hint || "Selecione um arquivo PDF"}</small>
        </span>
        <span className="file-action">{file ? "Alterar arquivo" : "Anexar PDF"}</span>
      </label>
      {file && (
        <div className="file-selected">
          <span>✓ Arquivo selecionado · {(file.size / 1024 / 1024).toFixed(2)} MB</span>
          <button type="button" onClick={removeFile}>Remover</button>
        </div>
      )}
    </div>
  );
}

function TextField({ label, value, onChange, placeholder, type = "text", required = true, wide = false }) {
  return (
    <label className={`protocol-field ${wide ? "wide" : ""}`}>
      <span>{label}{required && <i> *</i>}</span>
      <input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder || ""} required={required} />
    </label>
  );
}

function StudentData({ student, setStudent }) {
  const update = (key, value) => setStudent((old) => ({ ...old, [key]: value }));
  return (
    <section className="protocol-section">
      <div className="protocol-section-title">
        <span className="section-icon">01</span>
        <div><h3>Identificação do discente</h3><p>Informe os dados para identificação do protocolo acadêmico.</p></div>
      </div>
      <div className="protocol-grid">
        <TextField label="Nome completo" value={student.nome} onChange={(value) => update("nome", value)} placeholder="Nome completo do aluno" wide />
        <TextField label="Matrícula" value={student.matricula} onChange={(value) => update("matricula", value)} placeholder="Número de matrícula" />
        <TextField label="E-mail institucional" value={student.email} onChange={(value) => update("email", value)} placeholder="nome@ufra.edu.br" type="email" />
        <TextField label="Curso" value={student.curso} onChange={(value) => update("curso", value)} placeholder="Ex.: Sistemas de Informação" />
        <TextField label="Campus" value={student.campus} onChange={(value) => update("campus", value)} placeholder="Ex.: Paragominas" />
      </div>
    </section>
  );
}

function EsoPage({ student, setStudent }) {
  const [selectedDocuments, setSelectedDocuments] = useState([]);
  const [files, setFiles] = useState({});
  const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState(null);
  const attachedCount = selectedDocuments.filter((index) => files[index]).length;
  const progress = selectedDocuments.length ? (attachedCount / selectedDocuments.length) * 100 : 0;

  function toggleDocument(index, checked) {
    setFeedback(null);
    setSelectedDocuments((current) => checked
      ? [...current, index].sort((a, b) => a - b)
      : current.filter((item) => item !== index));
    if (!checked) {
      setFiles((current) => {
        const next = { ...current };
        delete next[index];
        return next;
      });
    }
  }

  function setDocumentFile(index, file) {
    setFeedback(null);
    setFiles((current) => ({ ...current, [index]: file }));
  }

  function submit(event) {
    event.preventDefault();
    if (!selectedDocuments.length) {
      setFeedback({ type: "error", message: "Selecione pelo menos um documento que deseja encaminhar à CTES." });
      return;
    }
    const missing = selectedDocuments.find((index) => !files[index]);
    if (missing !== undefined) {
      setFeedback({ type: "error", message: `Anexe o PDF correspondente a “${esoDocuments[missing]}” para continuar.` });
      return;
    }
    setFeedback({
      type: "success",
      message: `Simulação concluída: ${selectedDocuments.length} documento(s) foram selecionados para o protocolo. Nenhum arquivo foi transmitido nesta versão.`,
    });
  }

  return (
    <form className="protocol-card" onSubmit={submit}>
      <div className="protocol-card-head">
        <div>
          <span className="eyebrow">ESTÁGIO SUPERVISIONADO OBRIGATÓRIO</span>
          <h2>Encaminhamento de documentos do ESO</h2>
          <p>Selecione somente os documentos que deseja encaminhar à CTES e anexe cada arquivo em PDF.</p>
        </div>
        <div className="progress-box">
          <strong>{attachedCount}<small>/{selectedDocuments.length}</small></strong>
          <span>PDFs anexados</span>
          <div className="mini-progress"><span style={{ width: `${progress}%` }} /></div>
        </div>
      </div>

      <StudentData student={student} setStudent={setStudent} />

      <section className="protocol-section">
        <div className="protocol-section-title">
          <span className="section-icon">02</span>
          <div><h3>O que deseja encaminhar?</h3><p>Marque um ou mais documentos da relação de anexos do ESO.</p></div>
        </div>
        <div className="document-choice-grid">
          {esoDocuments.map((label, index) => (
            <label className={`document-choice ${selectedDocuments.includes(index) ? "selected" : ""}`} key={label}>
              <input
                type="checkbox"
                checked={selectedDocuments.includes(index)}
                onChange={(event) => toggleDocument(index, event.target.checked)}
              />
              <span className="document-choice-check" aria-hidden="true">✓</span>
              <span className="document-choice-copy"><strong>{label}</strong><small>{selectedDocuments.includes(index) ? "Selecionado para envio" : "Clique para incluir no protocolo"}</small></span>
            </label>
          ))}
        </div>
      </section>

      {selectedDocuments.length > 0 && (
        <section className="protocol-section">
          <div className="protocol-section-title">
            <span className="section-icon">03</span>
            <div><h3>Anexar os documentos selecionados</h3><p>Inclua o PDF correspondente a cada item marcado. Os demais anexos não precisam ser enviados.</p></div>
          </div>
          <div className="document-list">
            {selectedDocuments.map((index) => (
              <FilePicker
                key={index}
                id={`eso-file-${index}`}
                label={esoDocuments[index]}
                file={files[index]}
                onChange={(file) => setDocumentFile(index, file)}
              />
            ))}
          </div>
        </section>
      )}

      <section className="protocol-section">
        <div className="protocol-section-title">
          <span className="section-icon">04</span>
          <div><h3>Observações do encaminhamento</h3><p>Acrescente uma informação que ajude a identificar sua solicitação (opcional).</p></div>
        </div>
        <label className="protocol-field wide">
          <span>Observações</span>
          <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} placeholder="Descreva brevemente o motivo ou contexto do envio, se necessário." />
        </label>
      </section>

      <div className="protocol-note"><span>i</span><p><strong>Protótipo:</strong> os arquivos ficam apenas selecionados no navegador. O envio real à CTES e o armazenamento dos documentos ainda não estão integrados.</p></div>
      {feedback && <div className={`protocol-feedback ${feedback.type === "success" ? "success" : ""}`} role="status">{feedback.message}</div>}
      <div className="protocol-actions">
        <span>{selectedDocuments.length} documento(s) selecionado(s) · {attachedCount} PDF(s) anexado(s)</span>
        <button className="protocol-primary" type="submit">Preparar envio à CTES <b>→</b></button>
      </div>
    </form>
  );
}

function TccPage({ student, setStudent }) {
  const [process, setProcess] = useState("tcc1");
  const [justificationType, setJustificationType] = useState("");
  const [requestDescription, setRequestDescription] = useState("");
  const [advisor, setAdvisor] = useState("");
  const [board, setBoard] = useState(["", "", ""]);
  const [attachments, setAttachments] = useState([{ id: 1, title: "Documento de justificativa da matrícula", file: null }]);
  const [feedback, setFeedback] = useState(null);

  const updateBoard = (index, value) => setBoard((old) => old.map((item, i) => i === index ? value : item));
  const updateAttachment = (id, field, value) => setAttachments((current) => current.map((item) => item.id === id ? { ...item, [field]: value } : item));

  function changeProcess(nextProcess) {
    setProcess(nextProcess);
    setFeedback(null);
    setAttachments((current) => current.map((item, index) => index === 0
      ? { ...item, title: nextProcess === "tcc1" ? "Documento de justificativa da matrícula" : "Documento do TCC para submissão" }
      : item));
  }

  function addAttachment() {
    setAttachments((current) => [...current, { id: Date.now(), title: "", file: null }]);
  }

  function removeAttachment(id) {
    setAttachments((current) => current.filter((item) => item.id !== id));
  }

  function submit(event) {
    event.preventDefault();
    if (process === "tcc1" && !justificationType.trim()) {
      setFeedback({ type: "error", message: "Informe o tipo de matrícula ou solicitação relacionado ao TCC I." });
      return;
    }
    if (!requestDescription.trim()) {
      setFeedback({ type: "error", message: process === "tcc1" ? "Preencha a justificativa da solicitação." : "Descreva o que deseja encaminhar à CTES." });
      return;
    }
    if (!advisor.trim()) {
      setFeedback({ type: "error", message: "Informe o nome do orientador." });
      return;
    }
    if (!board.some((name) => name.trim())) {
      setFeedback({ type: "error", message: "Informe pelo menos um membro da banca responsável." });
      return;
    }
    if (!attachments.length) {
      setFeedback({ type: "error", message: "Adicione pelo menos um documento para o protocolo." });
      return;
    }
    const incomplete = attachments.find((item) => !item.title.trim() || !item.file);
    if (incomplete) {
      setFeedback({ type: "error", message: "Informe o nome e anexe o PDF de cada documento incluído no protocolo." });
      return;
    }
    setFeedback({
      type: "success",
      message: `Simulação concluída: ${attachments.length} documento(s) foram selecionados para ${process === "tcc1" ? "Matrícula no TCC I" : "Entrega do TCC II"}. Nenhum arquivo foi transmitido nesta versão.`,
    });
  }

  return (
    <form className="protocol-card" onSubmit={submit}>
      <div className="protocol-card-head">
        <div>
          <span className="eyebrow">TRABALHO DE CONCLUSÃO DE CURSO</span>
          <h2>Encaminhamento de documentos de TCC</h2>
          <p>Informe a etapa do TCC, preencha os dados da solicitação e escolha os arquivos que deseja enviar à CTES.</p>
        </div>
        <div className="tcc-stamp">TCC<br /><strong>I / II</strong></div>
      </div>

      <StudentData student={student} setStudent={setStudent} />

      <section className="protocol-section">
        <div className="protocol-section-title"><span className="section-icon">02</span><div><h3>Etapa do TCC</h3><p>Selecione o processo ao qual os documentos se referem.</p></div></div>
        <div className="process-options">
          <button type="button" className={process === "tcc1" ? "process-option active" : "process-option"} onClick={() => changeProcess("tcc1")} aria-pressed={process === "tcc1"}>
            <span className="option-radio" /><span><strong>Matrícula no TCC I</strong><small>Solicitação de matrícula e justificativa do tipo de matrícula.</small></span>
          </button>
          <button type="button" className={process === "tcc2" ? "process-option active" : "process-option"} onClick={() => changeProcess("tcc2")} aria-pressed={process === "tcc2"}>
            <span className="option-radio" /><span><strong>Entrega do TCC II</strong><small>Encaminhamento do trabalho e dos documentos relacionados à etapa final.</small></span>
          </button>
        </div>
      </section>

      <section className="protocol-section">
        <div className="protocol-section-title"><span className="section-icon">03</span><div><h3>Detalhes da solicitação</h3><p>Explique à CTES o que está solicitando ou encaminhando.</p></div></div>
        <div className="protocol-grid">
          {process === "tcc1" && (
            <label className="protocol-field wide">
              <span>Tipo de matrícula / solicitação <i>*</i></span>
              <input value={justificationType} onChange={(event) => setJustificationType(event.target.value)} placeholder="Informe o tipo de matrícula solicitado" required />
            </label>
          )}
          <label className="protocol-field wide">
            <span>{process === "tcc1" ? "Justificativa" : "Descrição do encaminhamento"} <i>*</i></span>
            <textarea value={requestDescription} onChange={(event) => setRequestDescription(event.target.value)} placeholder={process === "tcc1" ? "Explique o motivo da solicitação de matrícula..." : "Descreva quais documentos está encaminhando e o objetivo do envio..."} rows={4} required />
          </label>
        </div>
      </section>

      <section className="protocol-section">
        <div className="protocol-section-title"><span className="section-icon">04</span><div><h3>Orientação e banca</h3><p>Informe o nome do orientador e pelo menos um membro da banca.</p></div></div>
        <div className="protocol-grid">
          <TextField label="Nome do orientador" value={advisor} onChange={setAdvisor} placeholder="Nome completo do orientador" wide />
          {board.map((name, index) => <TextField key={index} label={`Membro da banca ${index + 1}`} value={name} onChange={(value) => updateBoard(index, value)} placeholder="Nome completo" required={false} />)}
        </div>
      </section>

      <section className="protocol-section">
        <div className="protocol-section-title"><span className="section-icon">05</span><div><h3>Documentos para encaminhar</h3><p>Anexe o documento principal e acrescente outros PDFs caso façam parte da solicitação.</p></div></div>
        <div className="attachment-editor-list">
          {attachments.map((attachment, index) => (
            <div className="attachment-editor" key={attachment.id}>
              <div className="attachment-editor-heading">
                <strong>Documento {index + 1}{index === 0 ? " · principal" : ""}</strong>
                {index > 0 && <button type="button" className="remove-attachment" onClick={() => removeAttachment(attachment.id)}>Remover</button>}
              </div>
              <label className="protocol-field attachment-title-field">
                <span>Nome ou finalidade do documento <i>*</i></span>
                <input value={attachment.title} onChange={(event) => updateAttachment(attachment.id, "title", event.target.value)} placeholder="Ex.: Ofício de entrega, versão final do TCC..." required />
              </label>
              <FilePicker
                id={`tcc-file-${attachment.id}`}
                label="Arquivo em PDF"
                file={attachment.file}
                onChange={(file) => updateAttachment(attachment.id, "file", file)}
                hint="Selecione o PDF correspondente a este documento"
              />
            </div>
          ))}
        </div>
        <button type="button" className="add-attachment-button" onClick={addAttachment}>+ Adicionar outro documento</button>
      </section>

      <div className="protocol-note"><span>i</span><p><strong>Protótipo:</strong> os dados e os PDFs selecionados ainda não são enviados à CTES. Esta tela organiza a solicitação e simula a validação antes da futura integração.</p></div>
      {feedback && <div className={`protocol-feedback ${feedback.type === "success" ? "success" : ""}`} role="status">{feedback.message}</div>}
      <div className="protocol-actions"><span>{attachments.length} documento(s) no protocolo · etapa: {process === "tcc1" ? "TCC I" : "TCC II"}</span><button className="protocol-primary" type="submit">Preparar envio à CTES <b>→</b></button></div>
    </form>
  );
}

export default function PortalPage() {
  const [active, setActive] = useState("eso");
  const [student, setStudent] = useState({ nome: "", matricula: "", email: "", curso: "", campus: "" });
  const [showInfo, setShowInfo] = useState(false);
  const activeTitle = useMemo(() => active === "eso" ? "Estágio Supervisionado Obrigatório" : "Trabalho de Conclusão de Curso", [active]);

  return (
    <MainLayout>
      <div className="portal-welcome">
        <div>
          <span className="eyebrow">PORTAL ACADÊMICO · UFRA</span>
          <h2>Protocolos e documentos</h2>
          <p>Preencha a solicitação e selecione os documentos que deseja encaminhar à CTES.</p>
        </div>
        <img className="portal-welcome-logo" src="/ufra-logo.png" alt="Brasão da Universidade Federal Rural da Amazônia" />
      </div>

      <div className="portal-tabs" role="tablist" aria-label="Tipo de protocolo">
        <button type="button" role="tab" aria-selected={active === "eso"} className={active === "eso" ? "portal-tab active" : "portal-tab"} onClick={() => { setActive("eso"); setShowInfo(false); }}>
          <span className="tab-icon">ES</span><span><strong>Estágio (ESO)</strong><small>Documentação de estágio</small></span>
        </button>
        <button type="button" role="tab" aria-selected={active === "tcc"} className={active === "tcc" ? "portal-tab active" : "portal-tab"} onClick={() => { setActive("tcc"); setShowInfo(false); }}>
          <span className="tab-icon">TCC</span><span><strong>Trabalho de Conclusão</strong><small>Matrícula e entrega de TCC</small></span>
        </button>
        <Link to="/acc" className="portal-tab portal-tab-acc">
          <span className="tab-icon">ACC</span><span><strong>Atividades Complementares</strong><small>Submissão de certificados e horas</small></span><span className="portal-tab-arrow">→</span>
        </Link>
      </div>

      <div className="active-context"><span className="context-dot" /> Formulário de {activeTitle}<button type="button" onClick={() => setShowInfo((value) => !value)}>{showInfo ? "Fechar informações" : "Sobre o protótipo"}</button></div>
      {showInfo && <div className="prototype-info">Esta versão demonstra a organização dos formulários, validação básica e seleção de PDFs. O envio real à CTES e o armazenamento dos documentos ainda não estão integrados.</div>}
      {active === "eso" ? <EsoPage student={student} setStudent={setStudent} /> : <TccPage student={student} setStudent={setStudent} />}
    </MainLayout>
  );
}
