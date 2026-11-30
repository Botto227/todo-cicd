const { createApp } = require('./app');

const PORT = process.env.PORT || 3000;

const server = createApp().listen(PORT, () => {
  console.log(`Todo app démarrée sur http://localhost:${PORT}`);
});

// Arrêt propre quand Docker envoie SIGTERM (docker stop)
process.on('SIGTERM', () => {
  console.log('SIGTERM reçu, arrêt du serveur...');
  server.close(() => process.exit(0));
});
