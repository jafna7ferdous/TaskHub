/**
 * tasks.js
 * CRUD operations for the protected part of the app (a personal task list).
 * Each function sends a request to the server, which uses the MySQL database.
 */

const Tasks = {
  /** READ: return every task of the logged in user (newest first). */
  getAll() {
    return Utils.request("/api/tasks", "GET");
  },

  /** CREATE: add a new task. */
  create(title, priority) {
    return Utils.request("/api/tasks", "POST", { title, priority });
  },

  /** UPDATE: change the title/priority/done of a task. */
  update(id, changes) {
    return Utils.request("/api/tasks/" + id, "PUT", changes);
  },

  /** DELETE: remove one task. */
  remove(id) {
    return Utils.request("/api/tasks/" + id, "DELETE");
  },
};
