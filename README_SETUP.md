# Cyberpunk RED — publicação

## 1. Criar o banco no Supabase
1. Crie um projeto em https://supabase.com/dashboard
2. Abra **SQL Editor > New query**.
3. Cole e execute todo o conteúdo de `schema.sql`.

## 2. Configurar o site
1. No Supabase, abra **Project Settings > API**.
2. Copie **Project URL** e **anon/public key**.
3. Abra `config.js` e substitua os dois valores `COLE_...`.
4. Salve o arquivo.

## 3. Publicar na Vercel
Envie TODOS os arquivos desta pasta para a raiz do repositório GitHub `cyberpunk-red-rpg`.
Na Vercel, importe esse repositório. Framework Preset: **Other**; Root Directory: `./`; Build Command e Output Directory podem ficar vazios. Clique Deploy.

## 4. Usar com os amigos
Cada pessoa cria uma conta no site. O mestre cria a campanha e compartilha o código. Os jogadores entram usando esse código e salvam suas fichas. O mestre vê as fichas no painel.

## Observações
- Use a chave `anon/public` do Supabase no `config.js`; NUNCA coloque a `service_role` no site.
- Em Supabase > Authentication > URL Configuration, adicione o domínio público da Vercel em Site URL e Redirect URLs.
- Este projeto é uma ferramenta de fãs, não oficial nem afiliada à R. Talsorian Games.
