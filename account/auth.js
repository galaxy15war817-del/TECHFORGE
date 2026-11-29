"use strict";

const AUTH_HOME = "../index.html";
const USERS_KEY = "techforgeUsers";
const SESSION_KEY = "techforgeCurrentUser";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const views = {
  welcome: document.getElementById("welcomeView"),
  login: document.getElementById("loginView"),
  register: document.getElementById("registerView"),
  success: document.getElementById("successView")
};

function normalizedEmail(value) {
  return String(value ?? "").trim().toLowerCase();
}

/* Demo account storage only; localStorage is not a secure authentication backend. */
function getUsers() {
  const storedUsers = localStorage.getItem(USERS_KEY);
  if (!storedUsers) return [];

  const users = JSON.parse(storedUsers);
  if (!Array.isArray(users)) {
    throw new Error("Saved account data has an invalid format.");
  }

  return users.filter(user => user && typeof user === "object");
}

function saveUsers(users) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    return true;
  } catch (error) {
    return false;
  }
}

function showView(viewName) {
  const activeView = views[viewName];
  if (!activeView) return;

  Object.entries(views).forEach(([name, element]) => {
    const isActive = name === viewName;
    element.hidden = !isActive;
    element.classList.toggle("is-visible", isActive);

    if (isActive) {
      element.style.animation = "none";
      void element.offsetWidth;
      element.style.animation = "";
    }
  });

  const firstInput = activeView.querySelector("input");
  if (firstInput) {
    window.setTimeout(() => {
      if (activeView.hidden) return;
      try {
        firstInput.focus({ preventScroll: true });
      } catch (error) {
        firstInput.focus();
      }
    }, 100);
  }
}

function showMessage(id, message, isError = false) {
  const element = document.getElementById(id);
  if (!element) return;
  element.textContent = message;
  element.classList.toggle("is-error", isError);
}

function showPassword(button) {
  const input = document.getElementById(button.dataset.togglePassword);
  if (!input) return;

  const shouldShow = input.type === "password";
  input.type = shouldShow ? "text" : "password";
  button.textContent = shouldShow ? "HIDE" : "SHOW";
  button.setAttribute("aria-label", shouldShow ? "Hide password" : "Show password");
  button.setAttribute("aria-pressed", String(shouldShow));
}

function finishAuthentication(userName, isNewUser) {
  document.getElementById("successMessage").textContent = isNewUser
    ? `Your account is ready, ${userName}. Taking you to the website...`
    : `Welcome back, ${userName}. Taking you to the website...`;

  showView("success");
  window.setTimeout(() => {
    window.location.replace(AUTH_HOME);
  }, 1450);
}

function readUsersOrReport(messageId) {
  try {
    return getUsers();
  } catch (error) {
    console.error("TECHFORGE account storage read error:", error);
    showMessage(
      messageId,
      "Saved account data could not be read. Your existing account data was not changed. Check browser storage before trying again.",
      true
    );
    return null;
  }
}

/* View navigation */
document.getElementById("chooseLogin").addEventListener("click", () => showView("login"));
document.getElementById("chooseRegister").addEventListener("click", () => showView("register"));
document.querySelectorAll("[data-back]").forEach(button => {
  button.addEventListener("click", () => showView("welcome"));
});
document.getElementById("switchToRegister").addEventListener("click", () => showView("register"));
document.getElementById("switchToLogin").addEventListener("click", () => showView("login"));
document.querySelectorAll("[data-toggle-password]").forEach(button => {
  button.addEventListener("click", () => showPassword(button));
});

/* Login */
document.getElementById("loginForm").addEventListener("submit", event => {
  event.preventDefault();
  showMessage("loginMessage", "");

  const email = normalizedEmail(document.getElementById("loginEmail").value);
  const password = document.getElementById("loginPassword").value;

  if (!EMAIL_PATTERN.test(email)) {
    showMessage("loginMessage", "Enter a valid email address.", true);
    return;
  }
  if (!password) {
    showMessage("loginMessage", "Enter your password.", true);
    return;
  }

  const users = readUsersOrReport("loginMessage");
  if (!users) return;

  const user = users.find(account =>
    normalizedEmail(account.email) === email && account.password === password
  );

  if (!user) {
    showMessage(
      "loginMessage",
      "We couldn't match that email and password. Check your details or create an account.",
      true
    );
    return;
  }

  try {
    localStorage.setItem(SESSION_KEY, normalizedEmail(user.email));
  } catch (error) {
    showMessage("loginMessage", "Browser storage is unavailable. Please enable local storage and try again.", true);
    return;
  }

  finishAuthentication(user.name || "there", false);
});

/* Registration */
document.getElementById("registerForm").addEventListener("submit", event => {
  event.preventDefault();
  showMessage("registerMessage", "");

  const name = document.getElementById("registerName").value.trim();
  const email = normalizedEmail(document.getElementById("registerEmail").value);
  const password = document.getElementById("registerPassword").value;
  const confirmPassword = document.getElementById("registerConfirm").value;

  if (name.length < 2) {
    showMessage("registerMessage", "Your display name must contain at least 2 characters.", true);
    return;
  }
  if (!EMAIL_PATTERN.test(email)) {
    showMessage("registerMessage", "Enter a valid email address.", true);
    return;
  }
  if (password.length < 6) {
    showMessage("registerMessage", "Use a password with at least 6 characters.", true);
    return;
  }
  if (password !== confirmPassword) {
    showMessage("registerMessage", "Those passwords don't match yet. Try again.", true);
    return;
  }

  const users = readUsersOrReport("registerMessage");
  if (!users) return;

  if (users.some(user => normalizedEmail(user.email) === email)) {
    showMessage("registerMessage", "An account with this email already exists. Try logging in instead.", true);
    return;
  }

  const newUser = {
    id: Date.now(),
    name,
    email,
    password,
    profilePicture: "",
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  if (!saveUsers(users)) {
    showMessage("registerMessage", "Browser storage is unavailable. Please enable local storage and try again.", true);
    return;
  }

  try {
    localStorage.setItem(SESSION_KEY, email);
  } catch (error) {
    showMessage("registerMessage", "Your account was saved, but this browser couldn't start the session. You can try logging in again.", true);
    return;
  }

  finishAuthentication(name, true);
});
