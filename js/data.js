// Data service (Activity 8): same method names as Activity 6,
// but every method now calls the backend API instead of localStorage.
import { API_BASE_URL } from "./config.js";

async function request(path, method = "GET", body) {
  const options = { method };
  if (body !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(API_BASE_URL + path, options);
  } catch {
    throw new Error(
      "Could not reach the server. Check your internet connection and try again. " +
      "If the service was idle it may need up to a minute to start."
    );
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`The server sent an unexpected response (HTTP ${response.status}). Please try again.`);
  }

  if (!response.ok) {
    throw new Error(data.message || "The request failed.");
  }
  return data;
}

// Only the four editable fields are sent; the backend generates the id.
function editableFields(record) {
  return {
    title: record.title,
    category: record.category,
    description: record.description,
    status: record.status
  };
}

export const recordService = {
  list() {
    return request("/api/records");
  },
  get(id) {
    return request(`/api/records/${id}`);
  },
  create(record) {
    return request("/api/records", "POST", editableFields(record));
  },
  update(id, record) {
    return request(`/api/records/${id}`, "PUT", editableFields(record));
  },
  remove(id) {
    return request(`/api/records/${id}`, "DELETE");
  }
};
