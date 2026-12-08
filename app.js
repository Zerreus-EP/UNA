(() => {
  "use strict";

  const STORAGE_KEY = "una_kit_carrera_codigo";

  let appData = null;
  let driveLinks = {};
  let pendingCareerCode = "";
  let currentCareer = null;
  let allExpanded = false;

  const els = {
    viewSelect: document.getElementById("view-select"),
    viewConfirm: document.getElementById("view-confirm"),
    viewApp: document.getElementById("view-app"),
    viewError: document.getElementById("view-error"),
    errorDetail: document.getElementById("error-detail"),

    careerSelect: document.getElementById("career-select"),
    btnAccept: document.getElementById("btn-accept"),

    confirmCareerName: document.getElementById("confirm-career-name"),
    btnBack: document.getElementById("btn-back"),
    btnNext: document.getElementById("btn-next"),

    careerCodeBadge: document.getElementById("career-code-badge"),
    careerTitle: document.getElementById("career-title"),
    careerStats: document.getElementById("career-stats"),
    careerQuickActions: document.getElementById("career-quick-actions"),
    searchInput: document.getElementById("search-input"),
    btnToggleAll: document.getElementById("btn-toggle-all"),
    semestersContainer: document.getElementById("semesters-container"),
    supportLinks: document.getElementById("support-links"),

    btnResetStep1: document.getElementById("btn-reset-step1"),
    resetConfirmBox: document.getElementById("reset-confirm-box"),
    btnResetCancel: document.getElementById("btn-reset-cancel"),
    btnResetStep2: document.getElementById("btn-reset-step2"),
  };

  function encodePath(relPath) {
    return relPath
      .split("/")
      .map((seg) => encodeURIComponent(seg))
      .join("/");
  }

  function showView(viewEl) {
    [els.viewSelect, els.viewConfirm, els.viewApp, els.viewError].forEach((v) =>
      v.classList.add("hidden")
    );
    viewEl.classList.remove("hidden");
    window.scrollTo(0, 0);
  }

  function findCareer(code) {
    return appData.carreras.find((c) => c.codigo === code) || null;
  }

  function populateSelect() {
    els.careerSelect.innerHTML = '<option value="">— Toca aquí para elegir tu carrera —</option>';
    appData.carreras.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c.codigo;
      opt.textContent = `${c.codigo} — ${c.nombre}`;
      els.careerSelect.appendChild(opt);
    });
    els.btnAccept.disabled = true;
  }

  function getCareerDriveUrl(career) {
    const custom = (driveLinks[career.codigo] || "").trim();
    return custom || appData.enlacesOficiales.materialInstruccional;
  }

  function hasCustomDrive(career) {
    return Boolean((driveLinks[career.codigo] || "").trim());
  }

  function renderQuickActions(career) {
    const wrap = els.careerQuickActions;
    wrap.innerHTML = "";
    const links = [];

    if (career.recursos.guiaRapida) {
      links.push({
        label: "1. Guía Rápida",
        href: encodePath(career.recursos.guiaRapida),
        primary: true,
        download: false,
      });
    }
    if (career.recursos.pensumOficial) {
      links.push({
        label: "2. Pensum Oficial",
        href: encodePath(career.recursos.pensumOficial),
        primary: false,
        download: false,
      });
    }
    if (career.recursos.plantillaApa) {
      links.push({
        label: "3. Plantilla APA (Word)",
        href: encodePath(career.recursos.plantillaApa),
        primary: false,
        download: true,
      });
    }
    links.push({
      label: hasCustomDrive(career) ? "4. Libros en tu Drive ↗" : "4. Libros en Drive UNA ↗",
      href: getCareerDriveUrl(career),
      primary: false,
      download: false,
    });

    links.forEach((item) => {
      const a = document.createElement("a");
      a.className = item.primary ? "quick-chip primary" : "quick-chip";
      a.href = item.href;
      a.textContent = item.label;
      if (item.download) {
        a.setAttribute("download", "");
      } else {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
      wrap.appendChild(a);
    });
  }

  function renderSupportLinks() {
    const e = appData.enlacesOficiales;
    const items = [
      { title: "Trabajos Prácticos (TP) ↗", sub: "Por código de materia", href: e.trabajosPracticos },
      { title: "Trabajos Sustitutivos (TSP) ↗", sub: "Desde la 5ta semana", href: e.tsp },
      { title: "Claves y Modelos ↗", sub: "Revisa tus pruebas", href: e.clavesModelos },
      { title: "Cronogramas y Lineamientos ↗", sub: "Evaluación académica", href: e.evaluacion },
      { title: "Material Instruccional ↗", sub: "Libros oficiales UNA", href: e.materialInstruccional },
      { title: "Blog Centro Local Zulia ↗", sub: "Avisos, asesores y correos", href: e.blogZulia },
    ];

    els.supportLinks.innerHTML = "";
    items.forEach((it) => {
      const a = document.createElement("a");
      a.className = "support-card";
      a.href = it.href;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = it.title;
      const sub = document.createElement("span");
      sub.textContent = it.sub;
      a.appendChild(sub);
      els.supportLinks.appendChild(a);
    });
  }

  function createActionLink(label, href, extraClass = "") {
    const a = document.createElement("a");
    a.className = `action-link ${extraClass}`.trim();
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = label;
    return a;
  }

  function renderSemesters(career, query = "") {
    const q = query.trim().toLowerCase();
    els.semestersContainer.innerHTML = "";
    let visibleCount = 0;

    career.secciones.forEach((sec, idx) => {
      const filtered = q
        ? sec.materias.filter(
            (m) =>
              m.codigo.toLowerCase().includes(q) ||
              m.nombre.toLowerCase().includes(q)
          )
        : sec.materias;

      if (filtered.length === 0) return;
      visibleCount += filtered.length;

      const details = document.createElement("details");
      details.className = "semester-block";
      if (q || allExpanded || idx === 0) {
        details.open = true;
      }

      const summary = document.createElement("summary");
      const titleSpan = document.createElement("span");
      titleSpan.textContent = sec.titulo;
      const metaSpan = document.createElement("span");
      metaSpan.className = "sem-meta";
      metaSpan.textContent = `${filtered.length} materia${filtered.length !== 1 ? "s" : ""}`;
      summary.append(titleSpan, metaSpan);
      details.appendChild(summary);

      const wrap = document.createElement("div");
      wrap.className = "subjects-wrap";

      filtered.forEach((m) => {
        const row = document.createElement("div");
        row.className = "subject-row";

        const main = document.createElement("div");
        main.className = "subject-main";

        const titleDiv = document.createElement("div");
        titleDiv.className = "subject-title";
        const codeSpan = document.createElement("span");
        codeSpan.className = "subj-code";
        codeSpan.textContent = m.codigo;
        const nameSpan = document.createElement("span");
        nameSpan.className = "subj-name";
        nameSpan.textContent = m.nombre;
        titleDiv.append(codeSpan, nameSpan);

        const actions = document.createElement("div");
        actions.className = "subject-actions";

        if (m.planCurso) {
          const label = m.codigo === "011" ? "Guía Oficial" : "Plan Oficial";
          actions.appendChild(createActionLink(label, encodePath(m.planCurso)));
        }
        if (m.guiaEstudio) {
          actions.appendChild(createActionLink("Guía Resumida", encodePath(m.guiaEstudio)));
        }
        if (m.chuleta) {
          actions.appendChild(createActionLink("Chuleta (Fórmulas)", encodePath(m.chuleta), "chuleta"));
        }

        let booksDrawer = null;
        if (m.libros.length > 0) {
          const btnBooks = document.createElement("button");
          btnBooks.type = "button";
          btnBooks.className = "action-link";
          btnBooks.textContent = `Libros (${m.libros.length}) ▾`;

          booksDrawer = document.createElement("div");
          booksDrawer.className = "books-drawer hidden";

          const driveHref = getCareerDriveUrl(career);
          const driveBtn = document.createElement("a");
          driveBtn.className = "drive-open-btn";
          driveBtn.href = driveHref;
          driveBtn.target = "_blank";
          driveBtn.rel = "noopener noreferrer";
          driveBtn.textContent = hasCustomDrive(career)
            ? `Abrir carpeta ${sec.titulo} / ${m.codigo} en Google Drive ↗`
            : "Abrir carpeta de libros en Google Drive ↗";
          booksDrawer.appendChild(driveBtn);

          m.libros.forEach((b) => {
            const item = document.createElement("span");
            item.className = "book-item-name";
            item.textContent = `• ${b.nombre}`;
            booksDrawer.appendChild(item);
          });

          btnBooks.addEventListener("click", () => {
            const isHidden = booksDrawer.classList.toggle("hidden");
            btnBooks.textContent = `Libros (${m.libros.length}) ${isHidden ? "▾" : "▴"}`;
          });
          actions.appendChild(btnBooks);
        } else if (m.codigo !== "011") {
          actions.appendChild(
            createActionLink(
              "Buscar libro ↗",
              appData.enlacesOficiales.materialInstruccional,
              "muted-link"
            )
          );
        }

        main.append(titleDiv, actions);
        row.appendChild(main);
        if (booksDrawer) row.appendChild(booksDrawer);
        wrap.appendChild(row);
      });

      details.appendChild(wrap);
      els.semestersContainer.appendChild(details);
    });

    if (visibleCount === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = `No se encontraron materias para «${query}».`;
      els.semestersContainer.appendChild(empty);
    }
  }

  function openCareer(code) {
    const career = findCareer(code);
    if (!career) {
      localStorage.removeItem(STORAGE_KEY);
      showView(els.viewSelect);
      return;
    }
    currentCareer = career;
    allExpanded = false;
    els.btnToggleAll.textContent = "Abrir todos los semestres";
    els.searchInput.value = "";
    document.title = `${career.codigo} ${career.nombre} · Kit UNA (Beta)`;

    els.careerCodeBadge.textContent = career.codigo;
    els.careerTitle.textContent = career.nombre;
    els.careerStats.textContent = `${career.totalMaterias} materias · ${career.totalLibros} libros en carpeta · ${career.totalChuletas} chuletas`;

    renderQuickActions(career);
    renderSemesters(career);
    renderSupportLinks();
    hideResetConfirm();
    showView(els.viewApp);
  }

  function hideResetConfirm() {
    els.resetConfirmBox.classList.add("hidden");
    els.btnResetStep1.classList.remove("hidden");
  }

  function bindEvents() {
    els.careerSelect.addEventListener("change", () => {
      els.btnAccept.disabled = !els.careerSelect.value;
    });

    els.btnAccept.addEventListener("click", () => {
      const code = els.careerSelect.value;
      const career = findCareer(code);
      if (!career) return;
      pendingCareerCode = code;
      els.confirmCareerName.textContent = `${career.codigo} — ${career.nombre}`;
      showView(els.viewConfirm);
    });

    els.btnBack.addEventListener("click", () => {
      showView(els.viewSelect);
    });

    els.btnNext.addEventListener("click", () => {
      if (!pendingCareerCode) return;
      localStorage.setItem(STORAGE_KEY, pendingCareerCode);
      openCareer(pendingCareerCode);
    });

    els.searchInput.addEventListener("input", () => {
      if (currentCareer) {
        renderSemesters(currentCareer, els.searchInput.value);
      }
    });

    els.btnToggleAll.addEventListener("click", () => {
      allExpanded = !allExpanded;
      els.btnToggleAll.textContent = allExpanded ? "Cerrar todos" : "Abrir todos los semestres";
      const blocks = els.semestersContainer.querySelectorAll("details.semester-block");
      blocks.forEach((d) => {
        d.open = allExpanded;
      });
    });

    els.btnResetStep1.addEventListener("click", () => {
      els.btnResetStep1.classList.add("hidden");
      els.resetConfirmBox.classList.remove("hidden");
    });

    els.btnResetCancel.addEventListener("click", hideResetConfirm);

    els.btnResetStep2.addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEY);
      pendingCareerCode = "";
      currentCareer = null;
      document.title = "Kit Estudiantil UNA";
      populateSelect();
      hideResetConfirm();
      showView(els.viewSelect);
    });
  }

  async function init() {
    bindEvents();
    try {
      const res = await fetch("./datos.json", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      appData = await res.json();
    } catch (err) {
      els.errorDetail.textContent = `No se pudo leer datos.json (${err.message}). Si abriste index.html directo como archivo local, los navegadores bloquean fetch() en file://.`;
      showView(els.viewError);
      return;
    }

    try {
      const resDrive = await fetch("./drive-links.json", { cache: "no-store" });
      if (resDrive.ok) {
        driveLinks = await resDrive.json();
      }
    } catch (_) {
      driveLinks = {};
    }

    populateSelect();
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && findCareer(saved)) {
      openCareer(saved);
    } else {
      showView(els.viewSelect);
    }
  }

  init();
})();
