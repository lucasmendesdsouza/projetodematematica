# Olimpíadas de Matemática (Node.js)

1. Instale o Node.js 18 ou mais novo.
2. Na pasta do projeto, instale as dependências com `npm install`.
3. Inicie o servidor executando `IniciarServidor.exe` ou usando `npm start`.
4. Abra http://localhost:3000

Variáveis opcionais: `PORT` (porta) e `JWT_SECRET` (segredo dos tokens — troque antes de publicar).
Os dados ficam em `data/users.json` (criado na primeira execução).

Mantenha `IniciarServidor.exe` junto de `server.js`, `public`, `data` e `node_modules`.
Se a porta 3000 já estiver em uso, o servidor pode já estar rodando; abra http://localhost:3000 em vez de iniciar outra cópia.
