# AGENTS.md · site-institucional (front-end do Argos)

Guia para agentes de IA (e para pessoas) que trabalham neste repositório. Descreve o que o projeto é, como rodar, as convenções que o código já segue, o contrato com o back-end e as armadilhas conhecidas. **Leia as seções 1 a 5 antes de alterar qualquer coisa** e a seção 13 antes de abrir um commit.

Idioma: código, textos da interface, mensagens de erro, commits e documentação são em **português do Brasil**. Responda e escreva no mesmo idioma.

---

## 1. O que é este projeto

Front-end do projeto **Argos**, uma plataforma de monitoramento de equipamentos de rede Cisco (switches, firewalls, roteadores) para empresas clientes. O repositório reúne:

- o **site institucional** (`src/index.html`): apresentação da empresa, do produto, equipamentos monitorados, FAQ e contato;
- as **telas da plataforma**: login, cadastro e painéis para três perfis, **super**, **gerente** e **analista**.

É um **site estático**: HTML + JavaScript puro (sem framework e sem bundler) + **Tailwind CSS v4** compilado por CLI. Não há renderização no servidor. Os dados vêm da API REST do back-end `web-data-viz`, autenticada com JWT.

| Item | Detalhe |
|---|---|
| HTML / JS | Puros. Cada tela é um `.html` com seu(s) `.js` incluído(s) por `<script defer>` |
| CSS | Tailwind CSS 4 (`@tailwindcss/cli`), entrada em `src/input.css`, saída em `src/output.css` |
| Gráficos | Chart.js por CDN (jsDelivr) |
| Fontes | Poppins, Space Grotesk, JetBrains Mono (arquivos locais em `src/assets/fonts/`; Poppins também pelo Google Fonts) |
| Servidor (produção) | nginx (`nginx:alpine`), via Docker |
| Node | 20 (só para compilar o Tailwind no build) |
| Testes | **Não há testes automatizados** |
| Lint / formatter | **Não há** |

### Onde este repositório se encaixa

```
site-institucional (ESTE REPO, navegador)
        │  HTTP + Authorization: Bearer <JWT>
        ▼
web-data-viz (API Node.js) ──► MySQL argos_db  e  S3 (métricas)
        │
        └──► java-spring-email ──► e-mail com token de cadastro
```

| Repositório | Relação com este |
|---|---|
| `web-data-viz` | **Back-end que este site consome.** O contrato de rotas e de campos está na seção 8 |
| `java-spring-email` | Envia o e-mail com o token que a pessoa digita em `cadastro.html` (a logo do e-mail é servida deste repo pelo GitHub: `src/assets/logos/Argos-logo_breto.png`) |
| `java-jira` | Gera os alertas e chamados que as telas exibem |

---

## 2. Comandos

```bash
npm install        # instala as dependências
npm run dev        # Tailwind em modo watch: lê src/input.css e atualiza src/output.css
```

Para abrir o site, **sirva a raiz do repositório por HTTP** em outro terminal (não abra os `.html` por duplo clique):

```bash
npx serve .                    # ou
python3 -m http.server 5500
# depois acesse http://localhost:5500/src/index.html
```

- Não existe `npm test`: o script `test` do `package.json` é o padrão do `npm init` e só falha. **Não invente** `npm test`, `npm run build` nem `npm run lint`, e não diga que "os testes passaram".
- Verificação de sintaxe de um JS alterado: `node --check caminho/do/arquivo.js` (funciona para arquivos que só usam APIs do navegador, pois só checa a sintaxe).
- O back-end `web-data-viz` precisa estar no ar no endereço de `API_URL` (padrão `http://localhost:8080`) para as telas logadas funcionarem.
- Verificar visualmente no navegador é a forma real de validar uma mudança de tela. Se você não consegue abrir o navegador, diga isso ao usuário em vez de afirmar que a tela foi testada.

---

## 3. Estrutura do projeto

```
site-institucional/
├── Dockerfile / .dockerignore
├── package.json                    # dependências e o script "dev"
├── output.css                      # CSS gerado, cópia antiga na raiz
├── dist/output.css                 # cópia antiga (o Docker gera outra no build)
└── src/
    ├── index.html                  # Site institucional (página inicial)
    ├── usuarios.html               # Gerenciar usuários (perfil super)
    ├── input.css                   # Entrada do Tailwind: fontes, tema e animações
    ├── output.css                  # CSS gerado pelo Tailwind (versionado)
    ├── js/
    │   ├── api.js                  # API_URL, token, guardas de perfil, apiFetch()
    │   └── script.js               # Login, cadastro, criação de usuário, menu, FAQ
    ├── assets/                     # fonts, icons, images, logos
    └── html/
        ├── login.html, cadastro.html
        ├── gerente/                # Perfil gerente
        │   ├── home.html, relatorio.html, script.js (sidebar + relatório)
        │   ├── previsoes/          # previsoes.js, calculos-previsoes.js, previsoes-dados.json
        │   ├── chamados/           # index.html, script.js (lista única, sem tela de detalhe)
        │   ├── empresas/           # CRUD de empresas; equipamentos/ e equipamentos/componentes/
        │   ├── funcionarios/
        │   └── configuracoes/
        └── analista/               # Perfil analista
            ├── home/
            │   ├── IndividualJoao/ # home e lista de equipamentos usadas após o login
            │   ├── equipamento.html/.js, equipamento-mock.json
            │   └── relatorio.html, script.js
            └── configuracao/
```

Regras de organização:

- Cada tela mora na pasta do **perfil** dela (`gerente/` ou `analista/`) e tem o **seu próprio `script.js`** (ou nome equivalente) ao lado do `.html`.
- Código compartilhado entre telas fica em `src/js/` (`api.js` é a base de tudo que fala com o back-end).
- Imagens, ícones e fontes ficam em `src/assets/`. Não use imagens de URL externa, exceto as já existentes (Google Fonts e jsDelivr).

### Telas por perfil

| Perfil | Telas |
|---|---|
| Visitante | `index.html`, `html/login.html`, `html/cadastro.html` |
| `super` | `usuarios.html` (convida gerentes) |
| `gerente` | `gerente/home.html`, `previsoes/`, `empresas/` (+ equipamentos e componentes), `funcionarios/`, `chamados/`, `relatorio.html`, `configuracoes/` |
| `analista` | `analista/home/IndividualJoao/home.html` (home), `equipamentos.html`, `equipamento.html`, `relatorio.html`, `configuracao/` |

---

## 4. Convenções de HTML

Todas as telas logadas seguem o mesmo esqueleto. **Copie de uma tela existente do mesmo perfil** em vez de escrever do zero:

```html
<!DOCTYPE html>
<html lang="pt-BR">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="shortcut icon" href="../../assets/logos/Argos-logo_branco.png" type="image/png">
    <title>Argos (Gerente) - Home</title>

    <link rel="stylesheet" href="../../output.css">
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;700&display=swap" rel="stylesheet">

    <script src="../../js/api.js" defer></script>
    <script src="./script.js" defer></script>
</head>

<body class="min-h-screen lg:h-screen w-full flex bg-main-blue text-white font-poppins overflow-x-hidden lg:overflow-hidden">
    <!-- botão hambúrguer (mobile) + overlay + <aside id="sidebar"> + conteúdo -->
</body>
</html>
```

- `lang="pt-BR"`, `charset` UTF-8 e `viewport` em toda página.
- **Título:** `Argos (<Perfil>) - <Tela>` nas telas logadas.
- **Ordem dos scripts, sempre com `defer`:** primeiro `api.js`, depois o script da tela. Os scripts da tela usam funções do `api.js` (`apiFetch`, `exigirGerente`, ...), então a ordem importa.
- **Inclua `api.js` uma única vez por página.** Ele declara `const`s globais (`API_URL`, `BASE_JS`, `LOGIN_URL`); incluir duas vezes causa erro de redeclaração. Já houve um commit corrigindo isso.
- **Caminhos relativos mudam com a profundidade da pasta.** Conte os `../` a partir do arquivo novo até `src/` (por exemplo, `../../output.css` em `html/gerente/`, `../../../output.css` em `html/gerente/empresas/`). Confira abrindo a página no navegador e olhando o console por 404.
- **A sidebar é copiada em cada página** (não há componente compartilhado). A tela ativa é marcada no link com `text-light-blue border-light-blue bg-light-blue/5` e as demais com `text-white/70 border-transparent hover:...`. **Se mudar um item de menu, altere em todas as páginas do perfil**: busque pelo texto do link com `grep` para achar todas.
- IDs de elementos que o JS usa ficam em **snake_case ou kebab-case** conforme o padrão da tela (`foto_usuario`, `nome_title`, `btn-hamburguer`, `sidebar-overlay`). Não renomeie um `id` sem procurar quem o referencia no JS.
- Imagens sempre com `alt` descritivo ("Logo da Argos").

---

## 5. Convenções de CSS e Tailwind

- **Estilize com classes utilitárias do Tailwind no HTML.** CSS próprio só em `src/input.css`, e só para o que o Tailwind não cobre (`@font-face`, `@keyframes`, máscaras, bordas em gradiente).
- **`src/output.css` é gerado.** Nunca edite à mão. Depois de adicionar classes novas no HTML ou no JS, rode `npm run dev` (ou o comando de build) para regenerar. Classes que não existirem no `output.css` **simplesmente não têm efeito**, e é o primeiro suspeito quando "o estilo não pegou".
- O Tailwind só gera as classes que encontra **escritas por inteiro** nos arquivos. **Não monte nomes de classe por concatenação** (`"bg-" + cor`), porque a classe não será gerada. Escreva a classe completa (`"bg-red-500"`).
- **Tokens do tema** (definidos em `@theme` no `input.css`). Prefira-os a cores soltas:

  | Token | Uso | Valor |
  |---|---|---|
  | `main-blue` | Fundo das telas | `#09121B` |
  | `light-blue` | Destaque, links ativos | `#03C8FF` |
  | `main-purple` | Avatar, gradientes | `#251E47` |
  | `off-white` | Fundos claros | `#f6f6f6` |
  | `card` | Fundo de cartões | `#0D1924` |
  | `font-poppins`, `font-space-grotesk`, `font-jet-brains` | Fontes | |

  O código atual tem muitas cores escritas como `bg-[#0D1924]`. Em código **novo**, use `bg-card` e os outros tokens. Não reescreva as telas antigas só para trocar.
- **Visual:** tema escuro. Fundo `bg-main-blue`, texto `text-white` e secundário `text-white/60` ou `text-white/70`, bordas `border-white/10`, destaque `light-blue`. Mantenha esse padrão visual.
- **Responsivo é obrigatório.** O layout usa o breakpoint `lg:` (sidebar fixa em telas grandes e menu hambúrguer no celular). Toda tela nova precisa funcionar em celular e em desktop.
- Transições: classe utilitária `transition-element` (definida no `input.css`). Animações já existentes: `animate-scroll`, `marquee-mask`, `gradient-border`.
- **Há três cópias de CSS compilado** (`output.css` na raiz, `dist/output.css` e `src/output.css`) e as páginas apontam para `src/output.css` (e, em uma, para `/src/output.css`). Só a cópia de `src/` é a válida. As outras são antigas; **não use nem atualize** a da raiz e a de `dist/` (o Docker recria `dist/` no build).

---

## 6. Convenções de JavaScript

### Estilo

- **JavaScript de navegador, sem módulos.** Nada de `import/export`, `require`, TypeScript ou bundler. Os scripts são carregados por `<script defer>` e compartilham o escopo global da página.
- **Cuidado com colisão de nomes globais.** Um `const`/`let`/`function` no topo de um script vale para a página inteira. Dois scripts da mesma página que declarem o mesmo nome (`modal`, `sidebar`, `dados`) quebram com `SyntaxError`/sobrescrita. Antes de declarar um nome global novo, procure por ele nos outros scripts carregados na mesma página (incluindo `api.js`).
- Nomes de funções e variáveis em **camelCase, em português** (`carregarListaEmpresas`, `abrirModalExcluir`, `criarCardEmpresa`). Prefixos usuais: `carregar...`, `criar...`, `abrir.../fechar...`, `exibir...`, `inicializar...`.
- `async/await` com `try/catch`. Prefira `const`/`let`; não troque os `var` antigos só por estilo.
- Indentação de 4 espaços. Siga o estilo do arquivo em que está editando.
- Funções `escrever...`/`formatar...` já existentes (`escreverTexto`, `formatarData`, `capitalizar`) são copiadas em vários scripts. Se precisar de uma delas, **veja se já existe no script da tela** antes de criar outra.

### Estrutura de uma tela

O padrão das telas logadas: esperar o DOM, **checar o perfil** e só então carregar dados.

```js
document.addEventListener("DOMContentLoaded", () => {
    // menu hambúrguer da sidebar...
    inicializarPaginaEmpresas();
});

function inicializarPaginaEmpresas() {
    if (!exigirGerente()) return;   // sem token válido de gerente: volta ao login

    carregarListaEmpresas();
    carregarInformacoes();
}
```

- Telas de gerente chamam **`exigirGerente()`**; telas de analista chamam **`exigirAnalista()`**. Toda tela logada nova **precisa** de uma das duas (ou do equivalente) no início, e deve interromper (`return`) se a guarda devolver `false`.
- As guardas são só navegação (UX). A proteção real dos dados está no back-end.
- Uma página pode conter várias telas (lista, informações, edição) selecionadas por `?id=` na URL, como `empresas/`. Siga o padrão da pasta.

### Falando com a API: sempre por `apiFetch`

```js
const resposta = await apiFetch("/funcionarios/listar_funcionarios");
// resposta = { ok, status, dados }

if (!resposta.ok) {
    alert("Não foi possível carregar os funcionários.");
    return;
}
const lista = resposta.dados;
```

- **Use `apiFetch(caminho, opcoes)`** (de `api.js`) em toda chamada autenticada. Ele junta `API_URL`, coloca o `Authorization: Bearer <token>`, devolve `{ ok, status, dados }` e já trata o `401`.
- `fetch` direto para a API só nas rotas **públicas** (`login`, `cadastro`), que já são assim em `js/script.js`.
- **Nunca escreva o endereço do back-end à mão** (`http://localhost:8080`...). Ele existe em um único lugar: `API_URL` em `src/js/api.js`.
- Corpo de `POST`/`PUT`/`DELETE`: `{ method: "POST", body: JSON.stringify({ ... }) }`.
- **Sessão expirada:** quando o back-end devolve `401`, o `apiFetch` limpa o token, redireciona para o login e **lança um erro com `erro.sessaoExpirada === true`**. Nos `catch`, **não mostre alerta** nesse caso:

  ```js
  } catch (erro) {
      if (erro && erro.sessaoExpirada) return;   // já está indo para o login
      alert("Não foi possível conectar ao servidor.");
  }
  ```

- Trate também o caso de o back-end estar fora do ar (`fetch` lança `TypeError`): mostre uma mensagem clara, como as telas atuais ("Não foi possível conectar ao servidor.").

### Montando HTML pela API: cuidado com XSS

Padrão usado nas telas: **monte a estrutura fixa com `innerHTML` e insira o dado vindo da API com `textContent`**:

```js
card.innerHTML = `<span class="text-base font-medium nome-empresa"></span> ...`;
card.querySelector(".nome-empresa").textContent = empresaItem.nome_empresa;
```

- **Nunca interpole texto vindo da API/usuário dentro de `innerHTML`** sem escapar (nome de empresa, e-mail, descrição, mensagem de erro). Use `textContent`, ou os helpers `escapar()` (`previsoes.js`) e `escapeHTML()` (`analista/home/equipamento.js`).
- Valores numéricos de id em atributos (`?id=${empresaItem.id_empresa}`) já são usados assim, mas prefira converter com `Number(...)` quando vierem de fonte não confiável.
- Evite `onclick="..."` inline em código novo; prefira `addEventListener`. (O código antigo usa os dois.)

### Mensagens ao usuário

- O código atual usa `alert()` (cerca de 80 usos) e, no login/cadastro, `exibirMensagemAuth(mensagem)` na própria tela. **Siga o padrão da tela em que está.** Em tela nova de formulário, prefira uma mensagem na própria tela a `alert()`.
- Todas as mensagens em português, claras e sem jargão técnico. Não exponha `erro.message` bruto ao usuário; registre com `console.error` e mostre uma frase amigável.
- Botões que disparam requisição devem ficar desabilitados durante a chamada (veja `alternarCarregamentoBotao` em `js/script.js`) para evitar clique duplo.

### Gráficos (Chart.js)

- Carregados por CDN com `<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js">`. Hoje **9 páginas usam a URL sem versão** (`.../npm/chart.js`) e uma usa a `4.4.1` fixa. Em página nova, **fixe a versão** (`@4.4.1`); não troque a das antigas sem testar.
- O script da tela precisa ser carregado **depois** do Chart.js.
- Ao redesenhar um gráfico, destrua ou atualize a instância anterior em vez de criar outra no mesmo `canvas`.

---

## 7. Autenticação e perfis

Tudo em `src/js/api.js`:

| Função | O que faz |
|---|---|
| `salvarToken(token)` / `obterToken()` | Guarda/lê o JWT em `sessionStorage`, chave `TOKEN` |
| `lerToken()` | Decodifica o payload do JWT: `id`, `role`, `gestor`, `empresa`, `nome`, `exp` |
| `exigirGerente()` | Exige token válido, não expirado e `role === "gerente"`; senão vai ao login |
| `exigirAnalista()` | Exige token válido; se for gerente ou super, redireciona para a página inicial dele |
| `paginaInicialDoCargo(cargo)` | `super` → `usuarios.html`, `gerente` → `gerente/home.html`, demais → home do analista |
| `apiFetch(caminho, opcoes)` | Chamada autenticada; `401` encerra a sessão |
| `sair()` | Apaga o token e volta ao login |

Regras:

- O token fica **só no `sessionStorage`**. Não mova para `localStorage` nem para cookie sem combinar.
- Não decida segurança no front. Esconder um botão para um perfil é conveniência; o back-end é quem autoriza.
- Não registre o token nem a senha no console, em alertas ou em URLs.
- **Fluxo de cadastro:** o `super` convida um gerente em `usuarios.html`; a pessoa recebe um token por e-mail e conclui o cadastro em `cadastro.html` (nome, e-mail, senha e token). Regras de senha validadas no navegador: 8+ caracteres, 1 maiúscula, 1 número e 1 caractere especial (`verifyFields`). Mantenha essas regras alinhadas com o back-end.
- Não existe tela de "esqueci minha senha" no repositório.

---

## 8. Contrato com o back-end (`web-data-viz`)

- Este site é **cliente** da API. Qualquer mudança de rota, método, campo de corpo ou formato de resposta **precisa ser feita no `web-data-viz` também**. Se a tarefa exige isso, **descreva o contrato** (método, caminho, corpo, resposta) ao usuário em vez de supor que o back-end já mudou.
- Endereço: `const API_URL` em `src/js/api.js`. Para outro ambiente, altere **só essa linha**.

### Rotas usadas pelo site

| Método | Rota | Uso |
|---|---|---|
| POST | `/usuarios/autenticar` | Login (público) |
| POST | `/usuarios/cadastrar` | Concluir cadastro com token (público) |
| POST | `/usuarios/cadastrar_gerente` | Super convida um gerente |
| GET | `/usuarios/informacoes_usuario` | Nome do usuário logado (sidebar) |
| GET | `/empresa/listar_empresas` | Lista de empresas |
| POST | `/dispositivos/criar_dispositivo` | Cadastro de equipamento |
| GET | `/funcionarios/listar_funcionarios` | Lista de funcionários |
| POST | `/funcionarios/criar_funcionario` | Convida um analista |
| POST | `/funcionarios/atualizar_funcionario` | Edita um funcionário |
| DELETE | `/funcionarios/deletar_funcionario` | Desativa um funcionário |
| POST | `/funcionarios/listar_empresas_funcionario` | Empresas de um funcionário |
| POST | `/funcionarios/adicionar_empresa_funcionario` | Vincula empresa |
| DELETE | `/funcionarios/remover_empresa_funcionario` | Remove vínculo |
| GET | `/previsoes/chamados` | Dados da tela de previsões |
| GET | `/lucas/equipamento/:id` | Painel de um equipamento (analista) |

Há outras rotas usadas pelas telas de empresas, equipamentos, componentes, chamados e home do analista; veja os `apiFetch(...)` do `script.js` da tela e a tabela completa no README do `web-data-viz`.

### Formato das respostas: **não é uniforme**

O back-end responde de jeitos diferentes por rota (por exemplo `{ "res": ... }`, `{ "resposta": ... }`, array direto, string pura), e as telas já se adaptam a cada uma (`resposta.dados.res[0]` na informação de empresa, por exemplo). Portanto:

- **Leia o `script.js` da tela e a rota no back-end antes de mexer** em como a resposta é lida.
- Não "padronize" o acesso (`dados.res`) em uma tela esperando que valha para as outras.
- Em um `400` o back-end pode mandar `{ "res": "mensagem" }`. Mostre ao usuário só mensagens que você conhece e é seguro exibir.
- **`401` = sessão acabou** (tratado pelo `apiFetch`). O site nunca deve receber `401` para outra coisa; se o back-end passar a usar, o usuário será mandado ao login indevidamente.

---

## 9. Dados de exemplo (mocks) e fallbacks

Algumas telas usam dados simulados. **Não os apresente como dados reais** nem os remova sem combinar:

| Onde | O que acontece |
|---|---|
| `gerente/previsoes/previsoes-dados.json` | Se `/previsoes/chamados` falhar, a tela usa esse JSON (campo `usandoDadosSimulados`) |
| `analista/home/equipamento-mock.json` | Exemplo da estrutura esperada do painel de equipamento |
| `gerente/script.js` (Home) | **Sem dados de exemplo.** A home mostra "Carregando" até `/thabata/home` responder e, se falhar, exibe mensagem de erro (nunca números inventados) |
| `gerente/script.js` (Gerar relatório) | `carregarDadosRelatorio()` tenta ler `./dados.json`, **que não existe no repositório**, e cai para uma lista fixa embutida no script (empresas e equipamentos de exemplo). O CSV exportado sai desses dados |

Ao trabalhar numa dessas telas, deixe claro ao usuário que os números são simulados quando for o caso.

---

## 10. Docker e deploy

O `Dockerfile` tem duas etapas:

1. `node:20-alpine`: `npm install` e `npx @tailwindcss/cli -i ./src/input.css -o ./src/output.css --minify`, copiando o resultado para `dist/output.css`;
2. `nginx:alpine`: copia `src/` para a raiz do nginx, **também para `/src/`** (por causa de caminhos absolutos como `/src/js/api.js` e `/src/output.css`) e `dist/` para `/dist/`.

```bash
docker build -t argos-site .
docker run -d --name argos-site -p 3000:80 argos-site
```

- O `API_URL` é lido **no navegador**: `localhost:8080` aponta para a máquina de quem abre o site, não para o container. O back-end precisa estar acessível nesse endereço a partir do navegador.
- Como o back-end usa a porta 8080, publique o site em outra porta (como `3000`).
- Para apontar para outro ambiente, altere o `API_URL` **antes** do `docker build` (ele vai dentro da imagem).
- A imagem não deve conter segredos: o front não usa `.env`. Se aparecer algo secreto no código, é erro.

---

## 11. Armadilhas conhecidas

- **Servir de dentro de `src/` quebra caminhos:** `index.html` carrega `../src/js/script.js` e a tela de previsões usa o caminho absoluto `/src/js/api.js`. Sirva a partir da **raiz do repositório**.
- **`document.currentScript.src`** é usado em `api.js` para montar `LOGIN_URL` e as páginas iniciais. Por isso o `api.js` **precisa ser carregado por `<script src>`** (não por `import`, `eval` nem injetado de outra forma).
- **Abrir por `file://`** quebra scripts e `fetch`. Use um servidor HTTP.
- **Sidebar duplicada** em todas as páginas: uma mudança de menu exige editar várias páginas (seção 4).
- **A home do analista fica em `IndividualJoao/`** (nome herdado de entrega individual). `paginaInicialDoCargo` aponta para lá; não renomeie sem atualizar a função e todos os links.
- **`exigirGerente` chamado com `typeof exigirGerente === "function" && ...`** em alguns scripts: é só proteção caso o `api.js` não tenha carregado. Em código novo, chame direto e garanta a ordem dos `<script>`.
- **Escrever caminhos de `href` de navegação à mão** já causou vários commits de "ajuste de redirecionamento". Teste cada link novo no navegador.
- **`package.json` com dependências demais:** lista como diretas várias dependências internas do Tailwind (`braces`, `micromatch`, `picomatch`...). Não as remova sem testar o `npm install` e o build do Docker. O `package-lock.json` está no `.gitignore`.
- **CSS antigo na raiz e em `dist/`:** não são usados. Não corrija "bugs de estilo" olhando para eles.
- **Texto da página inicial:** o passo 4 de "Entenda como o Argos funciona" fala em notificação por Slack, mas o fluxo de alertas abre chamados no Jira. Confirme com o usuário antes de alterar textos de marketing.

---

## 12. Como trabalhar aqui

### Criar uma tela nova de um perfil

1. **Copie uma tela do mesmo perfil** (head, hambúrguer, sidebar e área de conteúdo) para a pasta correta.
2. Ajuste `<title>`, os `../` dos caminhos (`output.css`, `api.js`, imagens) e o link ativo na sidebar.
3. Inclua `api.js` e o script da tela, nessa ordem, com `defer`.
4. No script, use o padrão `DOMContentLoaded` → `exigirGerente()`/`exigirAnalista()` → carregar dados com `apiFetch`.
5. **Adicione o link nas sidebars** das outras páginas do perfil, se a tela entra no menu.
6. Rode `npm run dev` para o Tailwind gerar as classes novas e abra a tela no navegador (desktop e celular).

### Adicionar uma chamada à API

1. Confirme a rota, o método, o corpo e a resposta no `web-data-viz` (ou com o usuário).
2. Use `apiFetch` e trate `ok`, `status`, `erro.sessaoExpirada` e falha de rede.
3. Insira dados na tela com `textContent` (ou escape).
4. Se a rota não existir no back-end, descreva o que precisa ser criado lá.

### Mudar o tema (cores, fontes)

Edite o `@theme` em `src/input.css` e regenere o CSS. Cores soltas em `bg-[#...]` **não** acompanham o tema; busque-as com `grep` se for uma mudança de identidade visual.

### Antes de dizer que terminou

- [ ] A tela abre sem erro no console e sem 404 de CSS, JS ou imagem?
- [ ] `api.js` está incluído **uma vez** e **antes** do script da tela?
- [ ] A guarda (`exigirGerente`/`exigirAnalista`) está no início do carregamento?
- [ ] Chamadas autenticadas usam `apiFetch`, e o `catch` ignora `erro.sessaoExpirada`?
- [ ] Nenhum dado da API entra em `innerHTML` sem escape?
- [ ] As classes novas existem no `src/output.css` (rodou o Tailwind)?
- [ ] Funciona em tela de celular e de desktop?
- [ ] Textos em português, com acentuação correta?
- [ ] Nenhum endereço de back-end, token ou segredo escrito no código?
- [ ] Mudou rota ou campo da API? O contrato foi descrito para ajustar o `web-data-viz`?

### Git

- **Conventional Commits, em português:** `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`. Exemplos do histórico: `fix: inserir exigirAnalista() no carregamento da página`, `fix: estava puxando o api.js duas vezes`, `chore: remoção de diretório alerta que não é mais utilizado`.
- Uma mudança lógica por commit; a mensagem diz o que e, quando não é óbvio, por quê.
- Branches `feature/<assunto>` e `fix/<assunto>`; a principal é `main`.
- Nunca faça commit de `node_modules/`, `.env` nem credenciais.
- Não faça `push --force`, `reset --hard` nem reescreva histórico sem o usuário pedir.
- Evite commitar mudanças no `src/output.css` misturadas com alterações de código sem necessidade: ele é um arquivo gerado e grande, e o diff atrapalha a revisão. Se a mudança de CSS compilado for necessária para a tela funcionar, inclua e avise.

---

## 13. Limites de autonomia

**Faça sem perguntar:** corrigir bugs localizados de uma tela, criar telas seguindo os padrões acima, ajustar textos de interface em português, melhorar responsividade, atualizar README e este arquivo.

**Pergunte antes de:**

- mudar o **contrato com a API** (rotas, métodos, campos) ou o `API_URL`;
- alterar o fluxo de login, cadastro, token ou as guardas de perfil;
- trocar onde o token é guardado (`sessionStorage`);
- introduzir framework (React, Vue...), bundler, TypeScript, módulos ES ou biblioteca nova (inclusive outra de gráficos);
- mexer em `input.css` de forma que mude a identidade visual (tokens de cor, fontes);
- renomear ou mover páginas e pastas (há links e caminhos absolutos espalhados);
- mexer no `Dockerfile`, no `.dockerignore` ou no `package.json`;
- alterar textos institucionais (página inicial, FAQ), que são conteúdo de marketing.

**Nunca faça:** escrever segredo ou token no código, interpolar dado da API em `innerHTML` sem escape, editar `output.css` à mão, afirmar que testou algo que não rodou, nem alterar os repositórios irmãos sem o usuário pedir (apenas descreva o que precisa mudar lá).

---

## 14. Referências

- `README.md`: visão geral, telas, autenticação, rotas, execução e Docker.
- `src/js/api.js`: o contrato de sessão e de chamadas (leia antes de mexer em qualquer tela logada).
- `src/input.css`: tema, fontes e animações.
- Repositórios irmãos (Grupo-9-Projeto no GitHub): `web-data-viz` (API), `java-spring-email`, `java-jira`, `monitoring-scripts`, `database-scripts`.
