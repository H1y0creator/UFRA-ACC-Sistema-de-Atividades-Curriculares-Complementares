# Configurar o workflow do n8n

O n8n faz a ligação entre o backend e o serviço de IA. No módulo ACC, ele coordena a análise visual dos comprovantes e a etapa de geração do documento.

## Qual arquivo importar?

Use o workflow principal que está versionado no repositório:

```text
n8n/workflows/Workflow_UFRA_ACC_analise_revisao_geracao.json
```

Não importe workflows antigos que utilizem os mesmos caminhos de webhook. Se houver outro fluxo ativo com essas rotas, as requisições podem entrar no workflow errado.

## Primeira configuração

1. Inicie os serviços com `docker compose up --build -d`.
2. Acesse <http://localhost:5678> e conclua a configuração inicial do n8n.
3. Importe o arquivo JSON indicado acima.
4. Abra o nó **Analisar página com OpenAI** e selecione ou crie uma credencial OpenAI.
5. Salve e ative o workflow.
6. Faça um teste pelo frontend usando um PDF preparado para esse fim, sem dados pessoais reais.

A chave da OpenAI deve ser cadastrada diretamente no n8n. Não a escreva no JSON exportado, no `.env.example`, no código-fonte ou em uma mensagem de commit.

## Webhooks utilizados

O workflow recebe duas chamadas principais:

| Método | Caminho | Para que serve |
|---|---|---|
| `POST` | `/webhook/analisar-comprovantes` | Recebe as páginas do PDF, o texto extraído, os dados do discente e o catálogo da turma. Devolve sugestões de atividades em JSON. |
| `POST` | `/webhook/gerar-relatorio` | Recebe as atividades revisadas e confirmadas, além dos dados necessários para gerar o DOCX. |

Dentro da rede do Docker Compose, o backend acessa os webhooks pelos endereços:

```text
http://n8n:5678/webhook/analisar-comprovantes
http://n8n:5678/webhook/gerar-relatorio
```

Use o nome `n8n` porque ele identifica o serviço na rede interna do Compose. Dentro de um container, `localhost` aponta para o próprio container, não para os outros serviços.

## Modelo de IA

O workflow exportado está configurado para usar `gpt-4o` no nó de análise visual. A disponibilidade do modelo e os custos dependem da conta e das condições do serviço OpenAI, que podem mudar. A credencial precisa ser selecionada novamente depois da importação, conforme a configuração da instância.

A análise ajuda a identificar informações nos comprovantes, mas não valida atividades academicamente. O discente deve revisar os dados e o backend aplica novamente as regras de carga horária.

## Cuidados com a instância

- Não envie `n8n/data/` para o GitHub. A pasta pode guardar credenciais, banco local, configurações e histórico.
- Não publique chaves da OpenAI ou tokens.
- Não deixe o editor do n8n exposto diretamente à internet.
- Evite workflows duplicados com os mesmos caminhos.
- Antes de compartilhar uma exportação, confira os nós, URLs, parâmetros e possíveis dados fixados em `pinData`.
- Defina como as execuções e os dados pessoais serão retidos e descartados antes de qualquer piloto com documentos reais.

## Se algo não funcionar

- **Webhook não encontrado:** veja se o workflow está ativo e se o caminho foi digitado corretamente.
- **Erro de credencial:** abra o nó OpenAI e selecione uma credencial válida.
- **Nenhuma atividade identificada:** confira a qualidade do PDF, a existência de texto selecionável, os logs e a resposta do nó de IA. A interface permite revisar e adicionar informações manualmente, mas isso não elimina a necessidade de conferir os comprovantes.
- **DOCX não é retornado:** confira o segundo webhook, os dados de confirmação e a comunicação do n8n com o backend pelo hostname `backend`.
