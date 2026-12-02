/**
 * dashboard.js
 * The protected page: only logged-in users can see it.
 * Shows the user's profile and a task list with full CRUD.
 */

let currentUser = null;   // the logged in user (filled in by startDashboard)
let allTasks = [];        // the tasks we got from the server
let editingTaskId = null; // id of the task being edited (null = adding new)
let activeFilter = "all"; // all | active | done

/** Show an error. If the session ended (401), go back to the login page. */
function handleError(error) {
  if (error.status === 401) {
    window.location.replace("login.html");
    return;
  }
  alert(error.message);
}

/** Fill in the greeting and profile details. */
function renderProfile() {
  Utils.$("welcomeName").textContent = currentUser.name;
  Utils.$("avatar").textContent = currentUser.name.charAt(0).toUpperCase();
  Utils.$("profileEmail").textContent = currentUser.email;
  Utils.$("profileDate").textContent = Utils.formatDate(currentUser.createdAt);
}

/** Return tasks that match the selected filter and search text. */
function getVisibleTasks() {
  const search = Utils.$("searchInput").value.trim().toLowerCase();
  return allTasks.filter((task) => {
    const matchesFilter =
      activeFilter === "all" || (activeFilter === "done" ? task.done : !task.done);
    return matchesFilter && task.title.toLowerCase().includes(search);
  });
}

/** Redraw the task list and the counters. */
function renderTasks() {
  const visible = getVisibleTasks();
  const list = Utils.$("taskList");

  Utils.$("statTotal").textContent = allTasks.length;
  Utils.$("statDone").textContent = allTasks.filter((t) => t.done).length;
  Utils.$("statActive").textContent = allTasks.filter((t) => !t.done).length;

  if (visible.length === 0) {
    list.innerHTML = '<li class="empty">No tasks to show.</li>';
    return;
  }

  list.innerHTML = visible
    .map(
      (task) => `
      <li class="task ${task.done ? "done" : ""}">
        <input type="checkbox" data-action="toggle" data-id="${task.id}" ${task.done ? "checked" : ""}>
        <div class="task-body">
          <span class="task-title">${Utils.escapeHtml(task.title)}</span>
          <span class="badge ${task.priority}">${task.priority}</span>
        </div>
        <button class="icon-btn" data-action="edit" data-id="${task.id}">Edit</button>
        <button class="icon-btn danger" data-action="delete" data-id="${task.id}">Delete</button>
      </li>`
    )
    .join("");
}

/** READ: get the tasks from the server, then redraw the list. */
async function loadTasks() {
  try {
    allTasks = await Tasks.getAll();
    renderTasks();
  } catch (error) {
    handleError(error);
  }
}

/** Reset the form back to "add new task" mode. */
function resetTaskForm() {
  editingTaskId = null;
  Utils.$("taskForm").reset();
  Utils.$("saveTaskBtn").textContent = "Add Task";
  Utils.$("cancelEditBtn").classList.add("hidden");
  Utils.setFieldError("taskTitle", "");
}

/** CREATE or UPDATE depending on whether we are editing. */
Utils.$("taskForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = Utils.$("taskTitle").value.trim();
  const priority = Utils.$("taskPriority").value;

  if (!Utils.setFieldError("taskTitle", title.length < 2 ? "Task title is too short." : "")) return;

  try {
    if (editingTaskId) {
      await Tasks.update(editingTaskId, { title, priority });
    } else {
      await Tasks.create(title, priority);
    }
    resetTaskForm();
    await loadTasks();
  } catch (error) {
    handleError(error);
  }
});

Utils.$("cancelEditBtn").addEventListener("click", resetTaskForm);

/** One click listener handles toggle / edit / delete buttons (event delegation). */
Utils.$("taskList").addEventListener("click", async (event) => {
  const target = event.target.closest("[data-action]");
  if (!target) return;
  const { action, id } = target.dataset;

  try {
    if (action === "toggle") {
      await Tasks.update(id, { done: target.checked });
      await loadTasks();
    } else if (action === "delete") {
      if (confirm("Delete this task?")) {
        await Tasks.remove(id);
        await loadTasks();
      }
    } else if (action === "edit") {
      // The id from the button is text, the id from the database is a number
      const task = allTasks.find((t) => String(t.id) === id);
      if (!task) return;
      editingTaskId = id;
      Utils.$("taskTitle").value = task.title;
      Utils.$("taskPriority").value = task.priority;
      Utils.$("saveTaskBtn").textContent = "Update Task";
      Utils.$("cancelEditBtn").classList.remove("hidden");
      Utils.$("taskTitle").focus();
    }
  } catch (error) {
    handleError(error);
  }
});

/** Filter tabs and search box. */
document.querySelectorAll(".filter-btn").forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    document.querySelectorAll(".filter-btn").forEach((b) => b.classList.toggle("active", b === button));
    renderTasks();
  });
});
Utils.$("searchInput").addEventListener("input", renderTasks);

/** Logout and delete-account buttons. */
Utils.$("logoutBtn").addEventListener("click", Auth.logout);
Utils.$("deleteAccountBtn").addEventListener("click", () => {
  if (confirm("This permanently deletes your account and all your tasks. Continue?")) {
    Auth.deleteAccount();
  }
});

/** Start the page: check the login first, then show the profile and the tasks. */
async function startDashboard() {
  currentUser = await Auth.requireLogin();
  if (!currentUser) return;
  renderProfile();
  await loadTasks();
}

startDashboard();
