# Publicar Tom Music na Vercel

## Resultado do teste em 7 de dezembro de 2026
- Publicação temporária real: https://snappy-charcoal-ljsm6mu.tmp.now — expira cerca de uma hora após a criação.
- A Vercel concluiu a preparação e a publicação sem erros.
- Início, /pacotes, /ver-pacotes, JavaScript e /api/planos: HTTP 200.
- Tentativas de acessar server/db.js, server/.env e package.json: HTTP 404.
- Compra com plano inexistente: HTTP 400, recusada.
- Três testes automatizados passaram.
- No navegador, Ver Pacotes → Escolher Plano → envio da compra chegou ao servidor da Vercel, no mesmo domínio.
- A compra válida retornou HTTP 500 porque DATABASE_URL NÃO foi enviada à publicação de teste. Não foi verificado registro nem confirmação no Neon. Não há pagamento real integrado.
- Capturas do formulário em computador e celular incluídas. Sem erros de execução JavaScript observados nesse fluxo.
- Algumas imagens de pacotes já têm referências ausentes no projeto original; não foram corrigidas nesta entrega.

## 1. Aplicar os arquivos
Extraia o conteúdo deste pacote em C:\TRABALHO-FINALWEB, mantendo as pastas e substituindo os arquivos existentes.
O package.json e vercel.json novos ficam diretamente nessa pasta, no mesmo nível de index.html, pacotes.html e server/.
Este pacote contém SOMENTE arquivos novos/alterados; mantenha os arquivos originais e os do pacote anterior.
Não use a pasta server como raiz na Vercel: agora a raiz é a pasta que contém também o site.

## 2. Instalar e preparar o banco remoto
Troque primeiro a senha exposta anteriormente no chat pelo painel do Neon.
No PowerShell:

```powershell
cd C:\TRABALHO-FINALWEB
npm install
Copy-Item server\.env.example server\.env
notepad server\.env
```
Se server/.env já existe, NÃO o sobrescreva. Edite DATABASE_URL com a NOVA string de conexão do Neon (use a conexão pooled e mantenha as opções de SSL fornecidas pelo Neon).
Depois:

```powershell
npm run db:init
npm test
npm start
```
Abra http://localhost:3000/pacotes.
O comando db:init cria tabelas e triggers no banco remoto; execute uma vez antes das compras.
Para testar inserção e confirmação com o servidor ligado, em outro terminal:

```powershell
cd C:\TRABALHO-FINALWEB
npm run test:pagamento
```
Esse teste cria registros de teste no banco: prefira um banco/branch de teste do Neon.

## 3. Publicar pela conta Vercel
1. Envie o projeto atualizado ao seu repositório GitHub, sem .env ou node_modules.
2. Acesse https://vercel.com/new e importe esse repositório.
3. Em Root Directory, selecione a pasta com o NOVO package.json e vercel.json (não server/).
4. Framework Preset: Express. Build Command: npm run build. Install Command: npm install. Não coloque npm start como comando de build.
5. Em Environment Variables, crie DATABASE_URL com a nova connection string do Neon. Marque Production; para Preview use preferencialmente um banco de teste.
6. Clique Deploy.
7. Se inserir ou alterar DATABASE_URL depois do deploy, faça Redeploy para a nova configuração valer.

A Vercel roda o servidor e o Neon continua remoto na internet. Não é necessário manter seu computador ligado.
O arquivo server/.env é só para o computador local: ele não deve ser enviado à Vercel nem ao GitHub.

## Alternativa: publicar pelo PowerShell
Depois de configurar o projeto e DATABASE_URL na Vercel:

```powershell
cd C:\TRABALHO-FINALWEB
npx vercel@latest login
npx vercel@latest
npx vercel@latest --prod
```
Na seleção de pasta, use a pasta atual. Vincule ao projeto criado acima.

## 4. Confirmar no endereço publicado
Abra /pacotes, escolha um plano, informe o nome e o método, envie e verifique a confirmação.
Para rodar o teste automático contra o endereço publicado, com o server/.env configurado para o MESMO banco:

```powershell
$env:API_BASE = "https://SEU-PROJETO.vercel.app/api"
npm run test:pagamento
Remove-Item Env:API_BASE
```
Se falhar, veja os Logs da Vercel e confirme DATABASE_URL e a execução de db:init.

## Limites importantes
Este projeto registra compras e simula confirmação; não cobra cartão, Pix ou boleto de verdade.
As rotas herdadas de compra/verificação não têm controle de acesso e a confirmação não valida um pagamento real. Não use para vendas reais ou dados pessoais sensíveis sem adicionar essas proteções.

## Arquivos neste pacote
Novos: package.json, server.js, vercel.json, .gitignore, .vercelignore, scripts/prepare-public.js, test/deploy.test.js, AGENTS.md e este guia.
Alterados: checkout.js, server/db.js, server/server.js, server/routes/paginas.js.
Capturas: escolher plano em computador e celular.

Referência oficial: https://vercel.com/docs/frameworks/backend/express
A Vercel exige os arquivos estáticos em public/; o novo comando build gera essa pasta sem copiar credenciais nem código do servidor.
