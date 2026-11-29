"use strict";

/* Client-side navigation guard for the demo site; this is not server-side access control. */
(function protectPage() {
    const LOGIN_PAGE = "account/index.html";
    const USERS_KEY = "techforgeUsers";
    const SESSION_KEY = "techforgeCurrentUser";

    function normalizeEmail(value) {
        return typeof value === "string" ? value.trim().toLowerCase() : "";
    }

    function redirectToLogin() {
        window.location.replace(LOGIN_PAGE);
    }

    try {
        const currentEmail = normalizeEmail(localStorage.getItem(SESSION_KEY));
        const storedUsers = localStorage.getItem(USERS_KEY);
        const users = storedUsers ? JSON.parse(storedUsers) : [];

        if (!currentEmail || !Array.isArray(users)) {
            localStorage.removeItem(SESSION_KEY);
            redirectToLogin();
            return;
        }

        const currentUser = users.find(user =>
            user && normalizeEmail(user.email) === currentEmail
        );

        if (!currentUser) {
            localStorage.removeItem(SESSION_KEY);
            redirectToLogin();
        }
    } catch (error) {
        console.error("TECHFORGE page protection error:", error);
        redirectToLogin();
    }
})();
