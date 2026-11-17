# Testes

## Testes automatizados do backend

```bash
cd backend
npm install
npm test
```

Os arquivos atuais de teste são:
- `backend/test/activitiesHoursService.test.js`
- `backend/test/activityTableService.test.js`

O README do projeto descreve testes para extração da tabela de referência, limites por categoria e atividade e falhas de leitura.

## Teste manual do ambiente completo

1. Inicie com `docker compose up --build -d`.
2. Verifique `docker compose ps`.
3. Acesse `/api/health` na porta 3000.
4. Abra a interface na porta 5173.
5. Confirme que o workflow está ativo e que a credencial de IA está configurada.
6. Use apenas documentos fictícios ou anonimizados.
7. Confira a classificação, os limites aplicados e o DOCX gerado.
8. Registre problemas sem anexar dados pessoais aos logs públicos.

## Status de validação desta publicação

A organização do repositório e a documentação foram revisadas. Isso não equivale a uma execução de ponta a ponta: o ambiente Docker, as credenciais externas e o workflow n8n precisam ser testados no computador de implantação.
