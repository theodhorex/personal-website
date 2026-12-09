import { onFrame, reduced, scrollEngine } from "./frames.js";
import { wipe } from "./feedback.js";
import "./ui.css";

const find = (selector) => document.querySelector(selector);
const focusWithoutScroll = (node) => node?.focus({ preventScroll: true });
const projectHash = (project) => "#karya/" + project.slug;

function bindTheme() {
  const button = find("#theme");
  const preferences = matchMedia("(prefers-color-scheme: dark)");
  const modes = ["auto", "light", "dark"];
  const names = { auto: "otomatis", light: "terang", dark: "gelap" };
  let mode = "light";
  try {
    const stored = localStorage.getItem("raka-theme");
    if (modes.includes(stored)) mode = stored;
  } catch {
    /* Reading settings is optional when opened from a file. */
  }

  function apply() {
    const active =
      mode === "auto" ? (preferences.matches ? "dark" : "light") : mode;
    document.documentElement.dataset.theme = active;
    document.querySelector("meta[name=theme-color]").content =
      active === "dark" ? "#101115" : "#beddf1";
    const next = modes[(modes.indexOf(mode) + 1) % modes.length];
    button.textContent =
      "Theme[" + { auto: "A", light: "L", dark: "D" }[mode] + "]";
    button.setAttribute(
      "aria-label",
      "Tema " + names[mode] + ". Ganti ke tema " + names[next],
    );
    button.title = button.getAttribute("aria-label");
  }

  button.addEventListener("click", () => {
    mode = modes[(modes.indexOf(mode) + 1) % modes.length];
    try {
      localStorage.setItem("raka-theme", mode);
    } catch {
      /* File mode can disable storage. */
    }
    apply();
  });
  preferences.addEventListener("change", apply);
  apply();
}

function bindSound(announce) {
  const button = find("#sound");
  const Audio = window.AudioContext || window.webkitAudioContext;
  let context,
    volume,
    enabled = false;
  function paint() {
    button.setAttribute("aria-pressed", String(enabled));
    button.textContent = enabled ? "Sound[/]" : "Sound[−]";
    button.setAttribute(
      "aria-label",
      enabled ? "Matikan suara latar" : "Aktifkan suara latar",
    );
  }
  paint();
  if (!Audio) {
    button.disabled = true;
    button.title = "Audio tidak tersedia di browser ini";
    return;
  }

  function synth() {
    context = new Audio();
    volume = context.createGain();
    volume.gain.value = 0;
    volume.connect(context.destination);
    // A quiet, slowly breathing open chord, composed for the studio.
    [130.81, 196, 293.66].forEach((frequency, i) => {
      const voice = context.createOscillator();
      const gain = context.createGain();
      voice.type = "sine";
      voice.frequency.value = frequency;
      voice.detune.value = i * 2 - 2;
      gain.gain.value = 0.17;
      const modulation = context.createOscillator();
      const depth = context.createGain();
      modulation.frequency.value = 0.071 + i * 0.024;
      depth.gain.value = 0.065;
      modulation.connect(depth).connect(gain.gain);
      voice.connect(gain).connect(volume);
      voice.start();
      modulation.start();
    });
  }

  button.addEventListener("click", async () => {
    enabled = !enabled;
    paint();
    try {
      if (!context) synth();
      if (enabled) await context.resume();
      volume.gain.setTargetAtTime(
        enabled ? 0.09 : 0,
        context.currentTime,
        0.09,
      );
    } catch {
      enabled = false;
      paint();
      announce("Suara belum dapat diputar.");
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (!context || !enabled) return;
    const update = document.hidden ? context.suspend() : context.resume();
    update.catch(() => {});
  });
}

function bindMenu() {
  const header = find(".topbar");
  const toggle = find(".menu-toggle");
  const desktop = matchMedia("(min-width: 1024px)");
  const background = [
    ...document.querySelectorAll("main, .statusbar, .scroll-meter, .skip"),
  ];
  let open = false;
  let requested = false;
  let generation = 0;

  function setMenu(value, restoreFocus = false) {
    if (open === value) return;
    open = value;
    header.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");
    background.forEach((node) => {
      node.inert = open;
    });
    if (open) scrollEngine.stop();
    else if (!find("#project").open) scrollEngine.start();
    if (restoreFocus) focusWithoutScroll(toggle);
  }

  function closeNow() {
    generation++;
    requested = false;
    setMenu(false);
  }
  function animate(value, restoreFocus = false) {
    requested = value;
    const token = ++generation;
    const box = toggle.getBoundingClientRect();
    const origin = [
      (box.left + box.width / 2) / innerWidth,
      (box.top + box.height / 2) / innerHeight,
    ];
    wipe(
      () => {
        if (token === generation) setMenu(value, restoreFocus);
      },
      { origin },
    );
  }
  toggle.addEventListener("click", () => animate(!requested));
  desktop.addEventListener("change", () => {
    if (desktop.matches) closeNow();
  });
  header.addEventListener("keydown", (event) => {
    if (!open) return;
    if (event.key === "Escape") {
      event.preventDefault();
      animate(false, true);
    }
    if (event.key !== "Tab") return;
    const controls = [
      ...header.querySelectorAll("a[href], button:not([disabled])"),
    ];
    const end = event.shiftKey ? controls[0] : controls.at(-1);
    if (document.activeElement === end) {
      event.preventDefault();
      focusWithoutScroll(event.shiftKey ? controls.at(-1) : controls[0]);
    }
  });
  return closeNow;
}

function bindNavigation(projects, closeMenu) {
  const dialog = find("#project");
  const close = dialog.querySelector(".close");
  const article = dialog.querySelector(".case");
  const nextLink = dialog.querySelector(".next-project");
  const originalTitle = document.title;
  const projectMap = new Map(
    projects.map((project, index) => [projectHash(project), index]),
  );
  let opener = null;
  let baseY = null;
  let baseHash;
  let lastRoute;
  let openingOrigin;
  let closeRequested = false;
  let sectionRequested = false;

  function textNode(tag, value, className) {
    const node = document.createElement(tag);
    node.textContent = value;
    if (className) node.className = className;
    return node;
  }

  function projectImage(src, alt) {
    const image = document.createElement("img");
    image.src = src;
    image.alt = alt;
    image.decoding = "async";
    return image;
  }

  function render(index) {
    const project = projects[index];
    const heading = textNode("h2", project.name);
    heading.id = "project-title";
    heading.tabIndex = -1;
    const meta = textNode("p", project.field, "case-meta");
    const content = document.createElement("div");
    content.className = "case-content";
    const copy = document.createElement("div");
    copy.className = "case-text";
    copy.append(textNode("p", project.year, "case-year"));
    copy.append(textNode("h3", project.title));
    const paragraphs = Array.isArray(project.body)
      ? project.body
      : [project.body];
    paragraphs
      .filter(Boolean)
      .forEach((paragraph) => copy.append(textNode("p", paragraph)));
    content.append(copy, projectImage(project.cover, project.alt || project.name));
    if (project.alternate && project.alternate !== project.cover) {
      content.append(
        projectImage(project.alternate, "Variasi visual " + project.name),
      );
    }
    article.replaceChildren(heading, meta, content);
    const following = projects[(index + 1) % projects.length];
    nextLink.href = projectHash(following);
    nextLink.textContent = "Next — " + following.name + " ↗";
    nextLink.hidden = projects.length < 2;
    document.title = project.name + " — Raka Studio";
    if (!dialog.open) dialog.show();
    dialog.scrollTop = 0;
    focusWithoutScroll(heading);
  }

  function scrollSection(hash, immediate) {
    const section = document.getElementById((hash || "#awal").slice(1));
    if (!section) return;
    scrollEngine.scrollTo(section, { immediate, duration: 0.85, force: true });
  }

  function syncRoute(initial = false) {
    const hash = location.hash;
    if (lastRoute === hash) return;
    const priorHash = lastRoute;
    const priorWasProject = projectMap.has(priorHash);
    lastRoute = hash;
    closeRequested = false;
    closeMenu();
    const index = projectMap.get(hash);
    const origin = openingOrigin || [0.5, 0.5];
    openingOrigin = undefined;

    if (index !== undefined) {
      if (!priorWasProject) {
        baseHash = priorHash;
        baseY = initial ? null : scrollY;
        if (!initial) {
          opener ||= document.querySelector('.project-card[href="' + hash + '"]');
        }
      }
      scrollEngine.stop();
      const show = () => {
        if (location.hash === hash) render(index);
      };
      if (initial) show();
      else wipe(show, { origin });
      return;
    }

    const leave = () => {
      if (location.hash !== hash) return;
      if (dialog.open) dialog.close();
      document.title = originalTitle;
      scrollEngine.start();
      const returnToOpener =
        priorWasProject && hash === baseHash && baseY !== null && !sectionRequested;
      if (returnToOpener) {
        scrollEngine.scrollTo(baseY, { immediate: true, force: true });
      } else {
        scrollSection(hash, initial || reduced.matches || priorWasProject);
      }
      if (priorWasProject) {
        const destination = document.getElementById((hash || "#awal").slice(1));
        if (returnToOpener && opener) focusWithoutScroll(opener);
        else if (destination) {
          destination.tabIndex = -1;
          focusWithoutScroll(destination);
        }
      }
      opener = null;
      baseY = null;
      baseHash = undefined;
      sectionRequested = false;
    };
    if (priorWasProject) wipe(leave, { origin });
    else if (hash || !initial) leave();
  }

  function writeRoute(hash, state, replace = false) {
    try {
      history[replace ? "replaceState" : "pushState"](state, "", hash);
      syncRoute();
    } catch {
      // Some file browsers only allow native fragment navigation.
      if (replace) location.replace(hash);
      else location.hash = hash;
    }
  }

  document.addEventListener("click", (event) => {
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    )
      return;
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor) return;
    const hash = anchor.getAttribute("href");
    if (!projectMap.has(hash) && !document.getElementById(hash.slice(1)))
      return;
    event.preventDefault();
    closeMenu();
    if (anchor.classList.contains("skip")) {
      const destination = document.getElementById(hash.slice(1));
      destination.tabIndex = -1;
      focusWithoutScroll(destination);
    }
    if (hash === location.hash) {
      if (!dialog.open) scrollSection(hash, reduced.matches);
      return;
    }
    const isProject = projectMap.has(hash);
    sectionRequested = !isProject;
    if (isProject && !dialog.open) {
      opener = anchor;
      baseY = scrollY;
    }
    if (event.detail > 0)
      openingOrigin = [event.clientX / innerWidth, event.clientY / innerHeight];
    const depth = history.state?.rakaProjectDepth || 0;
    const directVisit = isProject && projectMap.has(location.hash) && !depth;
    writeRoute(
      hash,
      isProject ? { rakaProjectDepth: directVisit ? 0 : depth + 1 } : {},
      directVisit,
    );
  });

  function closeProject() {
    if (closeRequested || !projectMap.has(location.hash)) return;
    closeRequested = true;
    const depth = history.state?.rakaProjectDepth;
    if (depth) history.go(-depth);
    else {
      sectionRequested = true;
      writeRoute("#karya", {}, true);
    }
  }
  close.addEventListener("click", closeProject);
  document.addEventListener("keydown", (event) => {
    if (
      event.key !== "Escape" || event.defaultPrevented ||
      !dialog.open || find(".topbar.menu-open")
    ) return;
    event.preventDefault();
    closeProject();
  });
  window.addEventListener("popstate", () => syncRoute());
  window.addEventListener("hashchange", () => syncRoute());
  syncRoute(true);
}

function bindStatus() {
  const clock = find("#clock");
  const coordinates = find(".coordinates");
  const localTime = find(".localtime");
  const copyright = find(".copyright");
  const meter = find(".scroll-meter");
  const globe = find(".globe");
  const format = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const range = () =>
    Math.max(0, document.documentElement.scrollHeight - innerHeight);
  let previousCoords = "";
  let lastVisible = -Infinity;
  let previousPercent = -1;
  let progress = -1;
  let dragId = null;
  let previousMinute = -1;
  let dimensionsDirty = true;
  let limit = 0;
  const size = new ResizeObserver(() => {
    dimensionsDirty = true;
  });
  size.observe(document.documentElement);
  window.addEventListener("resize", () => {
    dimensionsDirty = true;
  });

  onFrame(({ now, y, changed, pointer }) => {
    if (dimensionsDirty) {
      limit = range();
      dimensionsDirty = false;
    }
    const ratio = limit ? Math.max(0, Math.min(1, y / limit)) : 0;
    if (changed || dragId !== null) lastVisible = now;
    const atFooter = limit > 0 && y >= limit - innerHeight * 0.15 && !find("#project").open;
    if (localTime.hidden !== atFooter) {
      localTime.hidden = atFooter;
      copyright.hidden = !atFooter;
    }
    const atEdge = pointer.inside && pointer.x > innerWidth - 54;
    meter.classList.toggle("visible", atEdge || now - lastVisible < 1050);
    if (ratio !== progress) {
      meter.style.setProperty("--thumb", ratio * 86 + "%");
      globe.style.setProperty("--progress", ratio * 100 + "%");
      progress = ratio;
    }
    const percent = Math.round(ratio * 100);
    if (percent !== previousPercent) {
      meter.setAttribute("aria-valuenow", String(percent));
      previousPercent = percent;
    }
    const coord =
      String(Math.round(pointer.x)).padStart(4, "0") +
      " X " +
      String(Math.round(pointer.y)).padStart(4, "0") +
      " Y";
    if (coord !== previousCoords) {
      coordinates.textContent = coord;
      previousCoords = coord;
    }
    const stamp = Date.now();
    const minute = Math.floor(stamp / 60000);
    if (minute !== previousMinute) {
      const time = format.format(stamp).replace(".", ":");
      clock.textContent = time;
      clock.dateTime = time;
      previousMinute = minute;
    }
  });

  function seek(clientY) {
    const box = meter.getBoundingClientRect();
    const ratio = Math.max(
      0,
      Math.min(1, ((clientY - box.top) / box.height - 0.07) / 0.86),
    );
    scrollEngine.scrollTo(ratio * range(), { immediate: true });
  }
  meter.setAttribute("aria-orientation", "vertical");
  meter.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || dragId !== null) return;
    dragId = event.pointerId;
    meter.setPointerCapture(dragId);
    focusWithoutScroll(meter);
    seek(event.clientY);
  });
  meter.addEventListener("pointermove", (event) => {
    if (event.pointerId === dragId) seek(event.clientY);
  });
  meter.addEventListener("lostpointercapture", () => {
    dragId = null;
  });
  meter.addEventListener("keydown", (event) => {
    const max = range();
    const destinations = {
      Home: 0,
      End: max,
      ArrowDown: scrollY + max * 0.01,
      ArrowUp: scrollY - max * 0.01,
      PageDown: scrollY + innerHeight,
      PageUp: scrollY - innerHeight,
    };
    if (!(event.key in destinations)) return;
    event.preventDefault();
    scrollEngine.scrollTo(Math.max(0, Math.min(max, destinations[event.key])), {
      immediate: true,
    });
  });
}

function bindCopy(announce) {
  const button = find(".copy");
  const email = find(".email").textContent.trim();
  let timeout;
  button.addEventListener("click", async () => {
    const original = "Salin email";
    let copied = false;
    try {
      await navigator.clipboard.writeText(email);
      copied = true;
    } catch {
      const input = document.createElement("textarea");
      input.value = email;
      input.className = "clipboard-buffer";
      document.body.append(input);
      input.select();
      try {
        copied = document.execCommand("copy");
      } catch {
        /* Host disallows copying. */
      }
      input.remove();
      focusWithoutScroll(button);
    }
    button.textContent = copied ? "Tersalin ✓" : original;
    announce(copied ? "Alamat email tersalin." : "Alamat email: " + email);
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      button.textContent = original;
    }, 2000);
  });
}

export function initUI(projects) {
  const announce = (message) => {
    find("#announce").textContent = message;
  };
  bindTheme();
  bindSound(announce);
  const closeMenu = bindMenu();
  bindStatus();
  bindCopy(announce);
  bindNavigation(projects, closeMenu);
}
