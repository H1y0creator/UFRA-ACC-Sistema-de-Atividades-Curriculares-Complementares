# Política de segurança

## Comunicação de vulnerabilidades

Não publique detalhes de vulnerabilidades exploráveis em issues públicas. Entre em contato diretamente com os mantenedores do repositório por um canal privado disponível no perfil do projeto.

## Dados sensíveis

Este sistema pode processar documentos acadêmicos com dados pessoais. Ao reportar bugs, use exemplos fictícios ou anonimizados. Nunca anexe comprovantes reais, tokens, senhas ou arquivos de ambiente.

## Recomendações para implantação

- Proteger a interface, API e editor n8n com autenticação e controle de acesso.
- Utilizar HTTPS em ambientes acessíveis externamente.
- Restringir origens CORS e endpoints públicos.
- Limitar tamanho e tipo de arquivo e validar conteúdo recebido.
- Definir retenção, armazenamento seguro e exclusão dos documentos.
- Não registrar conteúdo integral de comprovantes em logs.
