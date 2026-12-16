# Segurança e privacidade

O projeto trabalha com informações acadêmicas e documentos que podem conter dados pessoais. Mesmo durante os testes, é importante ter cuidado com o que é enviado, armazenado ou compartilhado.

## Quais dados passam pelo sistema?

No módulo ACC, o discente informa seus dados de identificação e envia um PDF consolidado de comprovantes. O backend processa o arquivo, extrai texto e imagens e pode encaminhar essas informações ao n8n e ao serviço de IA para análise. Depois da revisão, os dados são usados para gerar o documento Word.

As telas de ESO e TCC também permitem preencher campos e selecionar PDFs, mas, nesta versão, os arquivos não são enviados para um servidor. Essas telas são apenas demonstrações de interface.

## Controles existentes nesta versão

A versão documentada ainda tem limitações importantes:

- não possui login, autenticação, autorização ou perfis de acesso;
- não mantém um banco de dados próprio de discentes ou protocolos;
- não implementa gestão de consentimento, trilha de auditoria ou fluxo de solicitação de exclusão;
- mantém os dados do formulário ACC no fluxo de navegação;
- utiliza arquivos temporários para processar PDFs no backend e os remove ao final do processamento;
- mantém dados locais do n8n em `n8n/data/`, onde podem existir credenciais, configurações e histórico de execução;
- não deve expor a rota interna de geração nem o editor do n8n diretamente à internet.

A retenção dos dados de execução também depende da configuração do n8n e do ambiente em que ele está instalado. Antes de qualquer piloto com documentos reais, a equipe responsável precisa definir e testar como esses dados serão armazenados e descartados.

## Cuidados necessários antes de um uso institucional

Antes de utilizar a aplicação com documentos reais, será necessário discutir e implementar, com os setores responsáveis:

1. A finalidade do tratamento dos dados, as responsabilidades envolvidas e a base legal aplicável.
2. A coleta apenas das informações necessárias para o procedimento aprovado.
3. Autenticação, autorização por perfil, HTTPS e proteção contra acessos indevidos.
4. Restrição de acesso ao editor do n8n e manutenção da API interna fora da exposição pública.
5. Prazos de retenção e descarte de arquivos, execuções, logs, backups e credenciais.
6. As condições de envio dos comprovantes ao provedor de IA e os termos do serviço utilizado.
7. Uso de dados fictícios em desenvolvimento, testes, demonstrações e capturas de tela.
8. Autorização para publicar tabelas, modelos DOCX, logotipos e outros materiais institucionais.
9. Avaliações de segurança, acessibilidade e desempenho.
10. Comunicação clara de que a IA auxilia na leitura dos documentos, mas não substitui a conferência humana nem a decisão institucional.

## O que não deve ir para o GitHub

Antes de cada commit, confira se nenhum destes itens foi incluído:

- arquivos `.env`, chaves de API, tokens ou senhas;
- a pasta `n8n/data/`, bancos SQLite, arquivos WAL/SHM, logs e histórico de execução;
- PDFs reais de discentes, documentos pessoais ou imagens com dados identificáveis;
- dumps, backups e arquivos temporários de processamento.

O `.gitignore` do projeto já prevê a exclusão de arquivos locais e dados do n8n, mas isso não substitui a revisão manual de `git status` antes do commit.

## Sobre este documento

Estas informações descrevem o que foi observado na versão do projeto e apontam cuidados para etapas futuras. Não são um parecer jurídico, uma certificação de segurança ou uma declaração de conformidade com a LGPD.
