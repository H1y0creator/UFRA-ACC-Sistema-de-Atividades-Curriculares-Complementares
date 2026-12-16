# Como a aplicação está organizada

O UFRA-ACC foi dividido em partes para que cada uma cuide de uma responsabilidade. O frontend apresenta as telas, o backend concentra as regras e o processamento dos arquivos, e o n8n coordena as etapas que dependem da análise por IA.

## Visão geral

A aplicação reúne três componentes principais:

1. **Frontend (React e Vite):** apresenta o portal, os formulários de demonstração de ESO e TCC e o fluxo de ACC.
2. **Backend (Node.js e Express):** recebe os dados, valida os PDFs, consulta a tabela da turma, calcula as horas e gera o DOCX.
3. **n8n:** recebe as informações preparadas pelo backend, coordena a análise visual e participa da geração do documento.

Também existem arquivos de apoio, como tabelas de carga horária, um modelo DOCX, catálogos auxiliares e a exportação do workflow.

Nesta versão não há um banco de dados próprio para discentes ou protocolos. Durante o preenchimento, o estado do formulário ACC fica no fluxo do navegador. O n8n mantém seus próprios dados locais em `n8n/data/`, que não devem ser enviados ao repositório.

## O que o frontend apresenta

- `/` — portal inicial com os cartões de acesso aos módulos.
- `/acc` — fluxo de Atividades Complementares Curriculares.
- `frontend/src/pages/PortalPage.jsx` — telas de demonstração dos protocolos de ESO e TCC.
- `frontend/src/pages/Home.jsx` — fluxo de ACC, com identificação, consulta da tabela, envio, revisão e confirmação.
- `frontend/src/services/api.js` — comunicação HTTP com o backend.

### Sobre as telas de ESO e TCC

Essas telas demonstram como os formulários podem ser apresentados. É possível preencher os campos e selecionar arquivos, mas a submissão ainda não envia nada ao backend. Não há protocolo, armazenamento, notificação ou integração com a CTES.

## O que o backend faz

O backend é uma API Express. O controller coordena as etapas e utiliza serviços específicos para processar documentos e aplicar as regras.

| Arquivo | Responsabilidade |
|---|---|
| `src/routes/documentoRoutes.js` | Define as rotas da API. |
| `src/controllers/documentoController.js` | Recebe e coordena as solicitações de análise e geração. |
| `src/middlewares/upload.js` | Recebe o PDF e aplica limites iniciais ao arquivo. |
| `src/services/tableRepository.js` | Localiza a tabela de carga horária pelo ano de ingresso. |
| `src/services/pdfService.js` | Usa Poppler para extrair texto e converter páginas em imagens. |
| `src/services/activityTableService.js` | Lê a tabela e organiza as categorias e atividades. |
| `src/services/certificateTextService.js` | Recupera informações que estejam explícitas no texto dos certificados. |
| `src/services/n8nService.js` | Envia dados aos webhooks e trata as respostas do n8n. |
| `src/services/activitiesHoursService.js` | Aplica limites por atividade e tetos por categoria. |
| `src/services/documentService.js` | Preenche o modelo Word com os dados validados. |

## Como acontece a análise dos comprovantes

1. Ao informar a matrícula, o navegador consulta `GET /api/tabelas-horas/:ano` para verificar se há uma tabela cadastrada para aquele ano de ingresso.
2. O discente envia seus dados e um PDF consolidado para `POST /api/documento/analisar`.
3. O backend valida as informações, localiza a tabela e interpreta seu conteúdo.
4. O Poppler extrai o texto selecionável e converte as páginas em imagens para leitura visual.
5. O backend envia o material ao webhook `analisar-comprovantes` do n8n.
6. O n8n encaminha as páginas ao nó de análise visual da OpenAI e organiza o retorno em JSON.
7. Quando há texto selecionável, o backend também tenta recuperar diretamente algumas informações do certificado.
8. As sugestões são devolvidas ao navegador para que o discente possa revisar os dados.

Se a chamada ao n8n falhar, o backend tenta recuperar informações explícitas que estejam no texto do PDF. Essa alternativa pode ajudar em documentos digitais, mas não substitui a análise visual de PDFs escaneados sem camada de texto.

## Como funciona a revisão e a geração

1. O discente confere as atividades sugeridas e corrige o que for necessário.
2. Depois da confirmação, o navegador envia os dados revisados e o PDF para `POST /api/documento/gerar-revisado`.
3. O backend confere novamente os tipos de atividade e as páginas dos comprovantes com base na tabela carregada no servidor.
4. As informações confirmadas são encaminhadas ao webhook `gerar-relatorio`.
5. O n8n chama a rota interna `POST /api/documento/gerar`.
6. O backend recalcula as horas e preenche o modelo DOCX.
7. O arquivo retorna pelo n8n ao backend e, por fim, ao navegador para download.

Os cálculos exibidos na interface servem como prévia. A validação que vale para a geração é feita novamente no backend, que não deve confiar nos valores enviados pelo navegador.

## Limites definidos nesta versão

Os limites abaixo foram identificados no código desta versão. Se forem alterados, atualize também os testes e esta documentação.

- A matrícula usa os quatro primeiros dígitos numéricos como ano de ingresso. O ano deve seguir o padrão `20AA` e não pode ser futuro.
- O período letivo deve estar no formato `AAAA.1` ou `AAAA.2`.
- O PDF de comprovantes pode ter até 50 MB e 30 páginas.
- O formulário aceita até 50 atividades.
- A tabela da turma pode ter até 15 MB e 10 páginas, e precisa conter texto selecionável.
- Se a tabela do ano não estiver disponível, o fluxo é interrompido; não há escolha automática de outra edição.
- Atividades com classificação inicial de baixa confiança não recebem horas automaticamente até serem revisadas e confirmadas, conforme a regra implementada no serviço de cálculo.

## Serviços externos necessários

Para o fluxo completo funcionar, o ambiente precisa ter:

- Poppler disponível no container do backend;
- n8n em execução;
- credencial OpenAI configurada no nó correspondente;
- tabelas de carga horária aplicáveis às turmas utilizadas.

## Fluxo resumido

```mermaid
sequenceDiagram
    actor Discente
    participant UI as React
    participant API as Express
    participant PDF as Poppler
    participant N8N as n8n
    participant IA as OpenAI
    Discente->>UI: Informa dados e envia PDF
    UI->>API: Solicita análise
    API->>API: Localiza tabela da turma
    API->>PDF: Extrai texto e imagens
    API->>N8N: Envia comprovantes
    N8N->>IA: Solicita análise visual
    IA-->>N8N: Retorna sugestões
    N8N-->>API: Devolve JSON
    API-->>UI: Apresenta atividades
    Discente->>UI: Revisa e confirma
    UI->>API: Envia dados revisados
    API->>N8N: Solicita geração
    N8N->>API: Chama rota interna
    API->>API: Revalida, calcula e gera DOCX
    API-->>N8N: Retorna documento
    N8N-->>API: Devolve DOCX
    API-->>UI: Disponibiliza download
```
