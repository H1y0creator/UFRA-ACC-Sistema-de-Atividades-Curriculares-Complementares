# Workflows do n8n

O n8n coordena as etapas de análise dos comprovantes e geração do documento do módulo ACC. Para esta versão, o workflow que deve ser importado é:

```text
workflows/Workflow_UFRA_ACC_analise_revisao_geracao.json
```

Depois de importar o arquivo, abra o nó de análise visual e configure nele uma credencial OpenAI válida. Em seguida, ative o workflow e confira se os caminhos abaixo estão disponíveis:

- `/webhook/analisar-comprovantes`
- `/webhook/gerar-relatorio`

Evite manter outro workflow ativo com os mesmos caminhos. Isso pode causar conflito e fazer com que as requisições cheguem ao fluxo errado.

A pasta `data/` guarda os dados locais da instância do n8n. Ela pode conter credenciais, banco de dados, configurações e histórico de execução. Por esse motivo, não deve ser enviada ao GitHub.

O passo a passo de importação e configuração está em [Configuração do workflow n8n](../docs/N8N.md).
