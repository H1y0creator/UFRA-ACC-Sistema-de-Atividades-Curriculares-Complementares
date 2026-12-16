# Instalação e operação

Este guia mostra como iniciar o UFRA-ACC em um ambiente local. A configuração descrita é voltada ao desenvolvimento e à demonstração; não representa, por si só, uma implantação institucional pronta para receber documentos reais.

## Antes de iniciar

Você vai precisar de:

- Docker Desktop atualizado, ou Docker Engine com Docker Compose v2;
- conexão com a internet para baixar as imagens e acessar o serviço de IA;
- uma credencial OpenAI configurada no n8n;
- PDFs das tabelas de atividades correspondentes às turmas usadas nos testes.

## Iniciar os serviços

Na raiz do repositório, crie o arquivo `.env` a partir do exemplo:

```bash
cp .env.example .env
```

No PowerShell do Windows:

```powershell
Copy-Item .env.example .env
```

Depois, suba os containers:

```bash
docker compose up --build -d
docker compose ps
```

Com os serviços em execução, os endereços locais são:

- Portal: <http://localhost:5173>
- n8n: <http://localhost:5678>
- Verificação da API: <http://localhost:3000/api/health>

Na primeira execução, acesse o n8n, conclua a configuração inicial, importe o workflow e configure a credencial OpenAI. O procedimento está em [Configuração do n8n](N8N.md).

No Compose desta versão, o frontend e a API ficam vinculados a `127.0.0.1`. Para permitir acesso externo, é necessário planejar também proxy reverso, HTTPS, autenticação, controle de acesso e uma revisão de segurança. Apenas mudar a porta não torna a aplicação segura para uso público.

## Atualizar uma instalação existente

Para obter as alterações mais recentes e reconstruir os serviços:

```bash
git pull
docker compose up --build -d
```

Mantenha os dados locais do n8n durante a atualização. Eles ficam em `n8n/data/` e podem incluir credenciais e configurações da instância. Essa pasta não deve ser versionada no Git; se precisar de backup, faça-o em local seguro e com acesso restrito.

## Encerrar os serviços

```bash
docker compose down
```

Esse comando encerra os containers, mas não remove o diretório local de dados do n8n. Evite usar `docker compose down -v` sem entender o impacto sobre volumes e dados persistentes.

## Túnel temporário para demonstração

O Compose inclui um serviço opcional `cloudflared`, disponível pelo profile `tunnel`. Para iniciar um Quick Tunnel:

```bash
docker compose --profile tunnel up -d cloudflared
docker compose logs -f cloudflared
```

O endereço `trycloudflare.com` é temporário, e o computador precisa continuar ligado e conectado. O túnel aponta para o frontend; não publique diretamente as portas da API ou do editor do n8n.

**Atenção:** um Quick Tunnel não oferece autenticação. Não compartilhe o endereço para receber documentos reais sem uma avaliação de segurança e sem os controles aprovados pela instituição.

Para parar o túnel:

```bash
docker compose stop cloudflared
```

## Executar sem Docker (desenvolvimento)

Para rodar os serviços diretamente na máquina, instale Node.js 22, npm e Poppler. O Poppler é utilizado pelo backend para ler e converter páginas de PDFs.

Em um terminal, inicie o backend:

```bash
cd backend
npm ci
npm test
npm run dev
```

Em outro terminal, inicie o frontend:

```bash
cd frontend
npm ci
npm run dev
```

A configuração de proxy do Vite está preparada para o hostname `backend`, usado na rede do Docker Compose. Fora do Docker, ajuste temporariamente o destino em `frontend/vite.config.js` para `http://localhost:3000`, ou configure uma URL de API acessível pelo navegador. Revise a alteração antes de fazer commit para não enviar uma configuração local por engano.
