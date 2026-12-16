# Como contribuir com o projeto

Este repositório reúne uma aplicação em desenvolvimento para apoiar atividades acadêmicas relacionadas à CTES. Se você vai corrigir um problema, melhorar uma tela ou trabalhar em alguma funcionalidade, estas orientações ajudam a manter o código organizado e facilitam a revisão das mudanças.

## Antes de começar

1. Faça um fork ou clone do repositório, de acordo com as permissões da equipe.
2. Crie uma branch para trabalhar sem alterar diretamente a versão principal:

   ```bash
   git switch -c docs/descricao-da-alteracao
   ```

3. Instale as dependências da parte que pretende modificar (`backend` ou `frontend`).
4. Dê uma olhada nos arquivos de `docs/`, principalmente se a mudança envolver regras acadêmicas, processamento de PDFs ou integração com o n8n.

## Durante o desenvolvimento

Alguns cuidados são especialmente importantes neste projeto:

- Prefira commits pequenos, que expliquem uma mudança por vez.
- Evite misturar uma refatoração grande com alterações nas regras de cálculo.
- Mantenha as responsabilidades do frontend, backend e workflow n8n bem separadas.
- Não considere os valores calculados no navegador como definitivos. O backend deve validar e recalcular as horas.
- Não use a tabela de uma turma diferente quando a tabela correspondente não estiver disponível.
- Trate os resultados da IA como sugestões que precisam ser revisadas.
- Se mudar uma rota, regra, limite ou configuração, atualize também a documentação e os testes relacionados.
- Use dados fictícios nos testes, exemplos e capturas de tela.

## Rode os testes antes de enviar

Se você alterou o backend, entre na pasta `backend` e execute:

```bash
npm ci
npm test
```

Se trabalhou no frontend, execute:

```bash
cd frontend
npm ci
npm run build
npm run lint
```

Quando a mudança afetar o fluxo completo, siga também o roteiro de [Testes e validação](docs/TESTES.md).

## Mensagens de commit

Para facilitar a leitura do histórico, a equipe pode usar estes prefixos:

- `docs:` quando a mudança for na documentação;
- `feat:` para uma funcionalidade nova;
- `fix:` para corrigir um problema;
- `refactor:` para reorganizar o código sem alterar o comportamento esperado;
- `test:` para incluir ou ajustar testes;
- `chore:` para tarefas de configuração e manutenção.

Exemplo:

```bash
git add README.md docs/ CONTRIBUTING.md
git commit -m "docs: atualiza documentação do UFRA-ACC"
```

## Antes de abrir um Pull Request

Confira se:

- [ ] A descrição explica o que mudou e por quê.
- [ ] Os testes relacionados foram executados.
- [ ] A documentação acompanha o comportamento novo.
- [ ] Nenhum arquivo `.env`, token, senha ou credencial foi incluído.
- [ ] Não há banco local, log de execução ou documento pessoal no commit.
- [ ] Os PDFs e materiais institucionais têm origem e autorização de uso verificadas.
- [ ] As telas de ESO e TCC continuam identificadas como protótipos, caso ainda não tenham integração real.

A ideia é que qualquer pessoa da equipe consiga entender a mudança, revisar o que foi feito e continuar o trabalho sem depender de explicações que ficaram apenas em conversas.
