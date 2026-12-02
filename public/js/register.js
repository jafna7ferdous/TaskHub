/**
 * register.js
 * Handles the registration form on register.html.
 */

Auth.redirectIfLoggedIn();
Utils.enablePasswordToggles();

const registerForm = Utils.$("registerForm");

/** Validate all fields; returns true only if every field is valid. */
function validateRegisterForm(name, email, password, confirmPassword) {
  const results = [
    Utils.setFieldError("name", name.length < 2 ? "Please enter your full name." : ""),
    Utils.setFieldError("email", !Utils.isValidEmail(email) ? "Please enter a valid email address." : ""),
    Utils.setFieldError("password", password.length < 6 ? "Password must be at least 6 characters." : ""),
    Utils.setFieldError("confirmPassword", password !== confirmPassword ? "Passwords do not match." : ""),
  ];
  return results.every(Boolean);
}

/** Update the password strength bar while the user types. */
function updateStrengthMeter(password) {
  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 10) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  const levels = [
    { width: "0%", color: "#e5e7eb", label: "" },
    { width: "20%", color: "#dc2626", label: "Very weak" },
    { width: "40%", color: "#f97316", label: "Weak" },
    { width: "60%", color: "#eab308", label: "Okay" },
    { width: "80%", color: "#84cc16", label: "Strong" },
    { width: "100%", color: "#16a34a", label: "Very strong" },
  ];
  const level = password ? levels[Math.max(1, score)] : levels[0];
  Utils.$("strengthBar").style.width = level.width;
  Utils.$("strengthBar").style.background = level.color;
  Utils.$("strengthText").textContent = level.label;
}

Utils.$("password").addEventListener("input", (event) => updateStrengthMeter(event.target.value));

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  Utils.hideAlert("formAlert");

  const name = Utils.$("name").value.trim();
  const email = Utils.$("email").value.trim().toLowerCase();
  const password = Utils.$("password").value;
  const confirmPassword = Utils.$("confirmPassword").value;

  if (!validateRegisterForm(name, email, password, confirmPassword)) return;

  const result = await Auth.register(name, email, password);
  if (!result.ok) {
    Utils.showAlert("formAlert", result.message, "error");
    return;
  }

  // Tell the login page to show a success message.
  sessionStorage.setItem("miniapp_flash", "Registration successful! Please log in.");
  window.location.href = "login.html";
});
