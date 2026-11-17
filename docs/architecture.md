# Arquitetura do sistema

## Visão geral

A solução é organizada em três componentes executáveis principais: frontend, backend e n8n. O Docker Compose cria a rede interna entre os serviços e publica as portas locais para desenvolvimento.

## Componentes

### Frontend

Aplicação React/Vite. Coleta os dados do estudante e os arquivos, apresenta as etapas de atividades e revisão e solicita ao backend a geração do documento.

### Backend

API Express responsável por:
- receber os arquivos enviados;
- extrair e validar os dados da tabela de carga horária;
- preparar as páginas dos comprovantes;
- enviar os dados ao webhook n8n;
- validar a resposta recebida;
- recalcular as horas e gerar o DOCX.

### n8n

Orquestra o workflow de análise. Recebe os dados e páginas preparados pelo backend, executa a análise configurada e consolida as atividades identificadas antes de retornar o documento.

### Serviço de IA

É acionado pelo nó de análise do workflow. A credencial deve ser configurada diretamente no n8n; não deve ser exportada para o Git.

## Fluxo de dados

```mermaid
sequenceDiagram
    actor U as Estudante
    participant FE as Frontend
    participant API as Backend
    participant N as n8n
    participant AI as Serviço de IA
    U->>FE: Preenche dados e envia PDFs
    FE->>API: Requisição multipart
    API->>API: Extrai e valida tabela
    API->>N: Webhook com páginas e catálogo
    N->>AI: Analisa comprovantes
    AI-->>N: Atividades identificadas
    N-->>API: Resposta DOCX
    API->>API: Valida documento e horas
    API-->>FE: Documento para revisão/download
    FE-->>U: Apresenta resultado
```

## Regra importante de cálculo

A IA auxilia na identificação e classificação, mas os valores de horas são recalculados no backend com base no catálogo extraído da tabela enviada. O frontend e a resposta da IA não devem ser tratados como fonte de verdade para os limites de carga horária.

## Portas locais

| Serviço | Porta | Uso |
|---|---:|---|
| Frontend | 5173 | Interface web |
| Backend | 3000 | API |
| n8n | 5678 | Editor e webhooks |

As portas do Compose estão vinculadas a `127.0.0.1` na configuração atual. Não exponha o editor do n8n ou a API diretamente à internet.
