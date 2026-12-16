# Protótipos de ESO e TCC

Além do módulo de Atividades Complementares, o portal inclui telas que demonstram como poderiam funcionar os formulários de protocolo de ESO e TCC. Nesta versão, essas telas são protótipos visuais: ajudam a apresentar e discutir os fluxos, mas ainda não fazem o envio institucional dos documentos.

## Onde encontrar as telas

- `/` — página inicial do portal, com acesso aos módulos.
- `/acc` — fluxo de Atividades Complementares Curriculares.

## Tela de ESO

A interface apresenta os 13 anexos indicados na referência visual do projeto. Para cada item, é possível selecionar um PDF, visualizar o nome e o tamanho do arquivo e removê-lo ou substituí-lo.

## Tela de TCC

A tela permite alternar entre duas situações:

- **Matrícula no TCC I:** apresenta o tipo de matrícula/solicitação e o campo para justificativa.
- **Entrega de documentação do TCC:** apresenta o envio do documento principal.

As duas etapas incluem campos para os dados do discente, e-mail, nome do orientador e membros da banca. A interface permite informar até três membros.

## O que ainda não está conectado

Por enquanto, os arquivos selecionados ficam apenas no navegador. Eles não são enviados à CTES, à coordenação, ao orientador ou à banca. Também não há autenticação, banco de dados, envio de e-mail, armazenamento permanente ou geração de número de protocolo.

As validações exibidas servem para demonstrar a navegação e o preenchimento dos formulários. Não representam o recebimento ou a aprovação de uma solicitação.

## Executar a interface

Na pasta `frontend`, rode:

```bash
npm install
npm run dev
```

Para iniciar também o backend e os serviços de automação, siga as instruções do README principal.

## Relação com o módulo ACC

O fluxo de ACC continua disponível em `/acc`. Diferentemente das telas de ESO e TCC, ele possui integração com o backend e com o n8n para analisar os comprovantes, permitir a revisão das atividades e gerar um arquivo DOCX. Mesmo assim, o documento gerado não é um protocolo oficial nem uma homologação da CTES.
