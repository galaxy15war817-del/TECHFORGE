
"use strict";

/*
 * TECHFORGE — LOCAL KNOWLEDGE CHAT WIDGET
 * No API key and no external AI service.
 *
 * Expected project layout:
 *   chatbot/techforge-chatbot.js
 *   chatbot/techforge-chatbot.css
 *   chatbot/techforge-knowledge.js   (optional, recommended)
 *   images/robot.jpg
 */

(function initTechForgeAI() {
    if (document.querySelector(".tf-ai-widget")) return;

    const scriptElement = document.currentScript;

    if (!scriptElement || !scriptElement.src) {
        console.error(
            "TECHFORGE Forge: Could not determine the chatbot script URL."
        );
        return;
    }

    const scriptURL = scriptElement.src;

    // CSS is in the same folder as this JavaScript file.
    const cssURL = new URL(
        "techforge-chatbot.css",
        scriptURL
    ).href;

    // The robot image is in the root images folder.
    const robotURL = new URL(
        "../images/robot.jpg",
        scriptURL
    ).href;

    const THEME_KEY = "techforgeTheme";

    /* =========================================
       LOAD CHATBOT STYLES
    ========================================= */

    /*
     * Load the widget stylesheet before allowing the widget to appear.
     * This prevents the launcher/panel from flashing unstyled on refresh.
     */
    let widget = null;
    let stylesheetReady = false;

    const existingStylesheet = Array.from(
        document.querySelectorAll('link[rel="stylesheet"]')
    ).find(function (link) {
        return link.href === cssURL;
    });

    const stylesheet = existingStylesheet || document.createElement("link");

    function revealWidgetAfterStylesLoad() {
        if (!stylesheetReady || !widget) {
            return;
        }

        // The page-level critical CSS keeps the widget hidden until this point.
        widget.dataset.tfAiReady = "true";
        widget.removeAttribute("data-tf-ai-loading");
        widget.style.removeProperty("visibility");
    }

    function handleStylesheetReady() {
        stylesheetReady = true;
        revealWidgetAfterStylesLoad();
    }

    if (existingStylesheet && existingStylesheet.sheet) {
        stylesheetReady = true;
    } else {
        stylesheet.rel = "stylesheet";
        stylesheet.href = cssURL;
        stylesheet.addEventListener("load", handleStylesheetReady, { once: true });
        stylesheet.addEventListener("error", function () {
            console.error(
                "TECHFORGE Forge: Chat stylesheet could not load. " +
                "Check that chatbot/techforge-chatbot.css exists."
            );
        }, { once: true });

        if (!existingStylesheet) {
            document.head.appendChild(stylesheet);
        }
    }

    /* =========================================
       CREATE CHAT WIDGET
    ========================================= */

    widget = document.createElement("div");

    widget.className = "tf-ai-widget";
    widget.dataset.tfAiLoading = "true";
    widget.dataset.tfAiReady = "false";
    widget.style.visibility = "hidden";

    widget.innerHTML = `
        <button
            class="tf-ai-launcher"
            id="tfAIStart"
            type="button"
            aria-label="Open Forge assistant"
            aria-expanded="false"
            aria-controls="tfAIPanel"
            title="Chat with Forge">

            <span
                class="tf-ai-launcher-ring"
                aria-hidden="true">
            </span>

            <img
                src="${robotURL}"
                alt=""
                width="64"
                height="64">

            <span
                class="tf-ai-launcher-label"
                aria-hidden="true">
                Chat with Forge
            </span>

            <span
                class="tf-ai-launcher-dot"
                aria-hidden="true">
            </span>
        </button>

        <section
            class="tf-ai-panel"
            id="tfAIPanel"
            role="dialog"
            aria-label="Forge assistant"
            aria-modal="false"
            aria-hidden="true"
            inert>

            <header class="tf-ai-header">
                <div class="tf-ai-brand">
                    <div class="tf-ai-avatar">
                        <img
                            src="${robotURL}"
                            alt=""
                            width="42"
                            height="42">
                    </div>

                    <div class="tf-ai-heading">
                        <strong>FORGE ASSISTANT</strong>

                        <div class="tf-ai-subtitle">
                            <span
                                class="tf-ai-status-dot"
                                aria-hidden="true">
                            </span>

                            <span>Knowledge assistant · Ready</span>
                        </div>
                    </div>
                </div>

                <div class="tf-ai-header-actions">
                    <button
                        class="tf-ai-icon-button"
                        type="button"
                        data-tf-action="theme"
                        aria-label="Switch chatbot theme"
                        title="Switch chatbot theme">
                        ☼
                    </button>

                    <button
                        class="tf-ai-icon-button"
                        type="button"
                        data-tf-action="clear"
                        aria-label="Start a new chat"
                        title="Start a new chat">
                        ↺
                    </button>

                    <button
                        class="tf-ai-icon-button"
                        type="button"
                        data-tf-action="close"
                        aria-label="Close chat"
                        title="Close chat">
                        ×
                    </button>
                </div>
            </header>

            <div
                class="tf-ai-messages"
                id="tfAIMessages"
                role="log"
                aria-live="polite"
                aria-relevant="additions text">

                <div
                    class="tf-ai-welcome"
                    id="tfAIWelcome">

                    <img
                        src="${robotURL}"
                        alt="Forge robot"
                        width="82"
                        height="82">

                    <h3>Hi there! I'm Forge.</h3>

                    <p>
                        I can answer questions from my TECHFORGE
                        knowledge base. Ask about the website,
                        coding, technology, or project ideas.
                    </p>

                    <div class="tf-ai-suggestions">
                        <button
                            class="tf-ai-suggestion"
                            type="button"
                            data-tf-prompt="What is TECHFORGE?">
                            What is TECHFORGE?
                        </button>

                        <button
                            class="tf-ai-suggestion"
                            type="button"
                            data-tf-prompt="Give me a project idea">
                            Give me a project idea
                        </button>

                        <button
                            class="tf-ai-suggestion"
                            type="button"
                            data-tf-prompt="Help me with coding">
                            Help me with coding
                        </button>

                        <button
                            class="tf-ai-suggestion"
                            type="button"
                            data-tf-prompt="What can you help me with?">
                            What can you help me with?
                        </button>
                    </div>
                </div>
            </div>

            <form
                class="tf-ai-composer"
                id="tfAIForm">

                <div class="tf-ai-input-wrap">
                    <textarea
                        class="tf-ai-input"
                        id="tfAIInput"
                        name="message"
                        rows="1"
                        maxlength="2000"
                        placeholder="Ask Forge something..."
                        aria-label="Message for Forge"
                        autocomplete="off"
                        required></textarea>
                </div>

                <button
                    class="tf-ai-send"
                    id="tfAISend"
                    type="submit"
                    aria-label="Send message"
                    title="Send message">
                    ➤
                </button>
            </form>

            <footer class="tf-ai-footer">
                TECHFORGE · Local knowledge base
            </footer>
        </section>
    `;

    document.body.appendChild(widget);

    if (stylesheetReady) {
        revealWidgetAfterStylesLoad();
    }

    /* =========================================
       ELEMENT REFERENCES
    ========================================= */

    const launcher = widget.querySelector("#tfAIStart");
    const panel = widget.querySelector("#tfAIPanel");

    // A refresh must always start with a closed chat window.
    // The visitor can open it only by activating the launcher or a suggestion.
    panel.classList.remove("tf-ai-open");
    panel.setAttribute("aria-hidden", "true");
    panel.setAttribute("inert", "");
    launcher.setAttribute("aria-expanded", "false");
    const messages = widget.querySelector("#tfAIMessages");
    const form = widget.querySelector("#tfAIForm");
    const input = widget.querySelector("#tfAIInput");
    const sendButton = widget.querySelector("#tfAISend");

    let isTyping = false;
    let responseTimer = null;

    /* =========================================
       LOCAL KNOWLEDGE BASE
    ========================================= */

    // These built-in entries work even when the optional
    // techforge-knowledge.js file hasn't been loaded.

    const builtInKnowledge = {
        faq: [
            {
                keywords: [
                    "what is techforge",
                    "what is tech forge",
                    "tell me about techforge",
                    "what is this website",
                    "what is this site"
                ],

                answer:
                    "TECHFORGE is a technology-focused website project. " +
                    "Visitors can explore the Home, About, and Games " +
                    "pages to see the site's content and features."
            },

            {
                keywords: [
                    "what can you do",
                    "what can you help with",
                    "how can you help",
                    "your capabilities",
                    "what do you know",
                    "help me"
                ],

                answer:
                    "I can answer questions covered by my knowledge base, " +
                    "help you find website sections, and share basic coding " +
                    "and project guidance. If I don't know an answer, " +
                    "I'll say so rather than inventing details."
            },

            {
                keywords: [
                    "games page",
                    "game section",
                    "available games",
                    "game list",
                    "games"
                ],

                answer:
                    "Open the Games page on TECHFORGE to explore the " +
                    "listed games and activities. I don't have a verified " +
                    "list of every game title, so I won't make up names."
            },

            {
                keywords: [
                    "about page",
                    "about techforge",
                    "about section",
                    "who made techforge"
                ],

                answer:
                    "Visit the About page to read the information " +
                    "published about TECHFORGE and its creator. I won't " +
                    "guess details that aren't in my knowledge base."
            },

            {
                keywords: [
                    "learn coding",
                    "coding tips",
                    "programming tips",
                    "how to code",
                    "learn programming",
                    "html css javascript",
                    "help me with coding",
                    "coding"
                ],

                answer:
                    "Start with HTML for page structure, CSS for " +
                    "appearance, and JavaScript for interactions. Build " +
                    "one small feature at a time, test it, and check " +
                    "the browser console if something breaks."
            },

            {
                keywords: [
                    "project idea",
                    "project ideas",
                    "what should i build",
                    "give me an idea",
                    "coding project"
                ],

                answer:
                    "Try a responsive portfolio, a study planner, or " +
                    "an interactive quiz. Begin with one essential " +
                    "feature, make it work reliably, then improve " +
                    "its design and behavior."
            },

            {
                keywords: [
                    "website not working",
                    "page not loading",
                    "broken page",
                    "error on website",
                    "page not working"
                ],

                answer:
                    "Save your work, refresh the page, check filenames " +
                    "and relative paths, and open the browser developer " +
                    "console for errors. You can send me the error " +
                    "message after removing any private information."
            },

            {
                keywords: [
                    "api key",
                    "paid ai",
                    "api cost",
                    "do you use an api",
                    "external ai"
                ],

                answer:
                    "This version uses a local knowledge base and does " +
                    "not need an AI API key or an external AI service. " +
                    "Its answers come from stored information and " +
                    "matching rules, not from a large language model."
            },

            {
                keywords: [
                    "privacy",
                    "are you safe",
                    "is this private",
                    "do you collect data",
                    "are my messages private"
                ],

                answer:
                    "This knowledge-based chatbot does not send questions " +
                    "to an external AI service. That alone cannot guarantee " +
                    "the entire website is secure, so don't enter passwords, " +
                    "payment details, or other sensitive information into chat."
            },

            {
                keywords: [
                    "thank you",
                    "thanks forge",
                    "thanks"
                ],

                answer:
                    "You're welcome! Thanks for visiting TECHFORGE. " +
                    "Keep learning, building, and creating!"
            },

            {
                keywords: [
                    "goodbye",
                    "bye forge",
                    "see you",
                    "talk to you later"
                ],

                answer:
                    "See you next time! Thanks for visiting TECHFORGE."
            }
        ],

        navigation: [
            {
                keywords: [
                    "home page",
                    "homepage",
                    "main page",
                    "home"
                ],

                answer:
                    "Use the Home link or the TECHFORGE logo to " +
                    "return to the homepage."
            },

{
    id: "forge-identity",

    keywords: [
        "who created you",
        "who made you",
        "who built you",
        "who is your creator",
        "who developed you",
        "who programmed you",
        "who is forge",
        "what is forge",
        "are you the creator",
        "did you create techforge",
        "are you a real ai"
    ],

    answer:
        "I'm Forge, the virtual assistant for TECHFORGE! " +
        "I was built as part of the website's chatbot project. " +
        "TECHFORGE was created by Justine D. Sunga, an aspiring " +
        "developer. I answer questions using the information " +
        "and rules stored in my knowledge base."
},

            {
                keywords: [
                    "create account",
                    "register account",
                    "sign up",
                    "registration"
                ],

                answer:
                    "Open the Account Portal and choose Create an " +
                    "Account to view the registration form."
            },

            {
                keywords: [
                    "sign in",
                    "log in",
                    "login"
                ],

                answer:
                    "Open the Account Portal and choose Sign In " +
                    "to view the login form."
            }
        ],

fallback:
    "Sorry, my current information is limited, so I may not " +
    "be able to answer that question yet. You can ask me " +
    "about TECHFORGE, its creator, the website's purpose, " +
    "or basic coding and project ideas."
    };

    function normalizeText(value) {
        return String(value || "")
            .toLowerCase()
            .normalize("NFKD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9\s]/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    function getKnowledgeReply(message) {
        const normalizedMessage = normalizeText(message);

        if (
            /^(hi|hello|hey|yo|good morning|good afternoon|good evening)( forge| there)?$/
                .test(normalizedMessage)
        ) {
            return (
                "Hey there! I'm Forge, your TECHFORGE knowledge " +
                "assistant. Ask me about the website, coding, " +
                "or project ideas."
            );
        }

        const externalKnowledge = window.TECHFORGE_KNOWLEDGE;

        const knowledge =
            externalKnowledge &&
            typeof externalKnowledge === "object"
                ? externalKnowledge
                : builtInKnowledge;

        const entries = [];

        if (Array.isArray(knowledge.faq)) {
            entries.push.apply(entries, knowledge.faq);
        }

        if (Array.isArray(knowledge.navigation)) {
            entries.push.apply(entries, knowledge.navigation);
        }

        let bestEntry = null;
        let bestScore = 0;

        entries.forEach(function (entry) {
            if (
                !entry ||
                typeof entry.answer !== "string" ||
                !Array.isArray(entry.keywords)
            ) {
                return;
            }

            entry.keywords.forEach(function (keyword) {
                const normalizedKeyword = normalizeText(keyword);

                if (!normalizedKeyword) return;

                let score = 0;

                if (normalizedMessage === normalizedKeyword) {
                    score = 1000 + normalizedKeyword.length;
                } else if (
                    (" " + normalizedMessage + " ").includes(
                        " " + normalizedKeyword + " "
                    )
                ) {
                    score = 100 + normalizedKeyword.length;
                }

                if (score > bestScore) {
                    bestScore = score;
                    bestEntry = entry;
                }
            });
        });

        if (bestEntry) {
            return bestEntry.answer;
        }

        return typeof knowledge.fallback === "string"
            ? knowledge.fallback
            : builtInKnowledge.fallback;
    }

    /* =========================================
       DARK AND LIGHT THEME
    ========================================= */

    function applyWidgetTheme(theme) {
        const isLight = theme === "light";

        widget.classList.toggle("tf-ai-light", isLight);

        const themeButton = widget.querySelector(
            '[data-tf-action="theme"]'
        );

        themeButton.textContent = isLight ? "☾" : "☼";

        themeButton.setAttribute(
            "aria-label",
            isLight
                ? "Switch chatbot to dark mode"
                : "Switch chatbot to light mode"
        );
    }

    function readSavedTheme() {
        try {
            return localStorage.getItem(THEME_KEY) === "light"
                ? "light"
                : "dark";
        } catch (error) {
            return "dark";
        }
    }

    function syncTheme() {
        const pageIsLight =
            document.body.classList.contains("light-theme") ||
            document.documentElement.classList.contains("tf-light-theme");

        applyWidgetTheme(
            pageIsLight || readSavedTheme() === "light"
                ? "light"
                : "dark"
        );
    }

    syncTheme();

    const themeObserver = new MutationObserver(syncTheme);

    themeObserver.observe(document.body, {
        attributes: true,
        attributeFilter: ["class"]
    });

    themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"]
    });

    widget.querySelector(
        '[data-tf-action="theme"]'
    ).addEventListener("click", function () {
        const nextTheme = widget.classList.contains("tf-ai-light")
            ? "dark"
            : "light";

        try {
            localStorage.setItem(THEME_KEY, nextTheme);
        } catch (error) {
            // The theme can still change for this page.
        }

        if (document.querySelector("#themeToggle")) {
            document.body.classList.toggle(
                "light-theme",
                nextTheme === "light"
            );
        }

        applyWidgetTheme(nextTheme);
    });

    /* =========================================
       OPEN AND CLOSE CHAT
    ========================================= */

    function openChat() {
        panel.classList.add("tf-ai-open");
        panel.setAttribute("aria-hidden", "false");
        panel.removeAttribute("inert");

        launcher.setAttribute("aria-expanded", "true");
        launcher.setAttribute(
            "aria-label",
            "Close Forge assistant"
        );

        input.focus({ preventScroll: true });
    }

    function closeChat() {
        panel.classList.remove("tf-ai-open");
        panel.setAttribute("aria-hidden", "true");
        panel.setAttribute("inert", "");

        launcher.setAttribute("aria-expanded", "false");
        launcher.setAttribute(
            "aria-label",
            "Open Forge assistant"
        );

        launcher.focus({ preventScroll: true });
    }

    launcher.addEventListener("click", function () {
        if (panel.classList.contains("tf-ai-open")) {
            closeChat();
        } else {
            openChat();
        }
    });

    widget.querySelector(
        '[data-tf-action="close"]'
    ).addEventListener("click", closeChat);

    document.addEventListener("keydown", function (event) {
        if (
            event.key === "Escape" &&
            panel.classList.contains("tf-ai-open")
        ) {
            closeChat();
        }
    });

    /* =========================================
       MESSAGE HELPERS
    ========================================= */

    function getTimestamp() {
        return new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function scrollToLatestMessage() {
        messages.scrollTop = messages.scrollHeight;
    }

    function removeWelcome() {
        const welcome = messages.querySelector("#tfAIWelcome");

        if (welcome) {
            welcome.remove();
        }
    }

    function createAvatar() {
        const avatar = document.createElement("div");

        avatar.className = "tf-ai-message-avatar";

        const image = document.createElement("img");

        image.src = robotURL;
        image.alt = "";
        image.width = 27;
        image.height = 27;

        avatar.appendChild(image);

        return avatar;
    }

    function addMessage(text, sender) {
        removeWelcome();

        const row = document.createElement("div");

        row.className =
            "tf-ai-message " +
            (sender === "user"
                ? "tf-ai-user"
                : "tf-ai-assistant");

        if (sender !== "user") {
            row.appendChild(createAvatar());
        }

        const bubble = document.createElement("div");

        bubble.className = "tf-ai-bubble";

        const messageText = document.createElement("div");

        // textContent prevents chat messages from inserting HTML.
        messageText.textContent = String(text);

        bubble.appendChild(messageText);

        const time = document.createElement("span");

        time.className = "tf-ai-message-time";
        time.textContent = getTimestamp();

        bubble.appendChild(time);
        row.appendChild(bubble);
        messages.appendChild(row);

        scrollToLatestMessage();
    }

    /* =========================================
       TYPING INDICATOR
    ========================================= */

    function showTyping() {
        const row = document.createElement("div");

        row.className = "tf-ai-typing";
        row.id = "tfAITyping";
        row.setAttribute("role", "status");
        row.setAttribute(
            "aria-label",
            "Forge is preparing a response"
        );

        const bubble = document.createElement("div");

        bubble.className = "tf-ai-typing-bubble";

        for (let i = 0; i < 3; i++) {
            bubble.appendChild(document.createElement("span"));
        }

        row.appendChild(createAvatar());
        row.appendChild(bubble);
        messages.appendChild(row);

        scrollToLatestMessage();
    }

    function hideTyping() {
        const typing = messages.querySelector("#tfAITyping");

        if (typing) {
            typing.remove();
        }
    }

    function setIdle() {
        isTyping = false;
        responseTimer = null;

        sendButton.disabled = false;
        input.disabled = false;
    }

    /* =========================================
       SEND MESSAGE
    ========================================= */

    function sendMessage(text) {
        const trimmed = String(text || "").trim();

        if (!trimmed || isTyping || trimmed.length > 2000) {
            return;
        }

        addMessage(trimmed, "user");

        input.value = "";
        input.style.height = "auto";

        isTyping = true;
        sendButton.disabled = true;
        input.disabled = true;

        showTyping();

        // This short delay is for the interface only.
        // The answer itself comes from the local knowledge bank.
        responseTimer = window.setTimeout(function () {
            hideTyping();

            try {
                addMessage(
                    getKnowledgeReply(trimmed),
                    "assistant"
                );
            } catch (error) {
                console.error("Forge response error:", error);

                addMessage(
                    "Something went wrong while preparing that answer. " +
                    "Please try a different question.",
                    "assistant"
                );
            }

            setIdle();

            if (panel.classList.contains("tf-ai-open")) {
                input.focus({ preventScroll: true });
            }
        }, 320);
    }

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        sendMessage(input.value);
    });

    /* =========================================
       SUGGESTED QUESTIONS
    ========================================= */

    // Event delegation also handles suggestion buttons
    // after the chat is reset, without duplicate listeners.

    messages.addEventListener("click", function (event) {
        const target = event.target;

        if (!(target instanceof Element)) {
            return;
        }

        const button = target.closest("[data-tf-prompt]");

        if (!button || !messages.contains(button)) {
            return;
        }

        if (!panel.classList.contains("tf-ai-open")) {
            openChat();
        }

        sendMessage(button.dataset.tfPrompt);
    });

    /* =========================================
       RESET CHAT
    ========================================= */

    widget.querySelector(
        '[data-tf-action="clear"]'
    ).addEventListener("click", function () {
        // Cancel an unfinished response safely.
        if (responseTimer !== null) {
            window.clearTimeout(responseTimer);
        }

        responseTimer = null;
        hideTyping();

        isTyping = false;
        sendButton.disabled = false;
        input.disabled = false;
        input.value = "";
        input.style.height = "auto";

        messages.innerHTML = `
            <div
                class="tf-ai-welcome"
                id="tfAIWelcome">

                <img
                    src="${robotURL}"
                    alt="Forge robot"
                    width="82"
                    height="82">

                <h3>Hi there! I'm Forge.</h3>

                <p>
                    I can answer questions from my TECHFORGE
                    knowledge base. Ask about the website,
                    coding, technology, or project ideas.
                </p>

                <div class="tf-ai-suggestions">
                    <button
                        class="tf-ai-suggestion"
                        type="button"
                        data-tf-prompt="What is TECHFORGE?">
                        What is TECHFORGE?
                    </button>

                    <button
                        class="tf-ai-suggestion"
                        type="button"
                        data-tf-prompt="Give me a project idea">
                        Give me a project idea
                    </button>

                    <button
                        class="tf-ai-suggestion"
                        type="button"
                        data-tf-prompt="Help me with coding">
                        Help me with coding
                    </button>

                    <button
                        class="tf-ai-suggestion"
                        type="button"
                        data-tf-prompt="What can you help me with?">
                        What can you help me with?
                    </button>
                </div>
            </div>
        `;
    });

    /* =========================================
       TEXTAREA AUTO-RESIZE
    ========================================= */

    input.addEventListener("input", function () {
        input.style.height = "auto";

        input.style.height =
            Math.min(input.scrollHeight, 110) + "px";
    });

    /* =========================================
       CLEANUP
    ========================================= */

    window.addEventListener(
        "pagehide",
        function () {
            themeObserver.disconnect();

            if (responseTimer !== null) {
                window.clearTimeout(responseTimer);
            }
        },
        { once: true }
    );

    console.info(
        "Forge initialized: local knowledge mode. " +
        "No external AI service is used."
    );
})();
