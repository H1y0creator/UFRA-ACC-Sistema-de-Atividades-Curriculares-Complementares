
import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";

import MainLayout from "../layout/MainLayout";
import { FormContext } from "../context/FormContext";
import api from "../services/api";

function ReviewPage() {
    const navigate = useNavigate();
    const { student, activities } = useContext(FormContext);
    const [loading, setLoading] = useState(false);

    async function gerarDocumento() {
        if (!activities.length) {
            alert("Cadastre pelo menos uma atividade antes de gerar o documento.");
            return;
        }

        try {
            setLoading(true);

            const formData = new FormData();

            // Dados do aluno
            formData.append("student", JSON.stringify(student));

            // Atividades e respectivos comprovantes
            activities.forEach((activity, index) => {
                formData.append(
                    `activity_${index}`,
                    JSON.stringify({
                        nome: activity.nome,
                        data: activity.data,
                        observacao: activity.observacao
                    })
                );

                if (activity.arquivo) {
                    formData.append(`file_${index}`, activity.arquivo);
                }
            });

            // A resposta deve conter o documento binário.
            const response = await api.post("/documento", formData, {
                responseType: "blob"
            });

            const blob = new Blob([response.data], {
                type:
                    response.headers["content-type"] ||
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            });

            if (blob.size === 0) {
                throw new Error("O servidor retornou um arquivo vazio.");
            }

            // Cria um link temporário para baixar o documento.
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = url;
            link.download = "formulario-atividades-complementares.docx";

            document.body.appendChild(link);
            link.click();
            link.remove();

            window.URL.revokeObjectURL(url);

            alert("Documento gerado! Verifique a pasta de downloads.");
            navigate("/sucesso");
        } catch (error) {
            console.error("Erro ao gerar documento:", error);

            let mensagem = "Erro ao gerar ou baixar o documento.";

            // Tenta ler uma mensagem de erro caso o servidor
            // tenha retornado JSON em vez do arquivo.
            if (error.response?.data instanceof Blob) {
                try {
                    const texto = await error.response.data.text();
                    const dados = JSON.parse(texto);
                    mensagem = dados.message || dados.error || mensagem;
                } catch {
                    // Mantém a mensagem padrão.
                }
            } else if (error.response?.data?.message) {
                mensagem = error.response.data.message;
            }

            alert(mensagem);
        } finally {
            setLoading(false);
        }
    }

    return (
        <MainLayout>
            <div className="card shadow">
                <div className="card-body">
                    <h2>Revisão dos Dados</h2>
                    <hr />

                    <h4>Dados do Discente</h4>
                    <p><strong>Nome:</strong> {student.nome}</p>
                    <p><strong>Matrícula:</strong> {student.matricula}</p>
                    <p><strong>Nascimento:</strong> {student.nascimento}</p>
                    <p><strong>E-mail:</strong> {student.email}</p>
                    <p><strong>Telefone:</strong> {student.telefone}</p>
                    <p><strong>RG:</strong> {student.rg}</p>
                    <p><strong>CPF:</strong> {student.cpf}</p>

                    <hr />

                    <h4>Atividades Complementares</h4>

                    {activities.length === 0 ? (
                        <div className="alert alert-warning">
                            Nenhuma atividade cadastrada.
                        </div>
                    ) : (
                        activities.map((item, index) => (
                            <div
                                key={index}
                                className="border rounded p-3 mb-3"
                            >
                                <h5>{item.nome}</h5>
                                <p><strong>Data:</strong> {item.data}</p>
                                <p>
                                    <strong>Observação:</strong>{" "}
                                    {item.observacao || "Nenhuma"}
                                </p>
                                <p>
                                    <strong>Arquivo:</strong>{" "}
                                    {item.arquivo?.name || "Nenhum arquivo"}
                                </p>
                            </div>
                        ))
                    )}

                    <div className="d-flex justify-content-between mt-4">
                        <button
                            className="btn btn-secondary"
                            onClick={() => navigate("/atividades")}
                            disabled={loading}
                        >
                            ← Voltar
                        </button>

                        <button
                            className="btn btn-success"
                            onClick={gerarDocumento}
                            disabled={loading || activities.length === 0}
                        >
                            {loading
                                ? "Gerando documento..."
                                : "Gerar e baixar documento"}
                        </button>
                    </div>
                </div>
            </div>
        </MainLayout>
    );
}

export default ReviewPage;
