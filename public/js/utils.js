/**
 * utils.js
 * Reusable helper functions shared by every page (DRY principle).
 * Loaded with a normal <script> tag on every page.
 */

const Utils = {
  /** Short alias for document.getElementById. */
  $(id) {
    return document.getElementById(id);
  },

  /**
   * Safely read and parse JSON from localStorage.
   * try/catch protects us from corrupted data.
   */
  readStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      console.error("Could not read storage key:", key, error);
      return fallback;
    }
  },

  /** Safely write a value to localStorage as JSON. Returns true on success. */
  writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error("Could not write storage key:", key, error);
      return false;
    }
  },

  /**
   * Create a cookie. Cookies are used to remember the last email typed
   * on the login form.
   */
  setCookie(name, value, days) {
    try {
      const expires = new Date(Date.now() + days * 86400000).toUTCString();
      document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
    } catch (error) {
      console.error("Could not set cookie:", error);
    }
  },

  /** Read a cookie value by name (empty string when not found). */
  getCookie(name) {
    try {
      const match = document.cookie
        .split("; ")
        .find((item) => item.startsWith(name + "="));
      return match ? decodeURIComponent(match.split("=")[1]) : "";
    } catch (error) {
      return "";
    }
  },

  /**
   * Send a request to the server and return the answer as an object.
   * We wrote this once so we do not repeat fetch() on every page (DRY).
   * If the server answers with an error, it is thrown so the caller can catch it.
   */
  async request(url, method, data) {
    const options = {
      method: method,
      headers: { "Content-Type": "application/json" },
    };
    // GET and DELETE requests have no body
    if (data) {
      options.body = JSON.stringify(data);
    }

    const response = await fetch(url, options);

    // If the answer is not JSON we keep an empty object instead of crashing
    let result = {};
    try {
      result = await response.json();
    } catch (error) {
      result = {};
    }

    if (!response.ok) {
      const error = new Error(result.message || "Something went wrong. Please try again.");
      error.status = response.status;
      throw error;
    }
    return result;
  },

  /** Returns true if the text looks like a valid email address. */
  isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  },

  /** Show an error message under a form field and highlight the input. */
  setFieldError(inputId, message) {
    const input = Utils.$(inputId);
    const errorBox = Utils.$(inputId + "Error");
    if (errorBox) errorBox.textContent = message || "";
    if (input) input.classList.toggle("invalid", Boolean(message));
    return !message; // true when the field is valid
  },

  /** Show a banner message (type: "error" or "success"). */
  showAlert(alertId, message, type = "error") {
    const box = Utils.$(alertId);
    if (!box) return;
    box.textContent = message;
    box.className = `alert ${type} show`;
  },

  /** Hide a banner message. */
  hideAlert(alertId) {
    const box = Utils.$(alertId);
    if (box) box.className = "alert";
  },

  /** Wire every "Show/Hide" button so it toggles its password input. */
  enablePasswordToggles() {
    document.querySelectorAll(".toggle-password").forEach((button) => {
      button.addEventListener("click", () => {
        const input = Utils.$(button.dataset.target);
        const isHidden = input.type === "password";
        input.type = isHidden ? "text" : "password";
        button.textContent = isHidden ? "Hide" : "Show";
      });
    });
  },

  /** Escape text before putting it in innerHTML to prevent XSS. */
  escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  },

  /** Format a timestamp as a readable local date. */
  formatDate(timestamp) {
    return new Date(timestamp).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  },
};
