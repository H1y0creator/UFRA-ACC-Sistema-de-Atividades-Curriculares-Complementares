# Rotas da API

Este documento reúne as rotas disponíveis no backend do UFRA-ACC. Os exemplos usam o endereço local `http://localhost:3000/api`. Quando a aplicação está no Docker Compose, o frontend normalmente acessa a API pelo proxy `/api`.

As rotas recebem JSON ou `multipart/form-data`, conforme indicado. Nas respostas de erro, a API normalmente retorna um objeto JSON com a propriedade `message`. Quando a operação termina com sucesso na etapa de geração, a resposta é um arquivo DOCX.

## `GET /api/health`

Serve para verificar se o processo do backend está respondendo.

Exemplo de resposta `200`:

```json
{
  "status": "ok",
  "service": "ufra-acc-backend"
}
```

Esse endereço verifica apenas o backend. Ele não confirma se o n8n, a OpenAI ou os PDFs das tabelas estão disponíveis.

## `GET /api/tabelas-horas/:ano`

Consulta a tabela de carga horária associada ao ano de ingresso.

Exemplo:

```text
GET /api/tabelas-horas/2023
```

Se não houver arquivo para o ano informado, a API responde com `disponivel: false`. Quando encontra e consegue interpretar a tabela, a resposta inclui informações como `validada`, `edicao_detectada` e um resumo das categorias.

Exemplo ilustrativo de resposta:

```json
{
  "ano_ingresso": "2023",
  "disponivel": true,
  "arquivo": "2023.pdf",
  "validada": true,
  "edicao_detectada": "2023",
  "categorias": [
    {
      "nome": "Categoria de exemplo",
      "teto_horas": 80,
      "quantidade_atividades": 4
    }
  ]
}
```

Os dados acima são apenas um exemplo. A resposta real depende do PDF cadastrado para o ano consultado.

## `POST /api/documento/analisar`

Recebe os dados do discente e um PDF consolidado. A aplicação analisa os comprovantes e devolve sugestões de atividades para revisão. Nesta etapa, o DOCX ainda não é gerado.

**Tipo de conteúdo:** `multipart/form-data`.

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---:|---|
| `student` | Texto JSON | Sim | Objeto com `nome`, `matricula`, `email`, `polo` e `periodo_letivo`. |
| `comprovantesPdf` | Arquivo PDF | Sim | Um único PDF consolidado, com até 50 MB e 30 páginas. |

Exemplo do conteúdo de `student`:

```json
{
  "nome": "Nome do discente",
  "matricula": "2023000000",
  "email": "discente@exemplo.edu.br",
  "polo": "Campus Paragominas",
  "periodo_letivo": "2026.2"
}
```

A matrícula precisa começar com um ano válido. O período letivo deve seguir o formato `AAAA.1` ou `AAAA.2`.

Em caso de sucesso (`200`), a resposta inclui informações como `student`, `atividades`, `categorias`, `fonte_tabela`, `ano_tabela`, `quantidade_paginas`, `observacoes` e `aviso`. Cada atividade pode trazer campos como `tipo_id`, `categoria`, `tipo_atividade`, `nome_atividade`, `instituicao`, `periodo_data`, `horas_comprovadas`, `pagina_comprovante`, `confianca_ia` e `observacoes_ia`.

O retorno representa uma proposta de extração. A interface deve permitir que o discente confira e corrija as informações antes de solicitar a geração do documento.

## `POST /api/documento/gerar-revisado`

Recebe as informações revisadas e confirmadas pelo discente. O backend valida novamente as atividades e aciona o workflow responsável por gerar o DOCX.

**Tipo de conteúdo:** `multipart/form-data`.

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---:|---|
| `student` | Texto JSON | Sim | Os dados do discente, no mesmo formato usado na análise. |
| `atividades` | Texto JSON | Sim | Lista de atividades revisadas. |
| `comprovantesPdf` | Arquivo PDF | Sim | O PDF consolidado utilizado na etapa de análise. |

Cada atividade precisa informar um `tipo_id` válido na tabela da turma, um `nome_atividade` e uma `pagina_comprovante` que exista no PDF. A categoria e os limites são definidos pelo backend com base na tabela carregada no servidor.

Quando a geração termina, a API retorna um DOCX com o tipo de conteúdo `application/vnd.openxmlformats-officedocument.wordprocessingml.document` e o nome `formulario-atividades-complementares.docx`.

## `POST /api/documento/gerar` — uso interno

Esta rota recebe os dados encaminhados pelo workflow n8n e gera o documento Word. A requisição precisa conter:

- `aluno` ou `student`, com os dados válidos do discente;
- `atividades`, como uma lista não vazia, com todas as atividades marcadas com `confirmado_pelo_discente: true`;
- `tabela_horas_catalog`, com `selectedFromRepository` ou `selectedFromUpload` e `categories`;
- `comprovantes`, como uma lista de páginas codificadas em base64.

**Esta rota é interna. Não a exponha diretamente à internet.** A API não possui autenticação ou autorização próprias nesta versão. O acesso deve ficar restrito à rede interna do ambiente e ao workflow n8n.

Em caso de sucesso, a resposta é o arquivo DOCX.

## `POST /api/documento` — rota de compatibilidade

Esta rota antiga continua disponível e encaminha a requisição para a análise dos comprovantes. Para novas integrações, utilize `POST /api/documento/analisar`.

## Códigos de erro mais comuns

| Código | O que geralmente indica |
|---|---|
| `400` | Falta de dados obrigatórios, período inválido, PDF inválido, tabela ausente ou incompatível, ou atividade não reconhecida. |
| `413` | O PDF de comprovantes ultrapassou o limite de 50 MB. |
| `502` | Ocorreu uma falha na comunicação com o workflow ou com o serviço de análise/geração. |

O código retornado pode variar conforme a etapa em que o problema é identificado. Nesta versão, a API também não oferece autenticação, limite de requisições por usuário ou identificador de protocolo.
