# Tabelas de carga horária

Esta pasta guarda os PDFs com o quadro de atividades complementares usado pelo módulo ACC. Para conseguir aplicar a regra correta, o sistema precisa encontrar a tabela correspondente ao ano de ingresso do discente.

## Como nomear os arquivos

Use o ano de ingresso seguido de `.pdf`:

```text
2023.pdf
2024.pdf
2026.pdf
```

O sistema identifica os quatro primeiros dígitos numéricos da matrícula e procura o arquivo com o mesmo nome. Se não encontrar a tabela ou não conseguir interpretá-la, interrompe a solicitação. Não escolhe automaticamente uma tabela de outro ano.

## Requisitos do PDF

O arquivo precisa:

- ser um PDF válido e ter texto selecionável;
- apresentar a tabela completa, com categorias, atividades e limites de horas;
- ter no máximo 15 MB e até 10 páginas;
- corresponder de fato às regras aplicáveis à turma indicada.

O arquivo `2026.pdf` incluído no pacote serve como referência para a edição correspondente. Não o renomeie para outro ano sem confirmar que ele também se aplica àquela turma.

Antes de colocar esses documentos em um repositório público, verifique a origem e se a equipe tem autorização para redistribuí-los. Se não houver autorização, mantenha os PDFs fora do GitHub e combine com a equipe uma forma segura de disponibilizá-los no ambiente local.
