# Workflow n8n

Arquivo de referência: [`../n8n/workflows/gerar-formulario-acc.json`](../n8n/workflows/gerar-formulario-acc.json).

## Responsabilidade

O workflow recebe os dados do estudante, as páginas dos comprovantes e o catálogo de atividades extraído pelo backend. Em seguida, organiza as páginas, executa a análise configurada, valida e consolida as atividades e aciona a geração do documento.

## Nós identificados no export

1. Receber formulário ACC
2. Organizar páginas do PDF
3. Loop Over Items
4. Analisar comprovante com IA
5. Validar resposta da IA
6. Consolidar atividades e aplicar tabela enviada
7. Gerar documento DOCX
8. Retornar formulário DOCX

## Configuração

1. Importe o JSON no n8n.
2. Configure a credencial solicitada pelo nó de análise de IA.
3. Confira o caminho do webhook e a URL configurada em `N8N_WEBHOOK_URL`.
4. Execute um teste com documentos fictícios ou anonimizados.
5. Confirme que a resposta é um DOCX válido.

Não exporte credenciais ou dados pessoais para o repositório. Após alterar o workflow, exporte uma cópia sanitizada para manter a documentação atualizada.
