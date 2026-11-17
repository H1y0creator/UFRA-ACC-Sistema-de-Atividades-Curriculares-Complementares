# UFRA ACC — Sistema de apoio às Atividades Curriculares Complementares

Aplicação web que auxilia estudantes na organização de comprovantes de Atividades Curriculares Complementares (ACC), na identificação e classificação das atividades e na preparação do formulário em DOCX.

O projeto combina uma interface em React, uma API em Node.js, processamento de documentos e um workflow n8n para apoiar a análise dos comprovantes com IA.

> **Aviso:** ferramenta de apoio em desenvolvimento/piloto. A classificação e os cálculos devem ser conferidos pelo estudante e comparados com as normas oficiais vigentes da UFRA. O sistema não substitui a avaliação institucional.

## Demonstração do fluxo

1. O estudante informa seus dados.
2. Envia o PDF consolidado dos comprovantes e a tabela de carga horária aplicável.
3. O backend extrai e valida a tabela enviada.
4. O n8n organiza as páginas e encaminha os comprovantes para análise.
5. O estudante revisa as atividades identificadas e suas classificações.
6. O backend recalcula as horas usando os limites extraídos da tabela e prepara o documento DOCX.

## Funcionalidades implementadas no código

- Formulário de identificação do estudante.
- Upload de comprovantes em PDF e tabela de carga horária.
- Extração e validação da tabela de atividades enviada.
- Análise de comprovantes por workflow n8n com integração de IA.
- Etapa de revisão das atividades identificadas.
- Recalculo das horas no backend, respeitando limites por atividade e categoria.
- Geração do formulário final em DOCX a partir de um modelo.
- Execução local dos serviços com Docker Compose.

A disponibilidade de cada integração depende da configuração do ambiente e das credenciais externas.

## Arquitetura

```mermaid
flowchart LR
    A[Estudante] -->|Navegador| F[Frontend React]
    F -->|HTTP /api| B[Backend Node.js / Express]
    B -->|Extrai tabela e prepara comprovantes| P[Serviços de documentos]
    B -->|Webhook| N[n8n]
    N -->|Análise dos comprovantes| IA[Serviço de IA configurado]
    IA --> N
    N -->|Dados identificados| B
    B -->|Validação de horas e DOCX| D[Documento final]
    D --> F
```

Mais detalhes: [`docs/architecture.md`](docs/architecture.md).

## Tecnologias

| Camada | Tecnologias |
|---|---|
| Frontend | React, Vite, React Router, Bootstrap |
| Backend | Node.js, Express |
| Automação | n8n |
| IA | Integração configurada no nó de análise do workflow |
| Documentos | PDF, DOCX, Poppler, Docxtemplater |
| Infraestrutura | Docker, Docker Compose |
| Testes | Node.js Test Runner |

## Requisitos

- Docker Desktop com Docker Compose.
- Acesso à internet para baixar imagens e dependências.
- Credencial válida para o serviço de IA utilizado no workflow n8n.
- Arquivos PDF de comprovantes e tabela de carga horária.

## Executar localmente

1. Clone o repositório:

   ```bash
   git clone URL_DO_REPOSITORIO
   cd ufra-acc
   ```

2. Crie o arquivo de ambiente:

   ```bash
   cp .env.example .env
   ```

   No PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Inicie os serviços:

   ```bash
   docker compose up --build -d
   ```

4. Confira os serviços:

   ```bash
   docker compose ps
   ```

5. Acesse:

   - Frontend: http://localhost:5173
   - API (health check): http://localhost:3000/api/health
   - n8n: http://localhost:5678

6. Importe `n8n/workflows/gerar-formulario-acc.json` no n8n e configure a credencial de IA exigida pelo nó de análise. Ative o workflow e confirme que a URL do webhook corresponde à variável `N8N_WEBHOOK_URL`.

Para encerrar:

```bash
docker compose down
```

Para remover também os dados persistidos do n8n, faça isso conscientemente; não use `-v` se precisar preservar suas configurações.

## Testes

Na pasta `backend`:

```bash
npm install
npm test
```

Os testes automatizados cobrem serviços de leitura da tabela e cálculo de horas. Consulte [`docs/testing.md`](docs/testing.md).

## Estrutura do repositório

```text
.
├── backend/                 # API, serviços, testes e modelo DOCX
├── frontend/                # Aplicação React
├── n8n/
│   └── workflows/           # Workflow exportado para importação
├── shared/                  # Catálogo de referência compartilhado
├── docs/                    # Documentação e referência normativa
├── docker-compose.yml
├── .env.example
└── README.md
```

## Segurança e privacidade

Os comprovantes acadêmicos podem conter dados pessoais. Antes de utilizar o sistema com documentos reais:

- Não publique arquivos `.env`, credenciais, tokens ou dados de estudantes.
- Não inclua comprovantes reais, documentos preenchidos ou dados pessoais no repositório.
- Restrinja o acesso ao ambiente de piloto.
- Use HTTPS e controles de acesso adequados em qualquer implantação pública.
- Defina política de retenção e exclusão dos arquivos enviados.
- Revise as permissões e os dados armazenados pelo n8n.

Consulte [`SECURITY.md`](SECURITY.md).

## Limitações conhecidas

- O projeto depende de serviços externos e credenciais configuradas pelo operador.
- A análise por IA pode classificar incorretamente documentos; a revisão humana é necessária.
- A tabela oficial deve ser fornecida e conferida pelo usuário. O catálogo estático é fallback para testes e chamadas locais.
- A configuração descrita para Cloudflare Quick Tunnel é temporária e destinada a piloto, não a produção.

## Roadmap sugerido

- [ ] Adicionar autenticação e autorização para estudantes e operadores.
- [ ] Definir política de armazenamento e exclusão dos comprovantes.
- [ ] Adicionar testes de integração para o fluxo completo.
- [ ] Registrar logs sem expor dados pessoais.
- [ ] Revisar acessibilidade e responsividade da interface.
- [ ] Preparar implantação segura para ambiente institucional.

## Contribuição

Consulte [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Licença

Ainda não foi definida uma licença de distribuição. Até que uma licença seja adicionada, todos os direitos permanecem reservados aos respectivos titulares.
