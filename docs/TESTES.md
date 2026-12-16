# Testes e validação

Os testes ajudam a verificar se as regras do sistema continuam funcionando depois de uma alteração. Antes de entregar uma nova versão, rode os testes automatizados e, quando possível, percorra também o fluxo completo usando documentos fictícios.

## Testes automatizados do backend

Entre na pasta `backend`, instale as dependências e execute:

```bash
npm ci
npm test
```

A suíte usa o recurso `node:test` do Node.js. Entre os comportamentos cobertos estão:

- cálculo dos limites de horas por atividade e dos tetos por categoria;
- rejeição de tipos de atividade que não existem na tabela;
- tratamento de atividades cuja classificação inicial tem baixa confiança;
- leitura e interpretação da tabela de atividades;
- escolha da tabela de acordo com o ano de ingresso, sem recorrer à tabela de outra turma;
- extração de título, instituição, data e carga horária de certificados digitais;
- preferência por informações explícitas no texto do PDF quando a leitura visual não recupera todos os campos.

Na revisão deste pacote, foram registrados **23 testes aprovados e nenhuma falha**. Rode a suíte novamente no seu ambiente antes de cada entrega: mudanças no código, nas dependências ou nas tabelas podem alterar o resultado.

## Verificar o frontend

Na pasta `frontend`, execute:

```bash
npm ci
npm run build
```

O projeto também disponibiliza:

```bash
npm run lint
```

## Teste do fluxo completo

Use dados fictícios e um PDF preparado para teste. Não utilize comprovantes reais de discentes sem autorização e sem os controles de segurança necessários.

1. Inicie os serviços e acesse `GET /api/health` para confirmar que a API está respondendo.
2. Abra o portal em `/` e confira a navegação.
3. Entre no módulo `/acc`.
4. Informe uma matrícula cujo ano de ingresso tenha uma tabela cadastrada.
5. Confira se a aplicação identifica a tabela esperada.
6. Preencha os demais dados obrigatórios e avance.
7. Envie um PDF consolidado válido, respeitando o limite de tamanho e de páginas.
8. Confira as atividades sugeridas pela análise. Se alguma informação não for identificada, observe a mensagem apresentada.
9. Altere pelo menos um campo, revise a classificação e confirme a página do comprovante.
10. Gere o DOCX e abra o arquivo para conferir os dados fictícios, as atividades e as horas calculadas.
11. Repita o teste com um ano sem tabela cadastrada. O sistema deve interromper o fluxo, sem escolher uma tabela diferente.
12. Teste também um PDF inválido, um arquivo acima do limite, um período letivo fora do formato esperado e uma atividade com tipo não reconhecido.

## O que observar durante a demonstração

Ao apresentar o sistema, confira se:

- a tabela usada corresponde ao ano de ingresso e à regra acadêmica aplicável;
- as informações identificadas pela IA aparecem como sugestões;
- o discente consegue revisar e corrigir os dados antes da geração;
- o backend recalcula os limites de horas;
- o DOCX gerado pode ser aberto e conferido;
- as telas de ESO e TCC são apresentadas como protótipos, sem envio real de documentos.

## Evidências para a CTES

Se for necessário registrar os testes, prefira capturas de tela com dados fictícios, o resultado dos testes automatizados, a versão do código, a data e uma breve descrição do ambiente utilizado.

Não inclua no GitHub comprovantes pessoais, dados de alunos, logs que identifiquem usuários, tokens ou credenciais.
