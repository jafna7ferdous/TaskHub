/**
 * auth.js
 * All authentication logic: register, login, logout and page protection.
 * The users live in the MySQL database. This file only talks to the server.
 */

const Auth = {
  /**
   * Create a new account.
   * Returns { ok: true } or { ok: false, message }.
   */
  async register(name, email, password) {
    try {
      await Utils.request("/api/register", "POST", { name, email, password });
      return { ok: true };
    } catch (error) {
      return { ok: false, message: error.message };
    }
  },

  /**
   * Check credentials. The server starts the session if they are correct.
   * "remember" = true keeps the user logged in after the browser closes.
   */
  async login(email, password, remember) {
    try {
      await Utils.request("/api/login", "POST", { email, password, remember });
      Utils.setCookie("miniapp_last_email", email, 30);
      return { ok: true };
    } catch (error) {
      return { ok: false, message: error.message };
    }
  },

  /** Tell the server to end the session, then go back to the login page. */
  async logout() {
    try {
      await Utils.request("/api/logout", "POST");
    } catch (error) {
      console.error("Logout failed:", error);
    }
    window.location.href = "login.html";
  },

  /** Ask the server who is logged in. Returns the user object, or null. */
  async getCurrentUser() {
    try {
      return await Utils.request("/api/me", "GET");
    } catch (error) {
      return null;
    }
  },

  /**
   * Page guard for protected pages: redirects to login if not logged in.
   * Returns the current user when allowed.
   */
  async requireLogin() {
    const user = await Auth.getCurrentUser();
    if (!user) {
      window.location.replace("login.html");
      return null;
    }
    return user;
  },

  /** Page guard for login/register pages: logged-in users go to the app. */
  async redirectIfLoggedIn() {
    const user = await Auth.getCurrentUser();
    if (user) {
      window.location.replace("dashboard.html");
    }
  },

  /** Permanently delete the current user's account and their tasks. */
  async deleteAccount() {
    try {
      await Utils.request("/api/me", "DELETE");
      window.location.href = "login.html";
    } catch (error) {
      alert(error.message);
    }
  },
};
