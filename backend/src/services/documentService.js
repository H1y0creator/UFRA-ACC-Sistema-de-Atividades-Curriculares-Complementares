import fs from "fs";
import path from "path";
import os from "os";
import PizZip from "pizzip";
import Docxtemplater from "docxtemplater";
import ImageModule from "docxtemplater-image-module-free";
import sizeOf from "image-size";
import { calcularAtividades } from "./activitiesHoursService.js";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ============================================================
// CAMINHO DO TEMPLATE
// ============================================================

const TEMPLATE_PATH = path.join(
    __dirname,
    "..",
    "..",
    "templates",
    "formulario-ac-template.docx"
);

// ============================================================
// FUNÇÕES AUXILIARES
// ============================================================

function texto(valor) {
    if (valor === null || valor === undefined) {
        return "";
    }

    return String(valor);
}

function formatarData(valor) {
    const value = texto(valor).trim();
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
}

function extrairHoras(valor) {
    if (valor === null || valor === undefined) {
        return 0;
    }

    const textoValor = String(valor)
        .replace(",", ".")
        .trim();

    const match = textoValor.match(/\d+(?:\.\d+)?/);

    if (!match) {
        return 0;
    }

    return Number(match[0]);
}


// ============================================================
// SALVAR COMPROVANTE TEMPORARIAMENTE
// ============================================================

function salvarImagemTemporaria(
    base64,
    nomeArquivo
) {
    const pasta = path.join(
        os.tmpdir(),
        "digi-comprovantes"
    );

    if (!fs.existsSync(pasta)) {
        fs.mkdirSync(pasta, {
            recursive: true
        });
    }

    const nomeSeguro = path.basename(
        nomeArquivo || "comprovante.jpg"
    );

    const caminho = path.join(
        pasta,
        `${Date.now()}-${nomeSeguro}`
    );

    fs.writeFileSync(
        caminho,
        Buffer.from(String(base64).replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, ""), "base64")
    );

    return caminho;
}

// ============================================================
// CONFIGURAÇÃO DO MÓDULO DE IMAGENS
// ============================================================

const imageOptions = {

    centered: false,

    getImage(tagValue, tagName) {

        console.log(
            `Carregando imagem: ${tagName}`
        );

        if (!tagValue) {
            console.warn(
                `Imagem vazia para ${tagName}`
            );

            return null;
        }

        if (!fs.existsSync(tagValue)) {
            throw new Error(
                `Arquivo não encontrado: ${tagValue}`
            );
        }

        const imagem =
            fs.readFileSync(tagValue);

        if (
            !imagem ||
            imagem.length === 0
        ) {
            throw new Error(
                `Arquivo de imagem vazio: ${tagName}`
            );
        }

        return imagem;
    },

    getSize(
        img,
        tagValue,
        tagName
    ) {

        if (
            !img ||
            img.length === 0
        ) {
            throw new Error(
                `Imagem inválida para ${tagName}`
            );
        }

        const tamanho =
            sizeOf(img);

        const larguraOriginal =
            tamanho.width;

        const alturaOriginal =
            tamanho.height;

        if (
            !larguraOriginal ||
            !alturaOriginal
        ) {
            throw new Error(
                `Não foi possível determinar as dimensões de ${tagName}`
            );
        }

        const larguraMaxima = 500;
        const alturaMaxima = 650;

        let escala = 1;

        if (
            larguraOriginal >
            larguraMaxima
        ) {
            escala =
                larguraMaxima /
                larguraOriginal;
        }

        if (
            alturaOriginal * escala >
            alturaMaxima
        ) {
            escala =
                alturaMaxima /
                alturaOriginal;
        }

        const larguraFinal =
            Math.max(
                1,
                Math.round(
                    larguraOriginal * escala
                )
            );

        const alturaFinal =
            Math.max(
                1,
                Math.round(
                    alturaOriginal * escala
                )
            );

        console.log(
            `Imagem ${tagName}: ` +
            `${larguraOriginal}x${alturaOriginal} ` +
            `→ ${larguraFinal}x${alturaFinal}`
        );

        return [
            larguraFinal,
            alturaFinal
        ];
    }
};

// ============================================================
// GERAR DOCUMENTO
// ============================================================

export async function gerarDocx(dados) {

    console.log(
        "======================================"
    );

    console.log(
        "INICIANDO GERAÇÃO DO DOCUMENTO"
    );

    console.log(
        "======================================"
    );

    // ========================================================
    // VERIFICAR TEMPLATE
    // ========================================================

    if (!fs.existsSync(TEMPLATE_PATH)) {

        throw new Error(
            `Modelo oficial não encontrado em: ${TEMPLATE_PATH}`
        );
    }

    console.log(
        "Template:",
        TEMPLATE_PATH
    );

    // ========================================================
    // DADOS RECEBIDOS
    // ========================================================

    const aluno = dados?.aluno || dados?.student || {};
    const atividadesRecebidas = Array.isArray(dados?.atividades) ? dados.atividades : [];
    const calculoAtividades = calcularAtividades(atividadesRecebidas, dados?.tabela_horas_catalog);
    const atividades = calculoAtividades.atividades;
    const comprovantes = Array.isArray(dados?.comprovantes) ? dados.comprovantes : [];
    if (comprovantes.length === 0) {
        throw new Error("Nenhuma página de comprovante foi recebida para inserir no documento.");
    }
    if (comprovantes.length > 30) {
        throw new Error("O limite deste formulário é de 30 páginas de comprovantes.");
    }

    console.log(
        "Aluno:",
        aluno.nome
    );

    console.log(
        "Atividades:",
        atividades.length
    );

    console.log(
        "Comprovantes:",
        comprovantes.length
    );

    // ========================================================
    // CONVERTER COMPROVANTES BASE64
    // ========================================================

    const comprovantesConvertidos =
        comprovantes
            .map((comprovante) => {

                if (!comprovante?.data) {
                    return null;
                }

                try {

                    const caminho =
                        salvarImagemTemporaria(
                            comprovante.data,
                            comprovante.nome_arquivo
                        );

                    return {
                        ...comprovante,
                        path: caminho
                    };

                } catch (error) {

                    console.error(
                        "Erro ao salvar comprovante:",
                        error
                    );

                    return null;
                }
            })
            .filter(Boolean);

    // ========================================================
    // LER TEMPLATE
    // ========================================================

    const content =
        fs.readFileSync(
            TEMPLATE_PATH
        );

    const zip =
        new PizZip(content);

    // ========================================================
    // CONFIGURAR MÓDULOS
    // ========================================================

    /*
     * Só adicionamos o módulo de imagens
     * quando existem comprovantes reais.
     */

    const modules = [];

    if (
        comprovantesConvertidos.length > 0
    ) {
        modules.push(
            new ImageModule(
                imageOptions
            )
        );
    }

    // ========================================================
    // DOCXTEMPLATER
    // ========================================================

    const doc =
        new Docxtemplater(
            zip,
            {
                paragraphLoop: true,
                linebreaks: true,
                modules
            }
        );

    // ========================================================
    // PLACEHOLDERS
    // ========================================================

    const valores = {

        // ----------------------------------------------------
        // DADOS DO ALUNO
        // ----------------------------------------------------

        NOME:
            texto(aluno.nome),

        MATRICULA:
            texto(aluno.matricula),

        DATA_NASCIMENTO:
            formatarData(aluno.data_nascimento),

        EMAIL:
            texto(aluno.email),

        TELEFONE:
            texto(aluno.telefone),

        RG:
            texto(aluno.rg),

        CPF:
            texto(aluno.cpf),

        ANO_INGRESSO:
            texto(aluno.ano_ingresso),

        POLO:
            texto(aluno.polo),

        PERIODO_LETIVO:
            texto(aluno.periodo_letivo),

        DATA_PREENCHIMENTO:
            texto(
                dados?.data_preenchimento ||
                new Date().toLocaleDateString(
                    "pt-BR"
                )
            ),

        ANO_SEM:
            texto(dados?.ano_sem || aluno.periodo_letivo || ""),

        // ----------------------------------------------------
        // LINHAS DE ATIVIDADES (repetidas pelo template DOCX)
        // ----------------------------------------------------
        ATIVIDADES: atividades.map((atividade, index) => ({
            NUMERO: index + 1,
            ESPECIFICACAO: texto(
                atividade.especificacao ||
                atividade.nome_atividade ||
                atividade.tipo_atividade
            ),
            DATA: texto(atividade.periodo_data || atividade.data_periodo),
            CH: texto(atividade.carga_horaria),
            PAGINA: texto(atividade.pagina_comprovante),
        })),

        // ----------------------------------------------------
        // TOTAL
        // ----------------------------------------------------

        TOTAL_CH: "",

        // ----------------------------------------------------
        // COMPROVANTES: repetidos dinamicamente pelo template
        // ----------------------------------------------------
        COMPROVANTES: comprovantesConvertidos.map((comprovante) => ({
            IMAGEM: comprovante.path,
        }))
    };

    // ========================================================
    // TOTAL DE HORAS
    // ========================================================

    const totalHoras =
        atividades
            .reduce(
                (
                    total,
                    atividade
                ) => {

                    return (
                        total +
                        extrairHoras(
                            atividade?.carga_horaria
                        )
                    );
                },
                0
            );

    valores.TOTAL_CH =
        totalHoras > 0
            ? `${totalHoras}h`
            : "";

    // ========================================================
    // RENDERIZAR
    // ========================================================

    try {

        doc.render(
            valores
        );

    } catch (error) {

        console.error(
            "======================================"
        );

        console.error(
            "ERRO AO RENDERIZAR DOCUMENTO"
        );

        console.error(
            error
        );

        console.error(
            "PROPRIEDADES DO ERRO:",
            error?.properties
        );

        if (
            error?.properties?.errors
        ) {

            console.error(
                "ERROS INDIVIDUAIS DO DOCXTEMPLATER:"
            );

            console.error(
                error.properties.errors.map(
                    (erro) => ({
                        id:
                            erro?.properties?.id,

                        explanation:
                            erro?.properties?.explanation,

                        xtag:
                            erro?.properties?.xtag
                    })
                )
            );
        }

        console.error(
            "======================================"
        );

        throw error;
    }

    // ========================================================
    // GERAR BUFFER DOCX
    // ========================================================

    const buffer =
        doc
            .getZip()
            .generate({
                type: "nodebuffer",
                compression: "DEFLATE"
            });

    console.log(
        "======================================"
    );

    console.log(
        "DOCUMENTO GERADO COM SUCESSO"
    );

    console.log(
        `Tamanho: ${buffer.length} bytes`
    );

    console.log(
        "======================================"
    );

    // ========================================================
    // LIMPAR ARQUIVOS TEMPORÁRIOS
    // ========================================================

    for (
        const comprovante
        of comprovantesConvertidos
    ) {

        if (
            comprovante?.path &&
            fs.existsSync(
                comprovante.path
            )
        ) {

            try {

                fs.unlinkSync(
                    comprovante.path
                );

            } catch (error) {

                console.warn(
                    "Não foi possível remover arquivo temporário:",
                    comprovante.path,
                    error.message
                );
            }
        }
    }

    return buffer;
}