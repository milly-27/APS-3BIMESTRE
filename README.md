# Jogo da Forca

Aplicação web do jogo da Forca desenvolvida em React e integrada ao Supabase. O projeto permite jogar sozinho ou em salas multiplayer, consultar o ranking compartilhado e autenticar usuários para registrar pontuações.

## Funcionalidades

- Navegação por rotas com React Router.
- Menu principal, jogo solo, salas multiplayer e ranking.
- Cadastro, login, logout e manutenção da sessão.
- Sessão anônima para jogadores convidados.
- Pontuação pendente em memória até o usuário autenticado concluir o registro.
- Ranking público por dificuldade.
- Recorde individual por dificuldade.
- Comunicação de salas em tempo real pelo Supabase.
- Página para endereço inexistente com mensagem de erro 404.
- Validação dos formulários de autenticação com Zod.

## Tecnologias utilizadas

- React.
- React Router.
- Supabase Auth.
- Banco de dados PostgreSQL do Supabase.
- Supabase Realtime.
- Zod.
- Vite.
- CSS.
- Node.js `node:test` para testes automatizados.

## Estrutura principal

```text
src/
├── aplicacao/
│   ├── Aplicacao.jsx
│   ├── Aplicacao.css
│   ├── componentes/
│   ├── ganchos/
│   └── paginas/
├── biblioteca/
│   └── clienteSupabase.js
├── funcionalidades/
│   ├── autenticacao/
│   ├── classificacao/
│   ├── configuracoes/
│   ├── jogo/
│   └── salas/
├── estilos/
│   └── estilosGlobais.css
└── pontoDeEntrada.jsx

supabase/
├── rooms.sql
└── leaderboard-per-difficulty.sql
```

## Pré-requisitos

Instale antes de executar o projeto:

- Node.js.
- npm.
- Uma conta no Supabase.

## Instalação

Na raiz do projeto, execute:

```bash
npm install
```

Em vez de `npm install`, o arquivo `package-lock.json` também permite uma instalação reproduzível:

```bash
npm ci
```

## Configuração das variáveis de ambiente

1. Copie o arquivo de exemplo:

```bash
cp .env.example .env
```

2. Preencha o arquivo `.env` na raiz do projeto:

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-publicavel
VITE_APP_URL=http://localhost:5173
```

A URL e a chave publicável podem ser encontradas nas configurações do projeto criado no Supabase.

- `VITE_SUPABASE_URL`: URL da API do projeto Supabase.
- `VITE_SUPABASE_ANON_KEY`: chave publicável destinada ao navegador.
- `VITE_APP_URL`: endereço local ou publicado usado para configurações de redirecionamento da aplicação.

Não utilize uma `service_role key`, chave administrativa ou qualquer segredo privado neste projeto frontend. A variável e o cliente do navegador devem usar apenas a chave publicável.

O arquivo `.env` não deve ser enviado ao GitHub.

## Configuração do Supabase

### 1. Criar o projeto

Crie um projeto no Supabase e copie a URL e a chave publicável dele.

### 2. Habilitar autenticação anônima

Para permitir partidas multiplayer como convidado, habilite **Anonymous sign-ins** no Supabase:

```text
Authentication → Providers → Anonymous
```

Caso essa opção não esteja habilitada, a entrada em salas como convidado não funcionará.

### 3. Executar os scripts SQL

No Supabase, abra o **SQL Editor** e execute o arquivo:

```text
supabase/rooms.sql
```

Esse script prepara as estruturas necessárias para:

- Salas.
- Participantes das salas.
- Banco de palavras.
- Rodadas multiplayer e individuais.
- Ranking das partidas em sala.
- Políticas de segurança de nível de linha.
- Funções RPC utilizadas pela aplicação.
- Publicação das tabelas necessárias no Realtime.

Depois execute:

```text
supabase/leaderboard-per-difficulty.sql
```

Esse script prepara ou complementa a estrutura do ranking individual por dificuldade e cria a função responsável por registrar ou atualizar o recorde.

### 4. Executar os scripts na ordem correta

Execute primeiro `rooms.sql` e depois `leaderboard-per-difficulty.sql`.

Os scripts exigem autenticação ativa para operações protegidas e utilizam `auth.uid()` para associar os registros ao usuário correspondente.

### 5. Configuração de segurança

Os scripts SQL utilizam:

- Row Level Security, conhecido como RLS.
- Políticas públicas de leitura do ranking.
- Funções RPC para operações que dependem do usuário autenticado.
- Verificação de usuário e participantes das salas.
- Impedimento de registro de pontuação individual por usuários anônimos.

O navegador não recebe privilégios administrativos nem chave secreta.

## Executar o projeto

Modo de desenvolvimento:

```bash
npm run dev
```

O Vite exibirá no terminal o endereço local da aplicação, normalmente:

```text
http://localhost:5173
```

## Testes

O projeto possui testes executados pelo Node.js:

```bash
npm test
```

Os testes existentes verificam, por exemplo:

- Validação e normalização do código OTP.
- Regras das dificuldades.
- Pontos da regra do jogo.
- Estruturas das palavras.
- Comparação de pontuações.

## Criar build de produção

```bash
npm run build
```

Uma build concluída gera os arquivos estáticos no diretório:

```text
dist/
```

Para visualizar localmente a build gerada:

```bash
npm run preview
```

## Verificação antes da entrega

Antes da publicação, confirme:

1. `npm ci` é executado sem erro.
2. `npm test` encontra todos os testes aprovados.
3. `npm run build` gera a pasta `dist`.
4. O cadastro cria uma conta no Supabase.
5. O login mantém a sessão após atualizar a página.
6. O logout encerra a sessão.
7. Uma pessoa não autenticada consegue jogar.
8. Uma pessoa não autenticada não consegue criar um novo recorde individual.
9. Após o login, uma pontuação pendente é registrada no Supabase.
10. A pontuação inferior não substitui um recorde melhor.
11. O ranking continua disponível após atualizar a página.
12. O endereço inexistente exibe a página 404.

## Publicação

### Publicação no Netlify

O projeto já possui o arquivo `netlify.toml`, configurado com:

- Comando de build: `npm run build`.
- Diretório publicado: `dist`.
- Versão do Node.js utilizada pelo deploy: 22.
- Redirecionamento das rotas React para `index.html`.

No Netlify, configure as seguintes variáveis em **Site configuration → Environment variables**:

```text
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-publicavel
VITE_APP_URL=https://seu-sitio.netlify.app
```

Depois configure o endereço publicado no Supabase, quando necessário para confirmação de e-mail, em:

```text
Authentication → URL Configuration
```

### Endereço da aplicação publicada

> Publique primeiro no Netlify. Depois, substitua este espaço pelo endereço real:

```text
https://SEU-SITE.netlify.app
```

### Recomendações para a publicação

- Configure as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no ambiente da plataforma de publicação.
- Também configure `VITE_APP_URL` com o endereço final da aplicação.
- Verifique se a plataforma está configurada para redirecionar todas as rotas da aplicação para `index.html`, já que o React Router utiliza navegação SPA.
- Execute uma nova build após configurar as variáveis.
- Confirme no Supabase se a URL publicada está nas configurações de redirecionamento ou URLs permitidas, caso alguma etapa de autenticação dependa disso.

## Fluxo de autenticação

1. O usuário cria uma conta informando nome, e-mail e senha.
2. O Supabase Auth cria o usuário e pode exigir confirmação do e-mail conforme a configuração do projeto.
3. O login envia e-mail e senha para o Supabase.
4. O Supabase retorna uma sessão.
5. O `AuthContext` guarda essa sessão para os componentes React.
6. Ao atualizar a página, `getSession()` recupera a sessão existente.
7. `onAuthStateChange()` acompanha entradas, saídas e alterações da sessão.
8. O logout chama `signOut()` e limpa a sessão local compartilhada.

## Fluxo de pontuação

1. O usuário termina uma partida sozinho ou em uma sala.
2. O resultado fica temporariamente armazenado em `pendingScore` no contexto.
3. Jogadores convidados veem a opção de entrar ou criar uma conta.
4. Após autenticar-se, o usuário é redirecionado para concluir o registro.
5. A função salva o nome de exibição escolhido, dificuldade, tempo e erros.
6. O módulo de serviço chama uma função RPC do Supabase.
7. A função SQL associa o resultado ao `auth.uid()` e atualiza somente quando a nova pontuação supera o recorde anterior.
8. O ranking consulta os registros persistidos no banco.

Os resultados não dependem de `localStorage`.

## Fluxo de uma sala

1. O usuário abre a opção de criar ou entrar em sala.
2. Ao criar sala, o frontend chama a função RPC `create_room`.
3. O servidor cria a sala com código hexadecimal de seis caracteres.
4. O usuário que criou a sala é registrado como anfitrião e participante.
5. Outro usuário entra com o código por `join_room`.
6. O participante é inserido na tabela `room_players`.
7. O anfitrião pode iniciar a partida.
8. A página acompanha mudanças por serviço e Supabase Realtime.
9. Os palpites são enviados por `submit_room_guess`.
10. Todos os participantes acessam o estado atualizado da rodada e o resultado final.

## Organização dos responsáveis pelo projeto

Equipe responsável pelo projeto: Emilly, Gabriele e Julia.

Links de planejamento e protótipo:

- Figma: https://www.figma.com/design/trjXCaswAF2bCvdhXybZC2/Sem-t%C3%ADtulo?node-id=0-1&t=glKQ4WlaXwIkdvTp-1
- Trello: https://trello.com/invite/b/6ab57fe4bc04fc43fd6645a0/ATTI78a1dadda35f24550d99a33bc452aacf894F1DBD/projeto-de-aps
- Protótipo interativo: https://lovable.dev/projects/aa23be63-5c60-59f6-b937-65f19c694dc0?magic_link=mc_a9505d5d-1e04-4c89-b7cc-80e162b13709
- Link do projeto publicado para se divertir: https://mijuga2-0.netlify.app
