# Painel de Carreira — Carolina Rocha Duarte

Site estático (HTML/CSS/JS puro, sem dependências) com:
- Currículo em PT/EN com botão de troca de idioma
- Painel de vagas com cadastro manual, % de compatibilidade, status, link, data e notas
- Dados salvos na nuvem via Supabase — sincronizam entre celular, computador e o bot do Telegram/NanoClaw

## Como publicar gratuitamente no GitHub Pages

### Passo 1 — Criar o repositório
1. Acesse [github.com](https://github.com) e crie uma conta, se ainda não tiver.
2. Clique em **New repository** (botão verde, canto superior direito).
3. Dê um nome, por exemplo `painel-carreira`.
4. Marque como **Public**.
5. Clique em **Create repository**.

### Passo 2 — Subir os arquivos
1. Na página do repositório recém-criado, clique em **uploading an existing file** (ou "Add file" → "Upload files").
2. Arraste os 6 arquivos desta pasta: `index.html`, `style.css`, `i18n.js`, `config.js`, `app.js`.
3. Clique em **Commit changes**.

### Passo 3 — Ativar o GitHub Pages
1. No repositório, vá em **Settings** (aba no topo).
2. No menu lateral esquerdo, clique em **Pages**.
3. Em "Build and deployment" → "Source", selecione **Deploy from a branch**.
4. Em "Branch", selecione **main** e a pasta **/ (root)**. Clique em **Save**.
5. Aguarde 1–2 minutos. Atualize a página — vai aparecer um link tipo:
   `https://seu-usuario.github.io/painel-carreira/`

Esse é o link que você pode acessar de qualquer lugar — celular, tablet, computador — e até adicionar à tela inicial do seu celular como se fosse um app.

## Importante sobre os dados das vagas

Os dados agora ficam salvos na nuvem, no **Supabase** — ou seja, qualquer edição feita no celular, no computador ou pelo bot do Telegram (NanoClaw) aparece em todos os dispositivos automaticamente, sem precisar de sincronização manual.

A chave usada no `config.js` é a "anon public key" do Supabase — é uma chave pública, desenhada para ficar visível no código do site. Ela fica ali porque é assim que o navegador consegue ler/escrever vagas diretamente no banco, sem precisar de um servidor próprio no meio.

## Como editar o currículo depois

- Texto em português: edite as strings dentro do objeto `pt` em `i18n.js`.
- Texto em inglês: edite as strings dentro do objeto `en` em `i18n.js`.
- Estrutura (novas seções, novos cargos): edite `index.html`.
- Cores e visual: edite `style.css` (os tokens de cor estão no topo do arquivo, em `:root`).
