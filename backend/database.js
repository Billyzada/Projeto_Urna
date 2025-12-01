import sqlite3 from 'sqlite3';
sqlite3.verbose();

const db = new sqlite3.Database('./urna.db');

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS votos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    candidato TEXT NOT NULL,
    encrypted TEXT NOT NULL,
    hash TEXT NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
});
console.log("hello world")
export function insertVote(candidato, encrypted, hash) {
  db.run(
    'INSERT INTO votos (candidato, encrypted, hash) VALUES (?, ?, ?)',
    [candidato, encrypted, hash],
    (err) => {
      if (err) console.error('Erro ao salvar voto:', err);
    }
  );
}
