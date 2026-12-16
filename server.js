/* Servidor das Olimpíadas de Matemática: API + arquivos do site.
   Contas, XP, níveis e conquistas ficam no servidor (data/users.json). */
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const SECRET = process.env.JWT_SECRET || 'troque-este-segredo-antes-de-publicar';
const DIR = path.join(__dirname, 'data'), FILE = path.join(DIR, 'users.json');
const AV = ['personagem_1','personagem_2','personagem_3'];
const LEGACY_AV = ['🦊','🐼','🐙','🦄','🐲','🦉','🐯','🐸','🤖','👾','🚀','🧠'];
const TITLES = [
  'Novato','Aprendiz','Calculista','Estrategista','Desbravador',
  'Mestre das Frações','Guardião da Álgebra','Gênio da Geometria',
  'Campeão das Olimpíadas','Lenda dos Números'
];

const blank = () => ({ battles:0, games:0, bestRound:0, correct:0, wrong:0, streak:0, perfect:0, specialQuestions:0 });
const level = xp => Math.floor(Math.sqrt(xp / 50)) + 1;
const titleLevel = title => TITLES.indexOf(title) + 1;
const ACH_REWARD = {
  hello:'special',
  win1:'level',
  win5:'special',
  round4:'level',
  c10:'special',
  c50:'level',
  perf:'special',
  str5:'level',
  lv5:'special',
  lv10:'level'
};
const ACH = {
  hello: () => true,
  win1:  u => u.stats.battles >= 1,
  win5:  u => u.stats.battles >= 5,
  round4:u => u.stats.bestRound >= 4,
  c10:   u => u.stats.correct >= 10,
  c50:   u => u.stats.correct >= 50,
  perf:  u => u.stats.perfect >= 1,
  str5:  u => u.stats.streak >= 5,
  lv5:   u => level(u.xp) >= 5,
  lv10:  u => level(u.xp) >= 10
};

/* ---------- "Banco de dados" em arquivo JSON ---------- */
let users = {};
function save() { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(users, null, 1)); }
function load() {
  try { users = JSON.parse(fs.readFileSync(FILE, 'utf8')); return; } catch (e) { users = {}; }
  [['Ana Lívia','🦄',1480],['Bruno Silva','🐲',920],['Camila Rocha','🦉',610],['Davi Costa','🐼',340],['Evelyn Souza','🐸',150],['Miguel Santos','🦊',220],['Yasmin Alves','🤖',180]]
    .forEach(([n, a, xp]) => { users[n.toLowerCase()] = { name:n, avatar:a, xp, stats:blank(), ach:[], demo:true }; });
  save();
}
load();
for (const u of Object.values(users)) {
  u.stats = Object.assign(blank(), u.stats || {});
  u.ach = Array.isArray(u.ach) ? u.ach : [];
  const currentLevel = level(u.xp);
  u.title = TITLES.includes(u.title) && titleLevel(u.title) <= currentLevel
    ? u.title
    : TITLES[Math.min(currentLevel, TITLES.length) - 1];
}
const pub = u => ({ name:u.name, avatar:u.avatar, title:u.title, xp:u.xp, stats:u.stats, ach:u.ach });
const sign = k => jwt.sign({ k }, SECRET, { expiresIn: '7d' });
const keyFrom = req => { try { const k = jwt.verify((req.headers.authorization || '').slice(7), SECRET).k; return users[k] ? k : null; } catch (e) { return null; } };
function auth(req, res, next) {
  const k = keyFrom(req);
  if (!k) return res.status(401).json({ erro: 'Sessão expirada. Entre novamente.' });
  req.k = k; req.u = users[k]; next();
}

/* ---------- Rotas ---------- */
const app = express();
app.use(express.json({ limit: '10kb' }));

// Limite simples de tentativas de login/cadastro por IP (10 por minuto)
const hits = new Map();
function limit(req, res, next) {
  const now = Date.now(), h = (hits.get(req.ip) || []).filter(t => now - t < 60000);
  if (h.length >= 10) return res.status(429).json({ erro: 'Muitas tentativas. Aguarde um minuto.' });
  h.push(now); hits.set(req.ip, h); next();
}

app.post('/api/register', limit, async (req, res) => {
  const name = String(req.body.name || '').trim(), pass = String(req.body.pass || ''), k = name.toLowerCase();
  if (!/^[\p{L}\p{N} _.-]{2,16}$/u.test(name)) return res.status(400).json({ erro: 'Use de 2 a 16 letras, números ou espaços.' });
  if (pass.length < 4 || pass.length > 72) return res.status(400).json({ erro: 'A senha precisa ter de 4 a 72 caracteres.' });
  if (users[k]) return res.status(409).json({ erro: 'Esse nome já está em uso. Escolha outro.' });
  users[k] = { name, hash: await bcrypt.hash(pass, 10), avatar: AV.includes(req.body.avatar) ? req.body.avatar : AV[0], title:TITLES[0], xp: 0, stats: blank(), ach: ['hello'] };
  save();
  res.json({ token: sign(k), user: pub(users[k]) });
});

app.post('/api/login', limit, async (req, res) => {
  const k = String(req.body.name || '').trim().toLowerCase(), u = users[k];
  if (!u || !u.hash || !(await bcrypt.compare(String(req.body.pass || ''), u.hash)))
    return res.status(401).json({ erro: 'Nome ou senha incorretos.' });
  res.json({ token: sign(k), user: pub(u) });
});

app.get('/api/me', auth, (req, res) => res.json({ user: pub(req.u) }));

app.post('/api/avatar', auth, (req, res) => {
  if (!AV.includes(req.body.avatar) && !LEGACY_AV.includes(req.body.avatar)) return res.status(400).json({ erro: 'Avatar inválido.' });
  req.u.avatar = req.body.avatar; save(); res.json({ user: pub(req.u) });
});
app.post('/api/title', auth, (req, res) => {
  const title = String(req.body.title || '');
  if (!TITLES.includes(title)) return res.status(400).json({ erro: 'Título inválido.' });
  if (titleLevel(title) > level(req.u.xp)) return res.status(403).json({ erro: 'Você ainda não desbloqueou esse título.' });
  req.u.title = title; save(); res.json({ user: pub(req.u) });
});

// O servidor calcula o XP; o navegador só informa o que aconteceu.
app.post('/api/event', auth, (req, res) => {
  const u = req.u, s = u.stats, b = req.body, before = level(u.xp);
  const round = Math.min(30, Math.max(0, parseInt(b.round) || 0));
  let xp = 0;
  if (b.type === 'win')          { xp = 20 + 5 * Math.max(1, round); s.battles++; s.bestRound = Math.max(s.bestRound, round); }
  else if (b.type === 'lose')    { xp = 5 + 3 * round; s.games++; }
  else if (b.type === 'answer')  {
    if (b.ok === true) { xp = [0, 10, 15, 25][[1, 2, 3].includes(b.d) ? b.d : 1]; s.correct++; s.streak++; }
    else { xp = 2; s.wrong++; s.streak = 0; }
  }
  else if (b.type === 'perfect') { xp = 20; s.perfect++; }
  else return res.status(400).json({ erro: 'Evento inválido.' });
  u.xp += xp;
  const got = Object.keys(ACH).filter(id => !u.ach.includes(id) && ACH[id](u));
  u.ach.push(...got); save();
  for (const id of got) {
    if (ACH_REWARD[id] === 'special') {
      s.specialQuestions++;
    } else if (ACH_REWARD[id] === 'level') {
      const currentLevel = level(u.xp);
      u.xp = Math.max(u.xp, 50 * (currentLevel ** 2));
    }
  }
  save();
  res.json({ xp, levelUp: level(u.xp) > before ? level(u.xp) : 0, ach: got, user: pub(u) });
});

app.get('/api/ranking', (req, res) => {
  const me = keyFrom(req);
  const list = Object.entries(users).map(([k, u]) => ({ name:u.name, avatar:u.avatar, title:u.title||TITLES[0], xp:u.xp, demo:!!u.demo, me:k === me }))
    .sort((a, b) => b.xp - a.xp);
  res.json({ list });
});

app.use(express.static(path.join(__dirname, 'public')));
app.listen(PORT, () => console.log(`Olimpíadas de Matemática rodando em http://localhost:${PORT}`));
