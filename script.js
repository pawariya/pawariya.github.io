// Theme toggle. film = black page (default). light = white page, black type.
const THEME_KEY = "portfolio-theme";
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const bulbButtons = document.querySelectorAll(".bulb-toggle");
const themeMeta = document.querySelector('meta[name="theme-color"]');

function applyTheme(theme) {
  const next = theme === "light" ? "light" : "film";
  document.documentElement.setAttribute("data-theme", next);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch (_) {
    // Ignore storage failures in restricted contexts
  }
  const isLight = next === "light";
  bulbButtons.forEach((btn) => {
    btn.setAttribute("aria-pressed", String(isLight));
    btn.setAttribute("aria-label", isLight ? "Switch to dark mode" : "Switch to light mode");
    btn.setAttribute("title", isLight ? "Dark mode" : "Light mode");
  });
  if (themeMeta) {
    themeMeta.setAttribute("content", isLight ? "#ffffff" : "#000000");
  }
}

applyTheme(document.documentElement.getAttribute("data-theme") || "film");

bulbButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    applyTheme(current === "light" ? "film" : "light");
  });
});

// Slow cross-fade page transitions between cover and About ( me )
function revealPage() {
  document.documentElement.classList.remove("is-leaving");
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      document.documentElement.classList.remove("is-entering");
    });
  });
}

revealPage();
window.addEventListener("pageshow", revealPage);

function navigateWithFade(url) {
  if (!url) return;
  if (prefersReducedMotion) {
    window.location.href = url;
    return;
  }
  document.documentElement.classList.add("is-leaving");
  window.setTimeout(() => {
    window.location.href = url;
  }, 720);
}

document.querySelectorAll("a[data-transition]").forEach((link) => {
  link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    navigateWithFade(link.getAttribute("href"));
  });
});

// Page 1 — Cover page keyboard shortcut
if (document.body.classList.contains("page-cover")) {
  const nextLink = document.querySelector(".cover-next");

  document.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight" || event.key === "Enter") {
      if (document.activeElement?.closest(".bulb-toggle")) return;
      if (document.activeElement === nextLink) return;
      event.preventDefault();
      navigateWithFade(nextLink?.getAttribute("href") || "about.html");
    }
  });
}

// Page 2 — About ( me ) interactive portfolio
if (
  document.body.classList.contains("page-about") ||
  document.body.classList.contains("page-home")
) {
  const wordmark = document.querySelector(".cover-wordmark");
  const wordmarkText = wordmark?.querySelector(".wordmark-ink");

  function fitWordmark() {
    if (!wordmark || !wordmarkText) return;
    const box = wordmarkText.getBBox();
    if (!box.width || !box.height) return;
    const sample = document.createElement("canvas").getContext("2d");
    const font = getComputedStyle(wordmarkText);
    sample.font = `${font.fontSize} ${font.fontFamily}`;
    const metrics = sample.measureText(wordmarkText.textContent || "");
    const ascent = metrics.actualBoundingBoxAscent;
    const descent = metrics.actualBoundingBoxDescent || 0;
    if (!ascent) return;
    const baseline = Number(wordmarkText.getAttribute("y")) || 0;
    const padX = 3;
    wordmark.setAttribute(
      "viewBox",
      `${box.x - padX} ${baseline - ascent} ${box.width + padX * 2} ${ascent + descent}`
    );
    wordmark.setAttribute("preserveAspectRatio", "none");

    const stage = wordmark.parentElement;
    const bar = document.querySelector(".bar");
    const foot = document.querySelector(".cover-footer");
    if (!stage || !bar || !foot) return;
    const stageRect = stage.getBoundingClientRect();
    const top = Math.max(0, bar.getBoundingClientRect().bottom - stageRect.top);
    const bottom = Math.max(0, stageRect.bottom - foot.getBoundingClientRect().top) + 16;
    const height = stageRect.height - top - bottom;
    if (height < 120) {
      wordmark.style.top = "";
      wordmark.style.height = "";
      return;
    }
    wordmark.style.top = `${top}px`;
    wordmark.style.height = `${height}px`;
  }

  fitWordmark();
  document.fonts?.ready.then(fitWordmark);
  window.addEventListener("resize", fitWordmark);

  const flowers = document.getElementById("name-flowers");
  const FLOWER = [
    ".......#.......",
    ".......#.......",
    ".......#.......",
    "......###......",
    "......###......",
    "......###......",
    ".#############.",
    "..###########..",
    "...#########...",
    "....#######....",
    ".....#####.....",
    "....#######....",
    "....#######....",
    "....###.###....",
    "...###...###...",
    "...##.....##...",
    "...#.......#...",
  ];

  let lastPlant = null;

  function plantFlower(userX, userY) {
    const rect = wordmark.getBoundingClientRect();
    const box = wordmark.viewBox.baseVal;
    const scaleX = rect.width / (box.width || 1);
    const scaleY = rect.height / (box.height || 1);
    const cell = 3.1 / scaleX;
    const squash = scaleX / scaleY;
    const height = FLOWER.length;
    const width = FLOWER[0].length;
    const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
    group.setAttribute("class", "pixel-flower");
    group.setAttribute("transform", `translate(${userX} ${userY}) scale(1 ${squash})`);
    FLOWER.forEach((row, iy) => {
      for (let ix = 0; ix < row.length; ix += 1) {
        if (row[ix] !== "#") continue;
        const pixel = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        const size = cell;
        pixel.setAttribute("x", String((ix - (width - 1) / 2) * cell - size / 2));
        pixel.setAttribute("y", String((iy - (height - 1) / 2) * cell - size / 2));
        pixel.setAttribute("width", String(size));
        pixel.setAttribute("height", String(size));
        pixel.setAttribute("fill", "currentColor");
        group.appendChild(pixel);
      }
    });
    group.addEventListener("animationend", () => group.remove());
    flowers.appendChild(group);
  }

  function pointInWordmark(event) {
    const point = wordmark.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const matrix = wordmark.getScreenCTM();
    if (!matrix) return null;
    return point.matrixTransform(matrix.inverse());
  }

  wordmarkText?.addEventListener("pointermove", (event) => {
    const point = pointInWordmark(event);
    if (!point) return;
    if (lastPlant) {
      const dx = point.x - lastPlant.x;
      const dy = point.y - lastPlant.y;
      if (dx * dx + dy * dy < 22 * 22) return;
    }
    lastPlant = point;
    plantFlower(point.x, point.y);
  });

  wordmarkText?.addEventListener("pointerleave", () => {
    lastPlant = null;
  });

  const navToggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".nav");

  navToggle?.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });

  nav?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("is-open");
      navToggle?.setAttribute("aria-expanded", "false");
    });
  });

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (event) => {
      const id = anchor.getAttribute("href");
      if (!id || id === "#") return;
      const target = document.querySelector(id);
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  document.querySelectorAll(".work-row").forEach((row) => {
    const button = row.querySelector(".work-row-head");
    const body = row.querySelector(".work-row-body");
    if (!button || !body) return;
    const setOpen = (open) => {
      row.classList.toggle("is-open", open);
      button.setAttribute("aria-expanded", String(open));
      body.inert = !open;
    };
    setOpen(row.classList.contains("is-open"));
    button.addEventListener("click", () => setOpen(!row.classList.contains("is-open")));
  });

  const projectCards = document.querySelectorAll(".project-card");
  const projectPanels = document.querySelectorAll(".project-panel");

  function showProjectCard(name) {
    projectCards.forEach((card) => {
      const on = card.dataset.project === name;
      card.classList.toggle("active", on);
      card.setAttribute("aria-pressed", String(on));
    });
    projectPanels.forEach((panel) => {
      panel.hidden = panel.dataset.project !== name;
    });
  }

  projectCards.forEach((card) => {
    card.addEventListener("click", () => showProjectCard(card.dataset.project));
  });

  const roles = document.querySelectorAll(".role");

  function setRole(role, open) {
    role.classList.toggle("is-open", open);
    role.querySelector(".role-head")?.setAttribute("aria-expanded", String(open));
    const body = role.querySelector(".role-body");
    if (body) body.inert = !open;
  }

  roles.forEach((role) => {
    setRole(role, role.classList.contains("is-open"));
    role.querySelector(".role-head")?.addEventListener("click", () => {
      setRole(role, !role.classList.contains("is-open"));
    });
  });

  const tabs = document.querySelectorAll(".project-tab");
  const panels = document.querySelectorAll(".panel");

  function showProject(name) {
    tabs.forEach((tab) => {
      const on = tab.dataset.project === name;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", String(on));
    });
    panels.forEach((panel) => {
      const on = panel.dataset.project === name;
      panel.classList.toggle("is-active", on);
      panel.hidden = !on;
    });
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => showProject(tab.dataset.project));
  });

  document.querySelectorAll(".flip").forEach((card) => {
    const open = card.querySelector(".flip-open");
    const close = card.querySelector(".flip-close");
    const inner = card.querySelector(".flip-inner");
    const backLinks = card.querySelectorAll(".flip-back a, .flip-back button");

    function measure(face) {
      const previous = face.style.position;
      face.style.position = "relative";
      const next = face.scrollHeight;
      face.style.position = previous;
      return next;
    }

    function fit() {
      const faces = [card.querySelector(".flip-front"), card.querySelector(".flip-back")].filter(Boolean);
      if (!faces.length) return;
      inner.style.minHeight = `${Math.max(...faces.map(measure))}px`;
    }

    fit();
    window.addEventListener("resize", fit);

    function setFlip(on) {
      card.classList.toggle("is-flipped", on);
      open?.setAttribute("aria-expanded", String(on));
      if (open) open.tabIndex = on ? -1 : 0;
      backLinks.forEach((node) => {
        node.tabIndex = on ? 0 : -1;
      });
      fit();
      if (on) close?.focus();
      else open?.focus();
    }

    open?.addEventListener("click", () => setFlip(true));
    close?.addEventListener("click", () => setFlip(false));
  });

  const projectScreen = document.querySelector(".project-screen");
  const projectTitle = projectScreen?.querySelector("h2");
  const projectCopy = projectScreen?.querySelector(".project-screen-copy");
  const projectLink = projectScreen?.querySelector(".project-screen-link");
  let projectTrigger = null;

  document.querySelectorAll(".project-open").forEach((button) => {
    button.addEventListener("click", () => {
      if (!projectScreen) return;
      projectTrigger = button;
      projectTitle.textContent = button.dataset.title || "";
      projectCopy.textContent = button.dataset.copy || "";
      if (button.dataset.href) {
        projectLink.hidden = false;
        projectLink.href = button.dataset.href;
        projectLink.textContent = button.dataset.label || button.dataset.href;
      } else {
        projectLink.hidden = true;
        projectLink.removeAttribute("href");
        projectLink.textContent = "";
      }
      projectScreen.showModal();
    });
  });

  projectScreen?.querySelector(".project-screen-close")?.addEventListener("click", () => {
    projectScreen.close();
  });

  projectScreen?.addEventListener("close", () => {
    projectTrigger?.focus();
  });

  const reveals = document.querySelectorAll(".reveal");
  if (reveals.length && !prefersReducedMotion) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.1 }
    );
    reveals.forEach((node) => observer.observe(node));
  } else {
    reveals.forEach((node) => node.classList.add("is-in"));
  }

  const bar = document.querySelector(".bar");
  const sectionLinks = [...document.querySelectorAll('.nav a[href^="#"]')]
    .map((link) => ({
      link,
      node: document.querySelector(link.getAttribute("href")),
    }))
    .filter((item) => item.node);

  function onScroll() {
    const wordmark = document.querySelector(".cover-wordmark");
    const overlap = wordmark && bar
      ? wordmark.getBoundingClientRect().top < bar.getBoundingClientRect().bottom - 4
      : window.scrollY > 12;
    bar?.classList.toggle("is-stuck", overlap);
    const line = Math.max(140, window.innerHeight * 0.4);
    let active = null;
    sectionLinks.forEach((item) => {
      if (item.node.getBoundingClientRect().top <= line) active = item;
    });
    const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    if (atEnd && sectionLinks.length) active = sectionLinks[sectionLinks.length - 1];
    sectionLinks.forEach((item) => item.link.classList.toggle("is-here", item === active));
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  document.querySelectorAll("[data-deck]").forEach((deck) => {
    const total = Number(deck.dataset.total) || 1;
    const dir = deck.dataset.dir || "assets/buoy";
    const label = deck.dataset.label || "Case";
    const img = deck.querySelector("img");
    const count = deck.querySelector("[data-count]");
    let index = 0;

    function show(next) {
      index = (next + total) % total;
      const n = String(index + 1).padStart(2, "0");
      img.src = `${dir}/slide-${n}.jpg?v=${dir === "assets/buoy" ? "buoy2" : "full"}`;
      img.alt = `${label}, slide ${index + 1} of ${total}`;
      if (count) count.textContent = n;
    }

    deck.querySelector("[data-prev]")?.addEventListener("click", () => show(index - 1));
    deck.querySelector("[data-next]")?.addEventListener("click", () => show(index + 1));
    deck.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        show(index + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        show(index - 1);
      }
    });
  });

  const cases = [...document.querySelectorAll("[data-case]")];
  const caseTabs = [...document.querySelectorAll("[data-case-tab]")];
  const caseCount = document.querySelector("[data-case-count]");
  if (cases.length) {
    let caseIndex = 0;

    function syncCaseCopyHeights() {
      const leads = cases.map((node) => node.querySelector(".case-lead"));
      const points = cases.map((node) => node.querySelector(".case-points"));
      leads.forEach((node) => {
        if (node) node.style.minHeight = "";
      });
      points.forEach((node) => {
        if (node) node.style.minHeight = "";
      });
      const leadHeight = Math.max(...leads.map((node) => node?.getBoundingClientRect().height || 0));
      const pointsHeight = Math.max(...points.map((node) => node?.getBoundingClientRect().height || 0));
      leads.forEach((node) => {
        if (node) node.style.minHeight = `${leadHeight}px`;
      });
      points.forEach((node) => {
        if (node) node.style.minHeight = `${pointsHeight}px`;
      });
    }

    function showCase(next) {
      caseIndex = (next + cases.length) % cases.length;
      cases.forEach((node, i) => {
        const on = i === caseIndex;
        node.hidden = !on;
        node.inert = !on;
      });
      caseTabs.forEach((tab, i) => {
        const on = i === caseIndex;
        tab.classList.toggle("is-active", on);
        tab.setAttribute("aria-selected", String(on));
      });
      if (caseCount) caseCount.textContent = String(caseIndex + 1).padStart(2, "0");
    }

    caseTabs.forEach((tab, i) => {
      tab.addEventListener("click", () => showCase(i));
    });
    document.querySelector("[data-case-prev]")?.addEventListener("click", () => showCase(caseIndex - 1));
    document.querySelector("[data-case-next]")?.addEventListener("click", () => showCase(caseIndex + 1));
    syncCaseCopyHeights();
    window.addEventListener("resize", syncCaseCopyHeights);
    document.fonts?.ready.then(syncCaseCopyHeights);
  }
}
