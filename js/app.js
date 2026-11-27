import { recordService } from "./data.js";
import { API_BASE_URL } from "./config.js";

document.getElementById("api-guide-link").href = API_BASE_URL + "/";
document.getElementById("api-guide-link").textContent = API_BASE_URL + "/";
document.getElementById("health-link").href = API_BASE_URL + "/health";
document.getElementById("health-link").textContent = API_BASE_URL + "/health";

const STATUSES = ["Pending", "In progress", "Completed"];

// Page elements
const form = document.getElementById("record-form");
const formHeading = document.getElementById("form-heading");
const editingIdText = document.getElementById("editing-id");
const titleInput = document.getElementById("title");
const categoryInput = document.getElementById("category");
const descriptionInput = document.getElementById("description");
const statusInput = document.getElementById("status");
const saveButton = document.getElementById("save-button");
const cancelEditButton = document.getElementById("cancel-edit");

const messageBox = document.getElementById("message");
const searchInput = document.getElementById("search");
const statusFilter = document.getElementById("status-filter");
const countText = document.getElementById("record-count");
const emptyText = document.getElementById("empty-message");
const list = document.getElementById("record-list");

const details = document.getElementById("details");
const closeDetailsButton = document.getElementById("close-details");

let records = [];
let editingId = null; // null means "adding a new record"
let busy = false;

// ---------- Messages ----------
let messageTimer;
function showMessage(text, type = "success") {
  clearTimeout(messageTimer);
  messageBox.textContent = text;
  messageBox.className = `message ${type}`;
  messageBox.hidden = false;
  if (type === "success") {
    messageTimer = setTimeout(() => { messageBox.hidden = true; }, 5000);
  }
}

function hideMessage() {
  clearTimeout(messageTimer);
  messageBox.hidden = true;
}

// ---------- Validation ----------
function readForm() {
  return {
    title: titleInput.value.trim(),
    category: categoryInput.value.trim(),
    description: descriptionInput.value.trim(),
    status: statusInput.value
  };
}

function validate(record) {
  const errors = [];
  if (record.title.length < 3 || record.title.length > 80) {
    errors.push("Title must have 3 to 80 characters.");
  }
  if (record.category.length < 2 || record.category.length > 40) {
    errors.push("Category must have 2 to 40 characters.");
  }
  if (record.description.length < 5 || record.description.length > 300) {
    errors.push("Description must have 5 to 300 characters.");
  }
  if (!STATUSES.includes(record.status)) {
    errors.push("Status must be Pending, In progress or Completed.");
  }
  return errors;
}

// ---------- Rendering ----------
function statusClass(status) {
  return status.toLowerCase().replace(/\s+/g, "-");
}

function makeButton(text, className, onClick, label) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `button small ${className}`.trim();
  button.textContent = text;
  if (label) button.setAttribute("aria-label", label);
  button.addEventListener("click", onClick);
  return button;
}

function filteredRecords() {
  const term = searchInput.value.trim().toLowerCase();
  const status = statusFilter.value;
  return records.filter(record =>
    record.title.toLowerCase().includes(term) &&
    (status === "All" || record.status === status)
  );
}

function render() {
  const shown = filteredRecords();
  list.replaceChildren();

  countText.textContent = `Showing ${shown.length} of ${records.length} record${records.length === 1 ? "" : "s"}`;

  if (records.length === 0) {
    emptyText.textContent = "There are no records yet. Use the form to add the first ticket.";
    emptyText.hidden = false;
  } else if (shown.length === 0) {
    emptyText.textContent = "No records match your search or status filter.";
    emptyText.hidden = false;
  } else {
    emptyText.hidden = true;
  }

  for (const record of shown) {
    const item = document.createElement("li");
    item.className = "record";

    const head = document.createElement("div");
    head.className = "record-head";

    const title = document.createElement("h4");
    title.className = "record-title";
    title.textContent = `#${record.id} ${record.title}`;

    const badge = document.createElement("span");
    badge.className = `badge ${statusClass(record.status)}`;
    badge.textContent = record.status;

    head.append(title, badge);

    const meta = document.createElement("p");
    meta.className = "record-meta";
    meta.textContent = `Category: ${record.category}`;

    const actions = document.createElement("div");
    actions.className = "record-actions";
    actions.append(
      makeButton("View", "", () => viewRecord(record.id), `View record ${record.id}`),
      makeButton("Edit", "", () => startEdit(record.id), `Edit record ${record.id}`),
      makeButton("Delete", "danger", () => deleteRecord(record.id), `Delete record ${record.id}`)
    );

    item.append(head, meta, actions);
    list.append(item);
  }
}

const retryButton = document.getElementById("retry-button");

// Load records from the backend. Shows "Loading records" while waiting.
async function loadRecords() {
  retryButton.hidden = true;
  if (records.length === 0) {
    list.replaceChildren();
    countText.textContent = "";
    emptyText.textContent = "Loading records…";
    emptyText.hidden = false;
  }
  try {
    records = await recordService.list();
    render();
  } catch (error) {
    records = [];
    list.replaceChildren();
    countText.textContent = "";
    emptyText.textContent = `Records could not be loaded. ${error.message}`;
    emptyText.hidden = false;
    retryButton.hidden = false;
    throw error;
  }
}

retryButton.addEventListener("click", () => {
  loadRecords().catch(error => showMessage(error.message, "error"));
});

// ---------- Actions ----------
async function viewRecord(id) {
  try {
    const record = await recordService.get(id);
    document.getElementById("detail-id").textContent = record.id;
    document.getElementById("detail-title").textContent = record.title;
    document.getElementById("detail-category").textContent = record.category;
    document.getElementById("detail-description").textContent = record.description;
    document.getElementById("detail-status").textContent = record.status;
    details.hidden = false;
    details.focus();
    details.scrollIntoView({ behavior: "smooth", block: "nearest" });
  } catch (error) {
    showMessage(error.message, "error");
  }
}

async function startEdit(id) {
  try {
    const record = await recordService.get(id);
    editingId = record.id;
    titleInput.value = record.title;
    categoryInput.value = record.category;
    descriptionInput.value = record.description;
    statusInput.value = record.status;

    formHeading.textContent = "Edit ticket";
    editingIdText.textContent = `Editing record ID ${record.id} (the ID cannot be changed).`;
    editingIdText.hidden = false;
    saveButton.textContent = "Save changes";
    cancelEditButton.hidden = false;
    hideMessage();
    form.scrollIntoView({ behavior: "smooth", block: "start" });
    titleInput.focus();
  } catch (error) {
    showMessage(error.message, "error");
  }
}

function resetForm() {
  editingId = null;
  form.reset();
  statusInput.value = "Pending";
  formHeading.textContent = "Add a new ticket";
  editingIdText.hidden = true;
  saveButton.textContent = "Add ticket";
  cancelEditButton.hidden = true;
}

async function deleteRecord(id) {
  const record = records.find(item => item.id === id);
  const name = record ? `"${record.title}"` : `record ${id}`;
  if (!confirm(`Delete ${name}? This cannot be undone.`)) {
    showMessage("Deletion cancelled. The record was kept.", "info");
    return;
  }
  try {
    const result = await recordService.remove(id);
    if (editingId === id) resetForm();
    if (!details.hidden && document.getElementById("detail-id").textContent === String(id)) {
      details.hidden = true;
    }
    await loadRecords();
    showMessage(result.message || "Record deleted.", "success");
  } catch (error) {
    showMessage(error.message, "error");
  }
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (busy) return;

  const record = readForm();
  const errors = validate(record);
  if (errors.length > 0) {
    showMessage(errors.join(" "), "error");
    return;
  }

  busy = true;
  saveButton.disabled = true;
  try {
    if (editingId === null) {
      const created = await recordService.create(record);
      showMessage(`Ticket #${created.id} was added.`, "success");
    } else {
      const updated = await recordService.update(editingId, record);
      showMessage(`Ticket #${updated.id} was updated.`, "success");
    }
    resetForm();
    await loadRecords();
  } catch (error) {
    showMessage(error.message, "error");
  } finally {
    busy = false;
    saveButton.disabled = false;
  }
});

cancelEditButton.addEventListener("click", () => {
  resetForm();
  showMessage("Edit cancelled. No changes were saved.", "info");
});

closeDetailsButton.addEventListener("click", () => {
  details.hidden = true;
});

searchInput.addEventListener("input", render);
statusFilter.addEventListener("change", render);

loadRecords().catch(error => showMessage(error.message, "error"));
