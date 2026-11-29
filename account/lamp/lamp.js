"use strict";

/* ========================================================================== 
   TECHFORGE — CINEMATIC LAMP INTRO

   Performance priorities:
   - Pointer updates are coalesced into requestAnimationFrame.
   - Canvas DPR is capped to limit GPU fill cost on high-density screens.
   - The particle count scales with viewport size and is capped.
   - The VFX loop pauses when the page is hidden and stops after the reveal.
   - Reduced-motion users get a static atmosphere and a shorter transition.
   ========================================================================== */

(function initTechForgeLamp() {
    if (window.__techForgeLampRunning || document.querySelector(".tf-lamp-overlay")) return;

    const hasPortalMarkup =
        document.querySelector(".page-layout") &&
        document.querySelector(".auth-card");

    if (!hasPortalMarkup) {
        // Do not strand another page behind the account portal's startup guard.
        document.documentElement.classList.remove("tf-lamp-pending");
        window.__tfLampIntroPending = false;
        window.dispatchEvent(new Event("techforge:lamp-complete"));
        return;
    }

    const currentScript = document.currentScript;
    if (!currentScript || !currentScript.src) {
        console.error("TECHFORGE Lamp: lamp.js could not be located.");
        document.documentElement.classList.remove("tf-lamp-pending");
        window.__tfLampIntroPending = false;
        window.dispatchEvent(new Event("techforge:lamp-complete"));
        return;
    }

    window.__techForgeLampRunning = true;

    const cssURL = new URL("lamp.css", currentScript.src).href;
    const root = document.documentElement;
    const oldHtmlOverflow = root.style.overflow;
    const oldBodyOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;
    const pausedPortalMedia = [];
    let portalMediaResumeTimer = null;
    let waitingForPortalVisibility = false;
    const reduceMotionQuery = window.matchMedia
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    const isReducedMotion = Boolean(reduceMotionQuery && reduceMotionQuery.matches);

    const timing = {
        // Fast, intentional reveal: activation reads clearly without making the
        // visitor wait through a long cinematic pause before the portal appears.
        litHold: isReducedMotion ? 50 : 110,
        revealHold: isReducedMotion ? 150 : 280,
        clickSuppress: 280,
        dragThreshold: 7,
        pullThreshold: 54,
        maxPull: 116
    };

    let overlay = null;
    let chainButton = null;
    let hint = null;
    let vfxCanvas = null;
    let vfxContext = null;
    let litTimer = null;
    let revealTimer = null;
    let clickSuppressTimer = null;
    let pullFrame = 0;
    let resizeFrame = 0;
    let vfxFrame = 0;
    let particles = [];
    let canvasWidth = 0;
    let canvasHeight = 0;
    let canvasDpr = 1;
    let isDragging = false;
    let isFinished = false;
    let introRemoved = false;
    let pointerMoved = false;
    let suppressNextClick = false;
    let activePointerId = null;
    let startY = 0;
    let pullDistance = 0;
    let lastVfxTime = 0;
    let litStartedAt = 0;
    let lastSparkAt = 0;
    let revealStartedAt = 0;
    let isPageVisible = !document.hidden;
    let ambientPhase = 0;

    const PORTAL_READY_EVENT = "techforge:lamp-complete";

    function signalPortalReady() {
        root.classList.remove("tf-lamp-pending");
        window.__tfLampIntroPending = false;
        window.dispatchEvent(new Event(PORTAL_READY_EVENT));
    }

    // Conservative profile: keep the visual effect crisp while avoiding a
    // high-DPI full-screen canvas and excessive particles on weaker devices.
    const networkInfo = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const lowPowerDevice =
        (Number.isFinite(navigator.hardwareConcurrency) && navigator.hardwareConcurrency <= 4) ||
        (Number.isFinite(navigator.deviceMemory) && navigator.deviceMemory <= 4) ||
        Boolean(networkInfo && networkInfo.saveData);
    const maxCanvasDpr = lowPowerDevice ? 0.52 : 0.70;
    const maxParticleCount = lowPowerDevice ? 20 : 34;
    const targetFrameInterval = lowPowerDevice ? (1000 / 24) : (1000 / 36);

    /*
     * Keep the page beneath the intro quiet. The account preview video and
     * ambient page animations used to keep rendering while hidden behind the
     * lamp; that work competed with the full-screen VFX, especially on laptops.
     */
    function pauseUnderlyingPage() {
        document.body.classList.add("tf-lamp-intro-active");

        document.querySelectorAll("video").forEach(function pausePortalVideo(video) {
            const wasPlaying = !video.paused && !video.ended;
            if (wasPlaying) {
                pausedPortalMedia.push({ video: video, wasPlaying: true });
                video.pause();
            }
        });
    }

    function resumePortalVideosNow() {
        pausedPortalMedia.forEach(function restorePortalVideo(state) {
            if (!state.wasPlaying || !state.video.isConnected) return;
            const playRequest = state.video.play();
            if (playRequest && typeof playRequest.catch === "function") {
                playRequest.catch(function ignoreAutoplayRestriction() {
                    // The browser may require another user gesture to resume.
                });
            }
        });
        pausedPortalMedia.length = 0;
    }

    function handlePortalVisibilityResume() {
        if (document.hidden) return;
        document.removeEventListener("visibilitychange", handlePortalVisibilityResume);
        waitingForPortalVisibility = false;
        resumePortalVideosNow();
    }

    function restoreUnderlyingPage() {
        if (portalMediaResumeTimer !== null) {
            window.clearTimeout(portalMediaResumeTimer);
            portalMediaResumeTimer = null;
        }

        // Give the browser two clean paints after removing the full-screen layer.
        // Then resume page motion; video playback is delayed separately so video
        // decoding does not coincide with the first portal animation frames.
        window.requestAnimationFrame(function portalFrameOne() {
            window.requestAnimationFrame(function portalFrameTwo() {
                // The lamp itself is the page intro. Set the hidden portal's
                // one-time entrance animations to their settled state instead
                // of firing dozens of animations at once during the reveal.
                document.body.classList.add("tf-lamp-portal-ready");
                const welcomeView = document.getElementById("welcomeView");
                if (welcomeView) welcomeView.classList.add("tf-portal-initial-settled");
                document.body.classList.remove("tf-lamp-intro-active");
                signalPortalReady();

                portalMediaResumeTimer = window.setTimeout(function resumePortalVideos() {
                    portalMediaResumeTimer = null;
                    if (document.hidden) {
                        if (!waitingForPortalVisibility) {
                            waitingForPortalVisibility = true;
                            document.addEventListener("visibilitychange", handlePortalVisibilityResume);
                        }
                        return;
                    }
                    resumePortalVideosNow();
                }, isReducedMotion ? 120 : 420);
            });
        });
    }

    function ensureStylesAndStart() {
        const existingLink = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
            .find(function findLampStylesheet(link) {
                return link.href === cssURL;
            });

        if (existingLink && existingLink.sheet) {
            createLamp();
            return;
        }

        const link = existingLink || document.createElement("link");
        let settled = false;
        let fallbackTimer = null;

        function cleanup() {
            link.removeEventListener("load", onLoad);
            link.removeEventListener("error", onError);
            if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
        }

        function onLoad() {
            if (settled) return;
            settled = true;
            cleanup();
            createLamp();
        }

        function onError() {
            if (settled) return;
            settled = true;
            cleanup();
            window.__techForgeLampRunning = false;
            signalPortalReady();
            console.error("TECHFORGE Lamp: Could not load lamp.css. Check account/lamp/lamp.css.");
        }

        link.addEventListener("load", onLoad);
        link.addEventListener("error", onError);
        if (!existingLink) {
            link.rel = "stylesheet";
            link.href = cssURL;
            document.head.appendChild(link);
        }

        fallbackTimer = window.setTimeout(function stylesheetFallback() {
            if (settled) return;
            if (link.sheet) onLoad();
            else onError();
        }, 5000);
    }

    function createLamp() {
        if (overlay) return;
        if (!document.body || !document.querySelector(".auth-card")) {
            window.__techForgeLampRunning = false;
            signalPortalReady();
            return;
        }

        overlay = document.createElement("div");
        overlay.className = "tf-lamp-overlay";
        overlay.id = "tfLampIntro";
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-labelledby", "tfLampHint");
        overlay.setAttribute("aria-describedby", "tfLampHint");
        // Focus the dialog itself on launch. Focusing the full-height chain button
        // here caused the browser's focus ring to draw a large cyan rectangle.
        overlay.setAttribute("tabindex", "-1");

        overlay.innerHTML = `
            <div class="tf-lamp-scene">
                <div class="tf-lamp-energy-ring tf-lamp-energy-ring--outer" aria-hidden="true"></div>
                <div class="tf-lamp-energy-ring tf-lamp-energy-ring--inner" aria-hidden="true"></div>
                <div class="tf-lamp-energy-ring tf-lamp-energy-ring--halo" aria-hidden="true"></div>
                <canvas class="tf-lamp-vfx-canvas" id="tfLampVfx" aria-hidden="true"></canvas>
                <div class="tf-lamp-beam" aria-hidden="true"></div>

                <div class="tf-lamp-fixture">
                    <div class="tf-lamp-cord" aria-hidden="true"></div>
                    <div class="tf-lamp-mount" aria-hidden="true"></div>
                    <div class="tf-lamp-neck" aria-hidden="true">
                        <span class="tf-lamp-neck-index"></span>
                    </div>
                    <div class="tf-lamp-shade" aria-hidden="true">
                        <span class="tf-lamp-shade-detail tf-lamp-shade-detail--left"></span>
                        <span class="tf-lamp-shade-detail tf-lamp-shade-detail--right"></span>
                        <span class="tf-lamp-shade-engraving"></span>
                        <span class="tf-lamp-shade-fastener tf-lamp-shade-fastener--left"></span>
                        <span class="tf-lamp-shade-fastener tf-lamp-shade-fastener--right"></span>
                    </div>
                    <div class="tf-lamp-shade-rim" aria-hidden="true">
                        <span class="tf-lamp-rim-index tf-lamp-rim-index--left"></span>
                        <span class="tf-lamp-rim-index tf-lamp-rim-index--right"></span>
                    </div>
                    <div class="tf-lamp-underside" aria-hidden="true">
                        <span class="tf-lamp-optic-core"></span>
                        <span class="tf-lamp-optic-line"></span>
                    </div>
                    <button
                        class="tf-lamp-chain-area"
                        id="tfLampChain"
                        type="button"
                        aria-label="Pull down the lamp chain to reveal the account portal"
                        title="Pull the chain down">
                        <span class="tf-lamp-chain" aria-hidden="true"></span>
                        <span class="tf-lamp-handle" aria-hidden="true"></span>
                    </button>
                </div>

                <p class="tf-lamp-hint" id="tfLampHint" aria-live="polite">PULL THE CHAIN TO BEGIN</p>
            </div>
        `;

        document.body.appendChild(overlay);
        pauseUnderlyingPage();

        chainButton = overlay.querySelector("#tfLampChain");
        hint = overlay.querySelector("#tfLampHint");
        vfxCanvas = overlay.querySelector("#tfLampVfx");

        // Belt-and-suspenders protection against global button focus styles from
        // the account page. The chain hit-area is intentionally invisible; only
        // the small metal handle may show a keyboard focus cue.
        if (chainButton) {
            chainButton.style.setProperty("-webkit-appearance", "none", "important");
            chainButton.style.setProperty("appearance", "none", "important");
            chainButton.style.setProperty("outline", "none", "important");
            chainButton.style.setProperty("border", "0", "important");
            chainButton.style.setProperty("box-shadow", "none", "important");
            chainButton.style.setProperty("background", "transparent", "important");
            chainButton.style.setProperty("border-radius", "0", "important");
        }
        vfxContext = vfxCanvas ? vfxCanvas.getContext("2d", { alpha: true, desynchronized: true }) : null;

        root.style.overflow = "hidden";
        document.body.style.overflow = "hidden";

        setupCanvas();
        bindPullInteraction();
        bindScrollProtection();
        document.addEventListener("visibilitychange", handleVisibilityChange);
        window.addEventListener("resize", handleResize, { passive: true });
        window.addEventListener("blur", handleWindowBlur);
        // Deliberately no auto-activation timer: the visitor must pull the chain
        // (or use click / keyboard activation) before the portal is revealed.

        // Keep keyboard focus inside the modal without focusing the invisible,
        // full-height drag hit-area (which looked like a blue outlined holder).
        try { overlay.focus({ preventScroll: true }); }
        catch (error) { overlay.focus(); }

        if (!isReducedMotion && isPageVisible) startVfxLoop();
        else drawStaticVfx();
    }

    /* ----------------------------------------------------------------------
       Lightweight particle field. No blur filters, shadows, or DOM nodes per
       particle: just a single canvas, a capped number of dots, and thin streaks.
       ---------------------------------------------------------------------- */

    function setupCanvas() {
        if (!vfxCanvas || !vfxContext) return;
        const rect = overlay.getBoundingClientRect();
        canvasWidth = Math.max(1, rect.width);
        canvasHeight = Math.max(1, rect.height);
        // Also cap the longest internal canvas dimension. This prevents a 4K
        // display from forcing the browser to redraw millions of needless pixels.
        const largestViewportDimension = Math.max(canvasWidth, canvasHeight);
        const dimensionCap = 1100 / Math.max(1, largestViewportDimension);
        canvasDpr = Math.min(window.devicePixelRatio || 1, maxCanvasDpr, dimensionCap);
        vfxCanvas.width = Math.round(canvasWidth * canvasDpr);
        vfxCanvas.height = Math.round(canvasHeight * canvasDpr);
        vfxContext.setTransform(canvasDpr, 0, 0, canvasDpr, 0, 0);
        vfxContext.clearRect(0, 0, canvasWidth, canvasHeight);
        createParticles();
        drawStaticVfx();
    }

    function createParticles() {
        const area = canvasWidth * canvasHeight;
        const total = Math.max(lowPowerDevice ? 22 : 30, Math.min(maxParticleCount, Math.round(area / (lowPowerDevice ? 29000 : 22500))));
        particles = [];

        for (let i = 0; i < total; i += 1) {
            const isBeamParticle = i >= Math.round(total * 0.57);
            const y = isBeamParticle
                ? canvasHeight * (0.29 + Math.random() * 0.54)
                : Math.random() * canvasHeight;
            const beamProgress = Math.max(0, Math.min(1, (y - canvasHeight * 0.28) / (canvasHeight * 0.58)));
            const beamHalfWidth = canvasWidth * (0.025 + beamProgress * 0.36);
            const x = isBeamParticle
                ? canvasWidth / 2 + (Math.random() * 2 - 1) * beamHalfWidth
                : Math.random() * canvasWidth;

            particles.push({
                x: x,
                y: y,
                baseX: x,
                vx: (Math.random() - 0.5) * (isBeamParticle ? 5 : 2.5),
                vy: -(isBeamParticle ? 5 + Math.random() * 12 : 1.2 + Math.random() * 4.5),
                radius: isBeamParticle ? 0.55 + Math.random() * 1.35 : 0.45 + Math.random() * 1.05,
                alpha: isBeamParticle ? 0.12 + Math.random() * 0.22 : 0.13 + Math.random() * 0.28,
                phase: Math.random() * Math.PI * 2,
                twinkle: 0.8 + Math.random() * 2.3,
                beam: isBeamParticle,
                streak: isBeamParticle && Math.random() > 0.73
            });
        }
    }

    function drawStaticVfx() {
        if (!vfxContext || !canvasWidth || !canvasHeight) return;
        vfxContext.clearRect(0, 0, canvasWidth, canvasHeight);
        vfxContext.fillStyle = "#5acDff";
        for (let i = 0; i < particles.length; i += 1) {
            const particle = particles[i];
            const alpha = particle.alpha * (particle.beam ? 0.42 : 0.72);
            vfxContext.globalAlpha = alpha;
            vfxContext.beginPath();
            vfxContext.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
            vfxContext.fill();
        }
        vfxContext.globalAlpha = 1;
    }

    function drawVfxFrame(now) {
        vfxFrame = 0;
        if (!overlay || !overlay.isConnected || introRemoved || !isPageVisible || !vfxContext) return;

        // requestAnimationFrame remains paint-synchronized. Keep canvas redraws
        // modest (36 fps / 24 fps low-power) and cap its internal resolution so
        // integrated graphics do not waste time filling a full-resolution screen.
        if (lastVfxTime && now - lastVfxTime < targetFrameInterval) {
            vfxFrame = window.requestAnimationFrame(drawVfxFrame);
            return;
        }

        const elapsed = lastVfxTime ? Math.min((now - lastVfxTime) / 1000, 0.05) : 0.016;
        lastVfxTime = now;
        ambientPhase += elapsed;

        const isLit = overlay.classList.contains("tf-lamp-lit");
        const litElapsed = isLit ? Math.max(0, now - litStartedAt) : 0;
        const litAmount = isLit ? Math.min(1, litElapsed / 520) : 0;
        const revealAmount = overlay.classList.contains("tf-lamp-reveal")
            ? Math.max(0, 1 - (now - revealStartedAt) / timing.revealHold)
            : 1;

        vfxContext.clearRect(0, 0, canvasWidth, canvasHeight);

        // The first few frames after pulling carry a subtle expanding energy ring.
        if (isLit && litElapsed < 1050) {
            const progress = litElapsed / 1050;
            const centerX = canvasWidth * 0.5;
            const centerY = canvasHeight * 0.305;
            const maxRadius = Math.min(canvasWidth * 0.32, 260);

            for (let i = 0; i < 3; i += 1) {
                const phase = (progress + i / 3) % 1;
                const radius = 15 + phase * maxRadius;
                vfxContext.beginPath();
                vfxContext.ellipse(centerX, centerY, radius, Math.max(3, radius * 0.17), 0, 0, Math.PI * 2);
                vfxContext.strokeStyle = "rgba(0, 214, 255, " + ((1 - phase) * 0.28 * revealAmount).toFixed(3) + ")";
                vfxContext.lineWidth = 1;
                vfxContext.stroke();
            }
        }

        for (let i = 0; i < particles.length; i += 1) {
            const p = particles[i];
            const twinkle = 0.68 + (Math.sin(ambientPhase * p.twinkle + p.phase) + 1) * 0.16;
            const beamBoost = p.beam ? (0.30 + 0.70 * litAmount) : 1;
            const alpha = Math.max(0, p.alpha * twinkle * beamBoost * revealAmount);

            p.x += p.vx * elapsed;
            p.y += (p.vy * (p.beam ? 1 + litAmount * 0.45 : 1)) * elapsed;

            if (p.y < -8) {
                p.y = canvasHeight + Math.random() * 26;
                if (p.beam) {
                    const progress = 0.85;
                    const half = canvasWidth * (0.025 + progress * 0.36);
                    p.x = canvasWidth / 2 + (Math.random() * 2 - 1) * half;
                } else {
                    p.x = Math.random() * canvasWidth;
                }
            }
            if (p.x < -8) p.x = canvasWidth + 5;
            if (p.x > canvasWidth + 8) p.x = -5;

            if (p.streak && isLit && alpha > 0.12) {
                vfxContext.beginPath();
                vfxContext.moveTo(p.x, p.y);
                vfxContext.lineTo(p.x - p.vx * 0.28, p.y + 4 + litAmount * 5);
                vfxContext.strokeStyle = "rgba(97, 220, 255, 0.16)";
                vfxContext.lineWidth = 0.8;
                vfxContext.stroke();
            }

            vfxContext.globalAlpha = alpha;
            vfxContext.fillStyle = "#77deff";
            vfxContext.beginPath();
            vfxContext.arc(p.x, p.y, p.radius * (1 + litAmount * 0.12), 0, Math.PI * 2);
            vfxContext.fill();
            vfxContext.globalAlpha = 1;
        }

        // Occasional pin-spark around the beam's center; avoid blur/shadow filters.
        if (isLit && now - lastSparkAt > 180) {
            lastSparkAt = now;
            const sparkX = canvasWidth * (0.5 + (Math.random() - 0.5) * 0.24);
            const sparkY = canvasHeight * (0.34 + Math.random() * 0.35);
            vfxContext.beginPath();
            vfxContext.moveTo(sparkX - 3, sparkY);
            vfxContext.lineTo(sparkX + 3, sparkY);
            vfxContext.moveTo(sparkX, sparkY - 4);
            vfxContext.lineTo(sparkX, sparkY + 4);
            vfxContext.strokeStyle = "rgba(111, 231, 255, 0.45)";
            vfxContext.lineWidth = 0.7;
            vfxContext.stroke();
        }

        vfxFrame = window.requestAnimationFrame(drawVfxFrame);
    }

    function startVfxLoop() {
        if (isReducedMotion || !isPageVisible || vfxFrame || !overlay || introRemoved) return;
        lastVfxTime = 0;
        vfxFrame = window.requestAnimationFrame(drawVfxFrame);
    }

    function stopVfxLoop() {
        if (vfxFrame) window.cancelAnimationFrame(vfxFrame);
        vfxFrame = 0;
        lastVfxTime = 0;
    }

    function handleResize() {
        if (!overlay || !overlay.isConnected || resizeFrame) return;
        resizeFrame = window.requestAnimationFrame(function resizeCanvasOnce() {
            resizeFrame = 0;
            if (!overlay || !overlay.isConnected) return;
            setupCanvas();
        });
    }

    function handleVisibilityChange() {
        isPageVisible = !document.hidden;
        if (!isPageVisible) {
            stopVfxLoop();
        } else if (!isReducedMotion && !introRemoved && !isFinished) {
            startVfxLoop();
        } else if (!isFinished) {
            drawStaticVfx();
        }
    }

    /* ----------------------------------------------------------------------
       Chain pull interaction. Writes are batched to the next paint frame.
       ---------------------------------------------------------------------- */

    function schedulePullRender() {
        if (pullFrame) return;
        pullFrame = window.requestAnimationFrame(function renderPullPosition() {
            pullFrame = 0;
            if (!overlay || !overlay.isConnected || isFinished) return;
            overlay.style.setProperty("--lamp-pull", pullDistance.toFixed(1) + "px");
            overlay.style.setProperty("--lamp-pull-progress", String(Math.min(1, pullDistance / timing.pullThreshold)));
        });
    }

    function cancelPendingPullRender() {
        if (pullFrame) window.cancelAnimationFrame(pullFrame);
        pullFrame = 0;
    }

    function cancelPendingResize() {
        if (resizeFrame) window.cancelAnimationFrame(resizeFrame);
        resizeFrame = 0;
    }

    function bindPullInteraction() {
        chainButton.addEventListener("pointerdown", function handlePointerDown(event) {
            if (isFinished || !chainButton || chainButton.disabled) return;
            if (event.pointerType === "mouse" && event.button !== 0) return;
            if (!event.isPrimary) return;
            if (event.cancelable) event.preventDefault();

            window.clearTimeout(clickSuppressTimer);
            suppressNextClick = false;
            activePointerId = event.pointerId;
            isDragging = true;
            pointerMoved = false;
            startY = event.clientY;
            pullDistance = 0;
            overlay.classList.add("tf-lamp-dragging");
            overlay.classList.remove("tf-lamp-pulling");

            try { chainButton.setPointerCapture(event.pointerId); }
            catch (error) { /* Window-level pointer listeners are the fallback. */ }
        });

        chainButton.addEventListener("pointermove", function handlePointerMove(event) {
            if (!isDragging || isFinished || event.pointerId !== activePointerId) return;

            const rawDistance = event.clientY - startY;
            if (Math.abs(rawDistance) >= timing.dragThreshold) pointerMoved = true;
            pullDistance = Math.max(0, Math.min(rawDistance, timing.maxPull));

            if (pullDistance > 2) overlay.classList.add("tf-lamp-pulling");
            else overlay.classList.remove("tf-lamp-pulling");

            schedulePullRender();

            if (pullDistance >= timing.pullThreshold) {
                cancelPendingPullRender();
                overlay.style.setProperty("--lamp-pull", pullDistance.toFixed(1) + "px");
                overlay.style.setProperty("--lamp-pull-progress", "1");
                finishIntro();
            }
        });

        function releaseChain(event) {
            if (!isDragging) return;
            if (event && activePointerId !== null && event.pointerId !== activePointerId) return;

            isDragging = false;
            activePointerId = null;
            overlay.classList.remove("tf-lamp-dragging", "tf-lamp-pulling");

            if (pointerMoved && pullDistance < timing.pullThreshold) {
                suppressNextClick = true;
                window.clearTimeout(clickSuppressTimer);
                clickSuppressTimer = window.setTimeout(function clearClickSuppression() {
                    suppressNextClick = false;
                    clickSuppressTimer = null;
                }, timing.clickSuppress);
            }

            pullDistance = 0;
            cancelPendingPullRender();
            overlay.style.setProperty("--lamp-pull", "0px");
            overlay.style.setProperty("--lamp-pull-progress", "0");
        }

        chainButton.addEventListener("pointerup", releaseChain);
        chainButton.addEventListener("pointercancel", releaseChain);
        chainButton.addEventListener("lostpointercapture", releaseChain);
        window.addEventListener("pointerup", handleReleaseReference, { passive: true });
        window.addEventListener("pointercancel", handleReleaseReference, { passive: true });

        chainButton.addEventListener("click", function handleClick(event) {
            if (suppressNextClick) {
                suppressNextClick = false;
                window.clearTimeout(clickSuppressTimer);
                clickSuppressTimer = null;
                event.preventDefault();
                event.stopPropagation();
                return;
            }
            finishIntro();
        });

        overlay.addEventListener("keydown", function trapDialogFocus(event) {
            if (event.key === "Escape") {
                event.preventDefault();
                return;
            }

            // Enter/Space activates the focused dialog as a convenient fallback.
            if ((event.key === "Enter" || event.key === " ") && event.target === overlay) {
                event.preventDefault();
                finishIntro();
                return;
            }

            if (event.key === "Tab") {
                overlay.classList.add("tf-lamp-keyboard-navigation");
                event.preventDefault();
                chainButton.focus();
            }
        });

        overlay.addEventListener("pointerdown", function markPointerUse() {
            // The large chain hit area must not look like a blue outlined box.
            // Keyboard users still receive a compact focus cue on the handle.
            overlay.classList.remove("tf-lamp-keyboard-navigation");
        }, { passive: true });
    }

    function handleWindowBlur() {
        if (!isDragging || isFinished || !overlay) return;
        isDragging = false;
        activePointerId = null;
        pullDistance = 0;
        cancelPendingPullRender();
        overlay.classList.remove("tf-lamp-dragging", "tf-lamp-pulling");
        overlay.style.setProperty("--lamp-pull", "0px");
        overlay.style.setProperty("--lamp-pull-progress", "0");
    }

    function bindScrollProtection() {
        function blockScroll(event) {
            if (!isFinished && event.cancelable) event.preventDefault();
        }
        overlay.addEventListener("wheel", blockScroll, { passive: false });
        overlay.addEventListener("touchmove", blockScroll, { passive: false });
    }

    /* ----------------------------------------------------------------------
       Activation and reveal timeline.
       ---------------------------------------------------------------------- */

    function clearTimers() {
        if (litTimer !== null) window.clearTimeout(litTimer);
        if (revealTimer !== null) window.clearTimeout(revealTimer);
        if (clickSuppressTimer !== null) window.clearTimeout(clickSuppressTimer);
        litTimer = null;
        revealTimer = null;
        clickSuppressTimer = null;
    }

    function finishIntro() {
        if (isFinished || !overlay || !overlay.isConnected) return;

        isFinished = true;
        isDragging = false;
        activePointerId = null;
        cancelPendingPullRender();
        clearTimers();
        stopVfxLoop();

        const finalPull = Math.max(pullDistance, 56);
        overlay.style.setProperty("--lamp-pull", finalPull.toFixed(1) + "px");
        overlay.style.setProperty("--lamp-pull-progress", "1");
        overlay.classList.remove("tf-lamp-dragging", "tf-lamp-pulling");
        overlay.classList.add("tf-lamp-lit");
        litStartedAt = performance.now();

        if (chainButton) {
            chainButton.disabled = true;
            chainButton.setAttribute("aria-label", "Lamp activated");
            chainButton.setAttribute("title", "Lamp activated");
            chainButton.setAttribute("aria-hidden", "true");
            chainButton.tabIndex = -1;
        }
        if (hint) hint.textContent = "WELCOME TO TECHFORGE";

        // Freeze the particle field at activation. Do not restart the full-screen
        // canvas during the handoff; the portal should be revealed by opacity only.
        drawStaticVfx();

        litTimer = window.setTimeout(function beginPortalReveal() {
            if (!overlay || !overlay.isConnected) return;
            overlay.classList.add("tf-lamp-reveal");
            revealStartedAt = performance.now();
            revealTimer = window.setTimeout(removeIntro, timing.revealHold);
        }, timing.litHold);
    }

    function removeIntro() {
        clearTimers();
        cancelPendingPullRender();
        cancelPendingResize();
        stopVfxLoop();
        if (portalMediaResumeTimer !== null) {
            window.clearTimeout(portalMediaResumeTimer);
            portalMediaResumeTimer = null;
        }

        introRemoved = true;
        if (overlay && overlay.isConnected) overlay.remove();
        root.style.overflow = oldHtmlOverflow;
        document.body.style.overflow = oldBodyOverflow;
        restoreUnderlyingPage();
        window.removeEventListener("blur", handleWindowBlur);
        document.removeEventListener("visibilitychange", handleVisibilityChange);
        window.removeEventListener("resize", handleResize);

        window.removeEventListener("pointerup", handleReleaseReference);
        window.removeEventListener("pointercancel", handleReleaseReference);
        window.__techForgeLampRunning = false;

        if (previousFocus && previousFocus.isConnected && typeof previousFocus.focus === "function" &&
            previousFocus !== document.body && previousFocus !== document.documentElement) {
            try { previousFocus.focus({ preventScroll: true }); }
            catch (error) { previousFocus.focus(); }
        }
    }

    // Keep a stable function reference for event listener cleanup.
    function handleReleaseReference(event) {
        if (!isDragging) return;
        isDragging = false;
        activePointerId = null;
        pullDistance = 0;
        overlay.classList.remove("tf-lamp-dragging", "tf-lamp-pulling");
        overlay.style.setProperty("--lamp-pull", "0px");
        overlay.style.setProperty("--lamp-pull-progress", "0");
    }

    ensureStylesAndStart();
})();
