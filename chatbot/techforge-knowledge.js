
"use strict";

/*
 * TECHFORGE AI — KNOWLEDGE BASE
 *
 * Option A: Free, local, knowledge-based chatbot.
 * No API key. No external AI requests.
 *
 * This file stores approved knowledge and response rules.
 * The chatbot will use this data after we connect it
 * in techforge-chatbot.js.
 */

(function initializeTechForgeKnowledge() {
    if (window.TECHFORGE_KNOWLEDGE) {
        console.warn("TECHFORGE knowledge base is already loaded.");
        return;
    }

    window.TECHFORGE_KNOWLEDGE = Object.freeze({

        brand: {
            name: "TECHFORGE",
            assistantName: "Forge",
            tagline: "Build. Learn. Create.",
            description:
                "TECHFORGE is a technology-focused website project. " +
                "Forge is its knowledge-based virtual assistant.",

            principles: [
                "Give useful and understandable answers.",
                "Be honest when information is unavailable.",
                "Never invent website details.",
                "Do not ask users to reveal passwords or secret information.",
                "Keep responses friendly, respectful, and focused."
            ]
        },

        navigation: [
            {
                keywords: [
                    "home page",
                    "homepage",
                    "home",
                    "main page",
                    "start page"
                ],

                answer:
                    "You can return to the TECHFORGE homepage using " +
                    "the Home link or the TECHFORGE logo."
            },

            {
                keywords: [
                    "about page",
                    "about techforge",
                    "about",
                    "who are you",
                    "about section"
                ],

                answer:
                    "Visit the About page on TECHFORGE to explore the " +
                    "information and details provided there. I won't " +
                    "invent personal or project details that I haven't " +
                    "been given."
            },

            {
                keywords: [
                    "games page",
                    "games",
                    "game section",
                    "game list",
                    "available games"
                ],

                answer:
                    "Visit the Games page to see the games listed on " +
                    "TECHFORGE. I don't have a verified list of every " +
                    "game title yet, so I won't make up names."
            }
        ],

        faq: [
            {
                id: "what-is-techforge",

                keywords: [
                    "what is techforge",
                    "what is tech forge",
                    "tell me about techforge",
                    "what is this website",
                    "what is this site",
                    "about this website"
                ],

                answer:
                    "TECHFORGE is a technology-focused website project. " +
                    "Its goal is to provide a place for visitors to " +
                    "explore the site's content and features. You can " +
                    "use the website's Home, About, and Games pages " +
                    "to explore more."
            },

            {
                id: "what-is-forge",

                keywords: [
                    "who are you",
                    "what are you",
                    "who is forge",
                    "what is forge",
                    "are you a robot",
                    "introduce yourself"
                ],

                answer:
                    "I'm Forge, the TECHFORGE virtual assistant! " +
                    "I use a local knowledge base to answer questions " +
                    "about TECHFORGE and provide useful guidance. " +
                    "I don't use a large language model, so I may not " +
                    "understand every question."
            },

            {
                id: "capabilities",

                keywords: [
                    "what can you do",
                    "what can you help with",
                    "how can you help",
                    "your capabilities",
                    "help me",
                    "what do you know"
                ],

                answer:
                    "I can answer questions covered by my TECHFORGE " +
                    "knowledge base, help you find website sections, " +
                    "and provide some basic technology and coding " +
                    "guidance. If I don't recognize your question, " +
                    "I'll tell you instead of pretending to know."
            },

            {
                id: "website-navigation",

                keywords: [
                    "navigate website",
                    "find a page",
                    "where can i find",
                    "how to use the website",
                    "website navigation"
                ],

                answer:
                    "Start with the Home page, visit About for the " +
                    "information published there, or open Games to " +
                    "explore its listings. You can also ask me about " +
                    "a specific section."
            },

            {
                id: "coding-basics",

                keywords: [
                    "learn coding",
                    "coding tips",
                    "programming tips",
                    "how to code",
                    "learn programming",
                    "html css javascript"
                ],

                answer:
                    "A useful way to learn coding is to start with " +
                    "HTML for page structure, CSS for appearance, " +
                    "and JavaScript for interactions. Build one small " +
                    "feature at a time and test it before moving on."
            },

            {
                id: "project-ideas",

                keywords: [
                    "project idea",
                    "project ideas",
                    "what should i build",
                    "give me an idea",
                    "coding project"
                ],

                answer:
                    "Try building a responsive personal portfolio, " +
                    "a study planner, or a simple interactive quiz. " +
                    "Start with one essential feature, make it work, " +
                    "then gradually improve its design and behavior."
            },

            {
                id: "website-not-working",

                keywords: [
                    "website not working",
                    "page not loading",
                    "broken page",
                    "something is broken",
                    "error on website",
                    "page not working"
                ],

                answer:
                    "First, save your files and refresh the page. " +
                    "Check that filenames and relative paths are " +
                    "correct, then open the browser developer console " +
                    "to inspect errors. If you share the error message " +
                    "without private information, I can help explain it."
            },

            {
                id: "robot",

                keywords: [
                    "robot logo",
                    "who is the robot",
                    "your robot",
                    "forge logo",
                    "chatbot logo"
                ],

                answer:
                    "The robot image is the visual mascot used for " +
                    "Forge, the TECHFORGE assistant. It gives the " +
                    "chat interface a recognizable identity."
            },

            {
                id: "privacy",

                keywords: [
                    "are you safe",
                    "is this private",
                    "privacy",
                    "are my messages private",
                    "do you collect data"
                ],

                answer:
                    "This knowledge-based version does not need an " +
                    "external AI service to answer its stored questions. " +
                    "That does not guarantee complete website security: " +
                    "your hosting, browser, other scripts, and website " +
                    "configuration still matter. Never share passwords, " +
                    "payment details, or other sensitive information " +
                    "in chat."
            },

            {
                id: "api-key",

                keywords: [
                    "api key",
                    "openai api",
                    "paid ai",
                    "ai subscription",
                    "api cost"
                ],

                answer:
                    "Forge's current knowledge-based design does not " +
                    "require an AI API key or paid AI API calls. It " +
                    "matches questions against information and response " +
                    "rules we provide, rather than generating answers " +
                    "with a large AI model."
            },

            {
                id: "thanks",

                keywords: [
                    "thank you",
                    "thanks",
                    "thank you forge",
                    "thanks forge"
                ],

                answer:
                    "You're welcome! I'm glad I could help. Have a " +
                    "great time exploring TECHFORGE!"
            },

            {
                id: "goodbye",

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

        fallback:
            "I'm not sure how to answer that yet. My knowledge base " +
            "may not contain the information you're looking for. " +
            "Try asking about TECHFORGE, website navigation, basic " +
            "coding, or project ideas."
    });

    console.info("TECHFORGE knowledge base loaded.");
})();
