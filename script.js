/* =========================================================
   Ahnaf's Personal Profile — script.js
   1. Scroll-in animations      5. Scroll progress + navbar style
   2. Dark / light theme        6. Popups (About Me cards, institution info, About Website, Leave a Message + rating)
   3. Mobile menu               7. Cursor glow (desktop with a mouse)
   4. Navigation (smooth scroll, sliding highlight, active link)
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const root         = document.documentElement;
  const header       = document.getElementById("siteHeader");
  const navToggle    = document.getElementById("navToggle");
  const navLinks     = document.getElementById("navLinks");
  const links        = document.querySelectorAll(".nav-link");
  const sections     = document.querySelectorAll("main section[id]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- 1. Scroll-in animations ----------
     Runs first so content always appears, whatever happens below.
     .reveal       = fades/slides in by itself
     .reveal-group = its children animate one after another (see style.css) */
  const revealItems = document.querySelectorAll(".reveal, .reveal-group");
  const pendingReveals = new Set(revealItems);         // not shown yet
  let revealObserver = null;

  function showItem(el) {
    el.classList.add("is-visible");
    pendingReveals.delete(el);
    if (revealObserver) revealObserver.unobserve(el);   // animate only once
  }

  if ("IntersectionObserver" in window) {
    revealObserver = new IntersectionObserver(
      (entries) => entries.forEach((entry) => { if (entry.isIntersecting) showItem(entry.target); }),
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach(showItem);                      // very old browsers
  }

  // Safety net: anything already scrolled past (fast scroll, jump to a section) is shown right away
  function revealSkipped() {
    pendingReveals.forEach((el) => { if (el.getBoundingClientRect().bottom <= 0) showItem(el); });
  }

  /* ---------- 2. Theme (dark is the default) ---------- */
  const themeToggle = document.getElementById("themeToggle");
  const themeMeta   = document.querySelector('meta[name="theme-color"]');

  function currentTheme() {
    return root.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    themeToggle.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
    if (themeMeta) themeMeta.setAttribute("content", theme === "dark" ? "#050818" : "#f5f8ff");   // browser bar color
  }

  applyTheme(currentTheme());

  function switchTheme() {
    const next = currentTheme() === "light" ? "dark" : "light";
    const commit = () => {
      applyTheme(next);
      try { localStorage.setItem("theme", next); } catch (e) {}     // remember the choice
    };

    // Browsers with View Transitions: the new theme grows as a circle from the button
    if (!document.startViewTransition || reduceMotion.matches) { commit(); return; }

    const r = themeToggle.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    const transition = document.startViewTransition(commit);
    transition.ready.then(() => {
      root.animate(
        { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + radius + "px at " + x + "px " + y + "px)"] },
        { duration: 700, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" }
      );
    }).catch(() => {});
  }

  themeToggle.addEventListener("click", switchTheme);

  /* ---------- 3. Mobile menu ---------- */
  function setMenu(open) {
    navLinks.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }

  navToggle.addEventListener("click", () => setMenu(!navLinks.classList.contains("is-open")));

  document.addEventListener("click", (e) => {                       // tap outside = close
    if (navLinks.classList.contains("is-open") && !e.target.closest(".nav")) setMenu(false);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
  window.addEventListener("resize", () => { if (window.innerWidth > 720) setMenu(false); });

  /* ---------- 4. Navigation ---------- */
  const NAV_OFFSET = 100;     // space kept under the navbar when a section opens (change if you like)
  let scrollLockUntil = 0;    // pauses the highlight while a click-scroll is running
  let activeId = "";

  // Where to scroll so the section heading sits just under the navbar
  function sectionTop(section) {
    if (section.id === "home") return 0;
    const pad = parseFloat(getComputedStyle(section).paddingTop) || 0;
    return section.getBoundingClientRect().top + window.scrollY + pad - NAV_OFFSET;
  }

  // Sliding highlight behind the active link (desktop only; hidden on phones)
  const indicator = document.createElement("li");
  indicator.className = "nav-indicator";
  indicator.setAttribute("aria-hidden", "true");
  navLinks.prepend(indicator);
  let indicatorPlaced = false;

  function moveIndicator() {
    const active = document.querySelector(".nav-link.is-active");
    if (!active || getComputedStyle(indicator).display === "none") {
      indicator.classList.remove("is-ready");
      return;
    }
    const item = active.parentElement;
    indicator.style.setProperty("--x", item.offsetLeft + "px");
    indicator.style.setProperty("--w", item.offsetWidth + "px");
    if (!indicatorPlaced) {                       // first time: appear in place instead of sliding in
      indicator.style.transition = "none";
      void indicator.offsetWidth;
      requestAnimationFrame(() => {
        indicator.style.transition = "";
        indicator.classList.add("is-ready");
      });
      indicatorPlaced = true;
    } else {
      indicator.classList.add("is-ready");
    }
  }

  function setActive(id) {
    if (id === activeId) return;
    activeId = id;
    links.forEach((link) => {
      const on = link.getAttribute("href") === "#" + id;
      link.classList.toggle("is-active", on);
      if (on) link.setAttribute("aria-current", "true"); else link.removeAttribute("aria-current");
    });
    moveIndicator();
  }

  // Highlight the link of the section that is currently in view
  function updateActive() {
    if (performance.now() < scrollLockUntil) return;
    const probe = window.scrollY + window.innerHeight * 0.35;
    let current = sections[0];
    sections.forEach((s) => {
      if (s.getBoundingClientRect().top + window.scrollY <= probe) current = s;
    });
    setActive(current.id);
  }

  // Every in-page link (menu, logo, hero buttons)
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href").slice(1);
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      e.preventDefault();
      setMenu(false);
      setActive(id);                                           // highlight right away
      scrollLockUntil = performance.now() + 1300;
      setTimeout(() => { scrollLockUntil = 0; updateActive(); }, 1350);
      window.scrollTo({
        top: Math.max(0, sectionTop(target)),
        behavior: reduceMotion.matches ? "instant" : "smooth",
      });
      try { history.replaceState(null, "", "#" + id); } catch (err) {}
    });
  });

  // Opening the page with #education etc. in the address, or editing the hash by hand
  function scrollToHash(smooth) {
    const id = window.location.hash.slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    window.scrollTo({ top: Math.max(0, sectionTop(target)), behavior: smooth ? "smooth" : "instant" });
  }
  window.addEventListener("load", () => { scrollToHash(false); updateActive(); moveIndicator(); });
  window.addEventListener("hashchange", () => scrollToHash(true));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveIndicator);

  /* ---------- 5. Scroll progress + navbar style ---------- */
  const progress = document.getElementById("scrollProgress");
  let ticking = false;

  function onScroll() {
    ticking = false;
    const y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 20);

    const max = root.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    progress.style.transform = "scaleX(" + p.toFixed(4) + ")";
    progress.classList.toggle("is-on", y > 8);

    revealSkipped();
    updateActive();
  }

  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener("resize", () => { onScroll(); moveIndicator(); });
  onScroll();

  /* ---------- 6. Popups ---------- */
  // Reusable helper: open/close with animation, X button, click outside, Escape key.
  function createModal(modalEl, onOpen) {
    const dialog   = modalEl.querySelector(".modal-dialog");
    const closeBtn = modalEl.querySelector(".modal-close");
    let lastFocused = null;

    function open(trigger) {
      lastFocused = trigger;
      if (onOpen) onOpen(trigger);
      dialog.scrollTop = 0;
      modalEl.classList.add("is-open");
      modalEl.setAttribute("aria-hidden", "false");
      root.classList.add("modal-open");
      closeBtn.focus({ preventScroll: true });
    }

    function close() {
      if (!modalEl.classList.contains("is-open")) return;
      modalEl.classList.remove("is-open");
      modalEl.setAttribute("aria-hidden", "true");
      root.classList.remove("modal-open");
      if (lastFocused) lastFocused.focus({ preventScroll: true });
    }

    // X button or click outside the popup
    modalEl.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) close();
    });

    document.addEventListener("keydown", (e) => {
      if (!modalEl.classList.contains("is-open")) return;
      if (e.key === "Escape") close();                                // Escape closes the popup
      if (e.key === "Tab") {                                          // keep keyboard focus inside the popup
        const items = Array.from(dialog.querySelectorAll("button, input, textarea, select, a[href]"))
          .filter((el) => !el.disabled && !el.hidden);
        if (!items.length) { e.preventDefault(); return; }
        const first = items[0], last = items[items.length - 1];
        if (!dialog.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    return { open, close };
  }

  // About Me: fill the popup from the card that was clicked
  const aboutModalEl = document.getElementById("aboutModal");
  const aboutModal = createModal(aboutModalEl, (card) => {
    document.getElementById("modalIcon").innerHTML    = card.querySelector(".about-icon").innerHTML;
    document.getElementById("modalTitle").textContent = card.querySelector(".about-card-title").textContent;
    document.getElementById("modalSub").textContent   = card.querySelector(".about-card-sub").textContent;
    document.getElementById("modalText").textContent  = card.dataset.text;
    aboutModalEl.style.setProperty("--c-rgb", card.style.getPropertyValue("--c-rgb"));   // popup uses the card's color
  });
  document.querySelectorAll(".about-card").forEach((card) => {
    card.addEventListener("click", () => aboutModal.open(card));
  });

  // Education: institution info popup
  const eduModal = createModal(document.getElementById("eduModal"));
  document.getElementById("eduInfoBtn").addEventListener("click", (e) => eduModal.open(e.currentTarget));

  // About This Website popup (opened by the "About Website" button in the hero)
  const siteModal = createModal(document.getElementById("siteModal"));
  document.getElementById("aboutSiteBtn").addEventListener("click", (e) => siteModal.open(e.currentTarget));

  // Leave a Message popup (opened by the "Leave a Message" button in the hero)
  const messageModal = createModal(document.getElementById("messageModal"));
  document.getElementById("messageBtn").addEventListener("click", (e) => messageModal.open(e.currentTarget));

  // Send via WhatsApp: opens wa.me with the text filled in. The visitor must press Send in WhatsApp.
  const WHATSAPP_NUMBER = "8801955593932";          // country code + number, digits only (edit here to change)
  const messageForm = document.getElementById("messageForm");
  const msgName  = document.getElementById("msgName");
  const msgText  = document.getElementById("msgText");
  const msgError = document.getElementById("msgError");

  msgText.addEventListener("input", () => { msgError.hidden = true; msgText.removeAttribute("aria-invalid"); });

  messageForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = msgName.value.trim();
    const message = msgText.value.trim();
    if (!message) {
      msgError.textContent = "Please write a message before sending.";
      msgError.hidden = false;
      msgText.setAttribute("aria-invalid", "true");
      msgText.focus();
      return;
    }
    const text = (name ? "Hi Ahnaf, I'm " + name + "." : "Hi Ahnaf,") + "\n\n" + message;
    const url = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(text);
    // A real link click keeps the new tab allowed by pop-up blockers
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    link.remove();
  });

  // Rate My Website: 5 stars. Ratings are NOT stored anywhere (this site has no backend or database).
  const starsBox    = document.getElementById("stars");
  const starInputs  = Array.from(starsBox.querySelectorAll(".star-radio"));
  const starLabels  = Array.from(starsBox.querySelectorAll(".star-label"));
  const rateLabel   = document.getElementById("rateLabel");
  const rateResult  = document.getElementById("rateResult");
  const rateSubmit  = document.getElementById("rateSubmit");
  const RATING_WORDS = ["Poor", "Fair", "Good", "Great", "Excellent"];
  const RATE_HINT = "Pick a star from 1 to 5.";
  let rating = 0;

  function paintStars() {
    starLabels.forEach((label, i) => label.classList.toggle("is-on", i < rating));
    rateLabel.classList.remove("is-error");
    rateLabel.textContent = rating ? rating + " of 5: " + RATING_WORDS[rating - 1] : RATE_HINT;
  }

  starInputs.forEach((input, i) => {
    input.addEventListener("change", () => {
      rating = i + 1;
      rateResult.hidden = true;                        // a new choice clears the old thank-you
      paintStars();
      const label = starLabels[i];                     // click effect
      label.classList.remove("is-pop");
      void label.offsetWidth;
      label.classList.add("is-pop");
    });
  });

  // Hover preview (mouse only)
  starLabels.forEach((label, i) => {
    label.addEventListener("mouseenter", () => {
      starsBox.classList.add("is-hovering");
      starLabels.forEach((l, k) => l.classList.toggle("is-hover", k <= i));
    });
  });
  starsBox.addEventListener("mouseleave", () => {
    starsBox.classList.remove("is-hovering");
    starLabels.forEach((l) => l.classList.remove("is-hover"));
  });

  rateSubmit.addEventListener("click", () => {
    if (!rating) {
      rateLabel.textContent = "Please choose a star rating first.";
      rateLabel.classList.add("is-error");
      starInputs[0].focus();
      return;
    }
    rateResult.textContent = "Thank you! You rated this website " + rating + " out of 5. Your rating was not saved, because this site has no database.";
    rateResult.hidden = false;
    rateResult.classList.remove("is-shown");
    void rateResult.offsetWidth;
    rateResult.classList.add("is-shown");
    rateResult.scrollIntoView({ block: "nearest", behavior: reduceMotion.matches ? "auto" : "smooth" });   // keep the thank-you in view on small screens
  });

  /* ---------- 7. Cursor glow (desktop with a mouse only) ---------- */
  const fx = document.getElementById("cursorFx");
  const mouseOnly = window.matchMedia("(hover: hover) and (pointer: fine)");

  if (fx && mouseOnly.matches) {
    const glowMain = fx.querySelector(".cursor-glow-main");
    const glowCore = fx.querySelector(".cursor-glow-core");
    // Things that make the glow stronger when the mouse is over them
    const HOT = "a, button, [role='button'], .btn, .nav-link, .about-card, .edu-item, .edu-hero, .social-card, .glass";

    let tx = 0, ty = 0;   // mouse position
    let mx = 0, my = 0;   // big glow position (follows slowly = soft trail)
    let cx = 0, cy = 0;   // small bright core (follows faster)
    let rafId = 0;
    let placed = false;

    function frame() {
      const slow = reduceMotion.matches ? 1 : 0.08;     // lower number = longer trail
      const fast = reduceMotion.matches ? 1 : 0.22;
      mx += (tx - mx) * slow;  my += (ty - my) * slow;
      cx += (tx - cx) * fast;  cy += (ty - cy) * fast;
      glowMain.style.transform = "translate3d(" + mx.toFixed(1) + "px," + my.toFixed(1) + "px,0)";
      glowCore.style.transform = "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0)";

      // Stop the animation loop once the glow has caught up (saves CPU/GPU)
      const settled = Math.abs(tx - mx) < 0.2 && Math.abs(ty - my) < 0.2;
      rafId = settled ? 0 : requestAnimationFrame(frame);
    }

    document.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;            // ignore touch and pen
      tx = e.clientX;  ty = e.clientY;
      if (!placed) { mx = cx = tx; my = cy = ty; placed = true; }   // first move: appear under the cursor
      fx.classList.add("is-on");                        // fade in
      if (!rafId) rafId = requestAnimationFrame(frame);
    }, { passive: true });

    document.addEventListener("mouseover", (e) => {
      fx.classList.toggle("is-hot", !!e.target.closest(HOT));
    });

    // Mouse left the window: fade out
    document.addEventListener("mouseout", (e) => {
      if (!e.relatedTarget) fx.classList.remove("is-on", "is-hot");
    });
  }

  /* ---------- Ahnaf AI chatbot ---------- */
  const aiLauncher = document.getElementById("aiLauncher");
  const aiChat = document.getElementById("aiChat");
  const aiClose = document.getElementById("aiClose");
  const aiForm = document.getElementById("aiForm");
  const aiInput = document.getElementById("aiInput");
  const aiSend = document.getElementById("aiSend");
  const aiMessages = document.getElementById("aiMessages");
  // Paste your deployed Cloudflare Worker URL here.
  const AI_API_URL = "https://ahnaf-ai.asadahnaf123.workers.dev";
  const aiHistory = [];

  function setAiOpen(open) {
    aiChat.classList.toggle("is-open", open);
    aiChat.setAttribute("aria-hidden", String(!open));
    aiLauncher.setAttribute("aria-expanded", String(open));
    if (open) setTimeout(() => aiInput.focus(), 180);
  }
  aiLauncher.addEventListener("click", () => setAiOpen(!aiChat.classList.contains("is-open")));
  aiClose.addEventListener("click", () => { setAiOpen(false); aiLauncher.focus(); });

  function addAiMessage(text, who) {
    const node = document.createElement("div");
    node.className = "ai-message " + (who === "user" ? "ai-message-user" : "ai-message-bot");
    const p = document.createElement("p");
    p.textContent = text;
    node.appendChild(p);
    aiMessages.appendChild(node);
    aiMessages.scrollTop = aiMessages.scrollHeight;
  }
  function showAiTyping() {
    const node = document.createElement("div");
    node.className = "ai-message ai-message-bot ai-typing";
    node.setAttribute("aria-label", "Ahnaf AI is typing");
    node.innerHTML = "<span></span><span></span><span></span>";
    aiMessages.appendChild(node);
    aiMessages.scrollTop = aiMessages.scrollHeight;
    return node;
  }
  aiInput.addEventListener("input", () => {
    aiInput.style.height = "auto";
    aiInput.style.height = Math.min(aiInput.scrollHeight, 100) + "px";
  });
  aiForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = aiInput.value.trim();
    if (!message || aiSend.disabled) return;
    if (!AI_API_URL.startsWith("https://")) {
      addAiMessage("The chat design is ready, but the secure AI backend is not connected yet. Follow AHNAF_AI_SETUP.md and paste your deployed Worker URL into script.js.", "bot");
      return;
    }
    addAiMessage(message, "user");
    aiInput.value = "";
    aiInput.style.height = "auto";
    aiSend.disabled = true;
    const typing = showAiTyping();
    try {
      const response = await fetch(AI_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history: aiHistory.slice(-10) })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "The AI service could not respond. Please try again.");
      if (typeof data.reply !== "string" || !data.reply.trim()) throw new Error("The AI returned an empty response.");
      aiHistory.push({ role: "user", content: message }, { role: "assistant", content: data.reply });
      addAiMessage(data.reply, "bot");
    } catch (error) {
      addAiMessage(error.message || "Something went wrong. Please try again.", "bot");
    } finally {
      typing.remove();
      aiSend.disabled = false;
      aiInput.focus();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && aiChat.classList.contains("is-open")) setAiOpen(false);
  });

});
