const request = require('supertest');
const { createApp } = require('../src/app');

describe('API Todo', () => {
  let app;

  // Une app neuve (et un store vide) avant chaque test : les tests restent indépendants
  beforeEach(() => {
    app = createApp();
  });

  test('GET /health répond ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('la liste est vide au départ', async () => {
    const res = await request(app).get('/api/todos');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('crée une todo', async () => {
    const res = await request(app).post('/api/todos').send({ title: 'Apprendre le CI/CD' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ id: 1, title: 'Apprendre le CI/CD', done: false });

    const list = await request(app).get('/api/todos');
    expect(list.body).toHaveLength(1);
  });

  test('refuse une todo sans titre', async () => {
    const res = await request(app).post('/api/todos').send({ title: '   ' });
    expect(res.status).toBe(400);
  });

  test('refuse un titre trop long', async () => {
    const res = await request(app).post('/api/todos').send({ title: 'a'.repeat(201) });
    expect(res.status).toBe(400);
  });

  test('marque une todo comme faite', async () => {
    await request(app).post('/api/todos').send({ title: 'Écrire un Dockerfile' });
    const res = await request(app).patch('/api/todos/1').send({ done: true });
    expect(res.status).toBe(200);
    expect(res.body.done).toBe(true);
  });

  test('supprime une todo', async () => {
    await request(app).post('/api/todos').send({ title: 'À supprimer' });
    const res = await request(app).delete('/api/todos/1');
    expect(res.status).toBe(204);

    const list = await request(app).get('/api/todos');
    expect(list.body).toHaveLength(0);
  });

  test('renvoie 404 pour une todo inexistante', async () => {
    expect((await request(app).patch('/api/todos/42').send({ done: true })).status).toBe(404);
    expect((await request(app).delete('/api/todos/42')).status).toBe(404);
  });
});
