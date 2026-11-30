// Stockage en mémoire : simple pour apprendre.
// (Exercice bonus : le remplacer par PostgreSQL, voir le README.)

function createStore() {
  let todos = [];
  let nextId = 1;

  return {
    list() {
      return todos;
    },
    get(id) {
      return todos.find((t) => t.id === id);
    },
    create(title) {
      const todo = { id: nextId++, title, done: false, createdAt: new Date().toISOString() };
      todos.push(todo);
      return todo;
    },
    update(id, changes) {
      const todo = this.get(id);
      if (!todo) return null;
      if (typeof changes.title === 'string') todo.title = changes.title;
      if (typeof changes.done === 'boolean') todo.done = changes.done;
      return todo;
    },
    remove(id) {
      const before = todos.length;
      todos = todos.filter((t) => t.id !== id);
      return todos.length < before;
    },
  };
}

module.exports = { createStore };
