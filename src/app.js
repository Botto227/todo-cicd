const path = require('path');
const express = require('express');
const { createStore } = require('./store');

// On sépare l'app (ici) du démarrage du serveur (server.js)
// pour pouvoir tester l'app sans ouvrir de port.
function createApp(store = createStore()) {
  const app = express();
  app.use(express.json());
  app.use(express.static(path.join(__dirname, '..', 'public')));

  // Endpoint de santé : utilisé par Docker (HEALTHCHECK) et après un déploiement
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', version: process.env.APP_VERSION || 'dev' });
  });

  app.get('/api/todos', (req, res) => {
    res.json(store.list());
  });

  app.post('/api/todos', (req, res) => {
    const title = (req.body?.title || '').trim();
    if (!title) return res.status(400).json({ error: 'Le titre est obligatoire' });
    if (title.length > 200) return res.status(400).json({ error: 'Titre trop long (200 max)' });
    res.status(201).json(store.create(title));
  });

  app.patch('/api/todos/:id', (req, res) => {
    const todo = store.update(Number(req.params.id), req.body || {});
    if (!todo) return res.status(404).json({ error: 'Todo introuvable' });
    res.json(todo);
  });

  app.delete('/api/todos/:id', (req, res) => {
    if (!store.remove(Number(req.params.id))) {
      return res.status(404).json({ error: 'Todo introuvable' });
    }
    res.status(204).end();
  });

  return app;
}

module.exports = { createApp };
