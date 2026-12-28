// ==========================================
// DAYMARK - Task Management Application
// ==========================================

const STORAGE_KEY = "daymarkTasks";

let tasks = [];
let currentFilter = "all";
let editingTaskId = null;
let lastFocusedElement = null;

// ==========================================
// DOM ELEMENTS
// ==========================================

const taskList = document.getElementById("task-list");
const taskModal = document.getElementById("task-modal");
const taskForm = document.getElementById("task-form");

const taskTitle = document.getElementById("task-title");
const taskDescription = document.getElementById("task-description");
const taskPriority = document.getElementById("task-priority");
const taskDate = document.getElementById("task-date");

const modalTitle = document.getElementById("modal-title");
const saveTaskButton = document.getElementById("save-task");

const emptyState = document.getElementById("empty-state");
const sortTasks = document.getElementById("sort-tasks");

// ==========================================
// DATE UTILITIES
// ==========================================

function getLocalDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
    if (!dateString) return "No due date";

    const date = new Date(`${dateString}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
        return "Invalid date";
    }

    return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric"
    });
}

function displayCurrentDate() {
    const dateElement = document.getElementById("current-date");

    if (!dateElement) return;

    dateElement.textContent = new Date().toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric"
    });
}

// ==========================================
// LOCAL STORAGE
// ==========================================

function loadTasks() {
    try {
        const savedTasks = localStorage.getItem(STORAGE_KEY);

        if (savedTasks) {
            const parsedTasks = JSON.parse(savedTasks);

            tasks = Array.isArray(parsedTasks) ? parsedTasks : [];
        }
    } catch (error) {
        console.error("Unable to load tasks:", error);
        tasks = [];
    }
}

function saveTasks() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (error) {
        console.error("Unable to save tasks:", error);
        alert("Your changes could not be saved. Please check your browser storage.");
    }
}

// ==========================================
// TASK ID GENERATOR
// ==========================================

function generateTaskId() {
    if (crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

// ==========================================
// MODAL MANAGEMENT
// ==========================================

function openModal(task = null) {
    lastFocusedElement = document.activeElement;

    taskForm.reset();

    editingTaskId = task ? task.id : null;

    if (task) {
        modalTitle.textContent = "Edit Task";
        saveTaskButton.textContent = "Update Task";

        taskTitle.value = task.title || "";
        taskDescription.value = task.description || "";
        taskPriority.value = task.priority || "medium";
        taskDate.value = task.dueDate || "";
    } else {
        modalTitle.textContent = "Create New Task";
        saveTaskButton.textContent = "Save Task";

        taskPriority.value = "medium";
    }

    taskModal.classList.add("active");
    taskModal.setAttribute("aria-hidden", "false");

    setTimeout(() => taskTitle.focus(), 100);
}

function closeModal() {
    taskModal.classList.remove("active");
    taskModal.setAttribute("aria-hidden", "true");

    taskForm.reset();
    editingTaskId = null;

    modalTitle.textContent = "Create New Task";
    saveTaskButton.textContent = "Save Task";

    if (lastFocusedElement) {
        lastFocusedElement.focus();
    }
}

// ==========================================
// CREATE AND UPDATE TASKS
// ==========================================

taskForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const title = taskTitle.value.trim();
    const description = taskDescription.value.trim();
    const priority = taskPriority.value;
    const dueDate = taskDate.value;

    if (!title) {
        taskTitle.focus();
        return;
    }

    if (editingTaskId) {
        const taskIndex = tasks.findIndex(
            task => task.id === editingTaskId
        );

        if (taskIndex !== -1) {
            tasks[taskIndex] = {
                ...tasks[taskIndex],
                title,
                description,
                priority,
                dueDate
            };
        }
    } else {
        const newTask = {
            id: generateTaskId(),
            title,
            description,
            priority,
            dueDate,
            completed: false,
            createdAt: new Date().toISOString()
        };

        tasks.unshift(newTask);
    }

    saveTasks();
    renderApp();
    closeModal();
});

// ==========================================
// DELETE TASK
// ==========================================

function deleteTask(taskId) {
    const confirmed = confirm(
        "Are you sure you want to delete this task?"
    );

    if (!confirmed) return;

    tasks = tasks.filter(task => task.id !== taskId);

    saveTasks();
    renderApp();
}

// ==========================================
// COMPLETE TASK
// ==========================================

function toggleTaskCompletion(taskId) {
    tasks = tasks.map(task => {
        if (task.id === taskId) {
            return {
                ...task,
                completed: !task.completed
            };
        }

        return task;
    });

    saveTasks();
    renderApp();
}

// ==========================================
// CREATE TASK ELEMENTS
// ==========================================

function createTaskElement(task) {
    const taskItem = document.createElement("article");

    taskItem.className = "task-item";

    if (task.completed) {
        taskItem.classList.add("completed");
    }

    // Checkbox
    const checkbox = document.createElement("input");

    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = Boolean(task.completed);
    checkbox.setAttribute(
        "aria-label",
        `Mark ${task.title} as ${task.completed ? "pending" : "completed"}`
    );

    checkbox.addEventListener("change", () => {
        toggleTaskCompletion(task.id);
    });

    // Task content
    const content = document.createElement("div");
    content.className = "task-content";

    const title = document.createElement("h3");
    title.className = "task-title";
    title.textContent = task.title;

    content.appendChild(title);

    if (task.description) {
        const description = document.createElement("p");

        description.className = "task-description";
        description.textContent = task.description;

        content.appendChild(description);
    }

    // Task metadata
    const meta = document.createElement("div");
    meta.className = "task-meta";

    const priority = document.createElement("span");

    const priorityValue = ["high", "medium", "low"].includes(task.priority)
        ? task.priority
        : "medium";

    priority.className = `task-priority ${priorityValue}`;
    priority.textContent =
        priorityValue.charAt(0).toUpperCase() + priorityValue.slice(1);

    meta.appendChild(priority);

    const dueDate = document.createElement("span");
    dueDate.className = "task-due-date";

    if (task.dueDate) {
        const today = getLocalDateString();
        const isOverdue = task.dueDate < today && !task.completed;

        dueDate.textContent = isOverdue
            ? `Overdue · ${formatDate(task.dueDate)}`
            : `Due ${formatDate(task.dueDate)}`;

        if (isOverdue) {
            dueDate.classList.add("overdue");
        }
    } else {
        dueDate.textContent = "No due date";
    }

    meta.appendChild(dueDate);
    content.appendChild(meta);

    // Task controls
    const controls = document.createElement("div");
    controls.className = "task-controls";

    const editButton = document.createElement("button");

    editButton.type = "button";
    editButton.className = "task-control-button";
    editButton.textContent = "Edit";
    editButton.setAttribute("aria-label", `Edit ${task.title}`);

    editButton.addEventListener("click", () => {
        openModal(task);
    });

    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.className = "task-control-button delete";
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute("aria-label", `Delete ${task.title}`);

    deleteButton.addEventListener("click", () => {
        deleteTask(task.id);
    });

    controls.appendChild(editButton);
    controls.appendChild(deleteButton);

    taskItem.appendChild(checkbox);
    taskItem.appendChild(content);
    taskItem.appendChild(controls);

    return taskItem;
}

// ==========================================
// FILTER TASKS
// ==========================================

function getFilteredTasks() {
    let filteredTasks = [...tasks];

    if (currentFilter === "today") {
        const today = getLocalDateString();

        filteredTasks = filteredTasks.filter(task => {
            return task.dueDate === today && !task.completed;
        });
    }

    if (currentFilter === "pending") {
        filteredTasks = filteredTasks.filter(
            task => !task.completed
        );
    }

    if (currentFilter === "completed") {
        filteredTasks = filteredTasks.filter(
            task => task.completed
        );
    }

    return filteredTasks;
}

// ==========================================
// SORT TASKS
// ==========================================

function sortTaskList(taskArray) {
    const sortValue = sortTasks.value;

    const priorityOrder = {
        high: 3,
        medium: 2,
        low: 1
    };

    if (sortValue === "newest") {
        taskArray.sort((a, b) => {
            return new Date(b.createdAt || 0) -
                   new Date(a.createdAt || 0);
        });
    }

    if (sortValue === "oldest") {
        taskArray.sort((a, b) => {
            return new Date(a.createdAt || 0) -
                   new Date(b.createdAt || 0);
        });
    }

    if (sortValue === "priority") {
        taskArray.sort((a, b) => {
            return (
                (priorityOrder[b.priority] || 0) -
                (priorityOrder[a.priority] || 0)
            );
        });
    }

    return taskArray;
}

// ==========================================
// RENDER TASKS
// ==========================================

function renderTasks() {
    taskList.replaceChildren();

    const filteredTasks = sortTaskList(getFilteredTasks());

    filteredTasks.forEach(task => {
        taskList.appendChild(createTaskElement(task));
    });

    if (filteredTasks.length === 0) {
        emptyState.classList.add("show");
    } else {
        emptyState.classList.remove("show");
    }
}

// ==========================================
// DASHBOARD STATISTICS
// ==========================================

function updateDashboard() {
    const total = tasks.length;

    const completed = tasks.filter(
        task => task.completed
    ).length;

    const pending = total - completed;

    const completionRate = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    document.getElementById("total-tasks").textContent = total;

    document.getElementById("pending-tasks").textContent = pending;

    document.getElementById("completed-tasks").textContent = completed;

    document.getElementById("completion-rate").textContent =
        `${completionRate}%`;

    document.getElementById("progress-fill").style.width =
        `${completionRate}%`;

    document.getElementById("progress-summary").textContent =
        `${completed} of ${total} tasks completed`;

    document.getElementById("all-count").textContent = total;
}

// ==========================================
// FILTER NAVIGATION
// ==========================================

function updateActiveFilter() {
    document.querySelectorAll("[data-filter]").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.filter === currentFilter
        );
    });
}

function handleFilterChange(filter) {
    currentFilter = filter;

    updateActiveFilter();
    renderTasks();
}

// ==========================================
// RENDER APPLICATION
// ==========================================

function renderApp() {
    renderTasks();
    updateDashboard();
    updateActiveFilter();
}

// ==========================================
// EVENT LISTENERS
// ==========================================

// Open modal buttons
document.querySelectorAll('[id="open-task-modal"]').forEach(button => {
    button.addEventListener("click", () => {
        openModal();
    });
});

// Close modal button
document.getElementById("close-task-modal")
    .addEventListener("click", closeModal);

// Cancel button
document.getElementById("cancel-task")
    .addEventListener("click", closeModal);

// Close modal when clicking outside
taskModal.addEventListener("click", function (event) {
    if (event.target === taskModal) {
        closeModal();
    }
});

// Escape key
document.addEventListener("keydown", function (event) {
    if (
        event.key === "Escape" &&
        taskModal.classList.contains("active")
    ) {
        closeModal();
    }
});

// Navigation filters
document.querySelectorAll(".nav-item[data-filter]").forEach(button => {
    button.addEventListener("click", () => {
        handleFilterChange(button.dataset.filter);
    });
});

// Task section filters
document.querySelectorAll(".filter-button[data-filter]").forEach(button => {
    button.addEventListener("click", () => {
        handleFilterChange(button.dataset.filter);
    });
});

// Sorting
sortTasks.addEventListener("change", renderTasks);

// ==========================================
// INITIALIZATION
// ==========================================

function initializeApp() {
    loadTasks();
    displayCurrentDate();
    renderApp();
}

initializeApp();