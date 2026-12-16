# UFRA-ACC — Portal de Apoio a Protocolos Acadêmicos

O UFRA-ACC é um projeto acadêmico desenvolvido para apoiar a organização de documentos e alguns procedimentos relacionados à vida acadêmica. Esta versão reúne um portal de acesso aos módulos de ACC, ESO e TCC. A proposta é facilitar a preparação das informações e demonstrar como parte desse trabalho pode ser automatizada.

O projeto foi preparado para estudo, demonstração e avaliação técnica no contexto da CTES. **Ele não é um sistema institucional oficial da UFRA e não substitui os procedimentos, formulários ou decisões da Comissão.**

## O que já funciona nesta versão?

| Módulo | Como está hoje |
|---|---|
| Portal acadêmico | Reúne os acessos aos módulos disponíveis. |
| ESO | Protótipo de interface para preencher informações e selecionar os anexos. |
| TCC | Protótipo de interface para demonstrar formulários de matrícula e entrega de documentação. |
| ACC | Fluxo implementado para consultar a tabela da turma, analisar comprovantes, revisar as informações e gerar um documento Word. |

Os módulos de ESO e TCC ainda não enviam documentos à CTES. Os arquivos selecionados permanecem no navegador e não são protocolados nem armazenados no sistema. Já o módulo ACC permite gerar um DOCX editável, mas esse arquivo ainda precisa ser conferido e encaminhado pelo procedimento institucional vigente. A geração não significa aprovação ou homologação das atividades.

## Conheça o fluxo de ACC

O módulo de Atividades Complementares Curriculares foi pensado para reduzir o trabalho de organizar os comprovantes e preencher o formulário. O fluxo funciona assim:

1. O discente informa seus dados. O sistema utiliza os quatro primeiros dígitos numéricos da matrícula para identificar o ano de ingresso.
2. A aplicação procura a tabela de atividades correspondente àquele ano. Se não encontrar o arquivo, interrompe o processo em vez de usar a tabela de outra turma.
3. O discente envia um único PDF com os comprovantes.
4. O backend extrai o texto e prepara as páginas para análise. O n8n coordena o envio das informações ao serviço de IA.
5. A aplicação apresenta os dados identificados para que o discente possa corrigir, classificar e confirmar as atividades.
6. Depois da revisão, o backend aplica novamente as regras de carga horária e gera o arquivo DOCX.

A inteligência artificial ajuda a identificar informações nos documentos, mas pode cometer erros ou deixar campos em branco. Por isso, a revisão humana faz parte do fluxo e não deve ser ignorada.

## Tecnologias utilizadas

- **Frontend:** React, Vite, React Router, Axios e Bootstrap.
- **Backend:** Node.js, Express e Multer.
- **Leitura de PDFs:** Poppler.
- **Geração de documentos:** docxtemplater, docx e pizzip.
- **Automação e IA:** n8n e integração com OpenAI.
- **Ambiente local:** Docker Compose.

Se quiser entender como essas partes trabalham juntas, consulte [Arquitetura e fluxo de dados](docs/ARQUITETURA.md).

## O que você precisa para executar

Para subir o ambiente completo, tenha instalado:

- Docker Desktop com Docker Compose v2, ou Docker Engine com o plugin Compose;
- acesso à internet para baixar as imagens e utilizar o serviço de IA;
- uma credencial da API OpenAI, configurada diretamente no n8n;
- os PDFs das tabelas de atividades aplicáveis às turmas que serão utilizadas nos testes.

Para executar frontend e backend fora do Docker, também será necessário Node.js 22 (ou versão compatível) e Poppler instalado no ambiente do backend.

## Como iniciar o projeto

Primeiro, clone o repositório e entre na pasta:

```bash
git clone <URL-DO-REPOSITORIO>
cd <PASTA-DO-REPOSITORIO>
```

Crie seu arquivo local de configuração a partir do exemplo:

```bash
cp .env.example .env
```

No PowerShell do Windows, use:

```powershell
Copy-Item .env.example .env
```

Depois, inicie os serviços:

```bash
docker compose up --build -d
```

Quando os containers estiverem prontos, os endereços locais são:

- Portal: <http://localhost:5173>
- n8n: <http://localhost:5678>
- Verificação da API: <http://localhost:3000/api/health>

A primeira execução do n8n exige uma configuração inicial. Importe o workflow principal indicado em `n8n/workflows/` e configure a credencial OpenAI seguindo o guia [Configuração do n8n](docs/N8N.md).

Para acompanhar o que está acontecendo nos serviços:

```bash
docker compose logs -f frontend backend n8n
```

Para encerrar:

```bash
docker compose down
```

## Tabelas de atividades

As tabelas ficam em `backend/data/tabelas-horas/`. Cada arquivo deve usar o ano de ingresso como nome, seguido de `.pdf`. Por exemplo:

```text
backend/data/tabelas-horas/
├── 2023.pdf
└── 2026.pdf
```

O sistema procura o arquivo que corresponde ao ano identificado na matrícula. Não renomeie uma tabela para outro ano apenas para fazê-la aparecer: confirme antes se aquela versão realmente se aplica à turma. Os arquivos também precisam atender aos requisitos descritos em `backend/data/tabelas-horas/README.md`.

Antes de publicar PDFs institucionais no GitHub, confirme se há autorização para redistribuí-los. Se não houver, mantenha-os fora do repositório e explique no README como a equipe responsável pode adicioná-los localmente.

## Como executar os testes

Na pasta `backend`, instale as dependências e rode a suíte automatizada:

```bash
npm ci
npm test
```

Para verificar a compilação do frontend:

```bash
cd frontend
npm ci
npm run build
```

O roteiro de testes manuais e os principais cenários estão em [Testes e validação](docs/TESTES.md).

## Organização das pastas

```text
.
├── backend/          # API, regras de negócio, PDFs e geração do DOCX
├── frontend/         # Portal e interfaces dos módulos
├── n8n/              # Workflow de automação versionado
├── docs/             # Documentação técnica e orientações de uso
├── shared/           # Arquivos compartilhados pelo projeto
├── docker-compose.yml
└── .env.example
```

## Documentação

- [Arquitetura e fluxo de dados](docs/ARQUITETURA.md)
- [Rotas da API](docs/API.md)
- [Configuração do n8n](docs/N8N.md)
- [Instalação e operação](docs/IMPLANTACAO.md)
- [Testes e validação](docs/TESTES.md)
- [Segurança e privacidade](docs/SEGURANCA-E-PRIVACIDADE.md)
- [Protótipos de ESO e TCC](docs/PROTOCOLO-ACADEMICO-PROTOTIPO.md)
- [Como contribuir](CONTRIBUTING.md)
- [Histórico de alterações](CHANGELOG.md)

## Pontos que ainda precisam de atenção

Esta versão não possui autenticação, perfis de acesso ou banco de dados próprio para discentes e protocolos. A análise por IA depende da qualidade dos documentos e precisa ser conferida. Os módulos ESO e TCC são apenas protótipos de interface. Antes de qualquer uso institucional, ainda será necessário avaliar segurança, privacidade, infraestrutura, acessibilidade e as regras de governança dos dados.

O código está disponível para estudo e colaboração. Sua publicação não significa que a aplicação tenha sido adotada, homologada ou oficialmente mantida pela Universidade Federal Rural da Amazônia.
