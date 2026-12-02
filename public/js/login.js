/**
 * login.js
 * Handles the login form on login.html.
 */

Auth.redirectIfLoggedIn();
Utils.enablePasswordToggles();

const loginForm = Utils.$("loginForm");

// Show a one-time success message after registering.
const flashMessage = sessionStorage.getItem("miniapp_flash");
if (flashMessage) {
  Utils.showAlert("formAlert", flashMessage, "success");
  sessionStorage.removeItem("miniapp_flash");
}

// Pre-fill the email using the cookie from the last successful login.
Utils.$("email").value = Utils.getCookie("miniapp_last_email");

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!Utils.$("formAlert").classList.contains("success")) Utils.hideAlert("formAlert");

  const email = Utils.$("email").value.trim().toLowerCase();
  const password = Utils.$("password").value;
  const remember = Utils.$("remember").checked;

  const isValid = [
    Utils.setFieldError("email", !Utils.isValidEmail(email) ? "Please enter a valid email address." : ""),
    Utils.setFieldError("password", !password ? "Please enter your password." : ""),
  ].every(Boolean);
  if (!isValid) return;

  const result = await Auth.login(email, password, remember);
  if (!result.ok) {
    Utils.showAlert("formAlert", result.message, "error");
    return;
  }
  window.location.href = "dashboard.html";
});
