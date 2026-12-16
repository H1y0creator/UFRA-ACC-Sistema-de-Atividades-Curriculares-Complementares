# Frontend

A interface do UFRA-ACC foi construída com React e Vite. É nela que o usuário acessa o portal, navega entre os módulos e utiliza o fluxo de Atividades Complementares Curriculares.

## Executar durante o desenvolvimento

Na pasta `frontend`, instale as dependências:

```bash
npm install
```

Depois, inicie o servidor local:

```bash
npm run dev
```

O Vite exibirá no terminal o endereço em que a aplicação está disponível.

## Verificar a versão

Para gerar a versão de produção:

```bash
npm run build
```

O projeto também disponibiliza o comando de análise estática:

```bash
npm run lint
```

As páginas ficam em `src/pages`, os componentes reutilizáveis em `src/components` e a comunicação com a API é centralizada em `src/services`.

Para executar a aplicação completa com backend e n8n, consulte o README da raiz do repositório.
