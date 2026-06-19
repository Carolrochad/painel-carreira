(function () {
  "use strict";

  /* ============================================================
     STATE
  ============================================================ */
  const STORAGE_KEY = "crd_jobs_v1";
  const LANG_KEY = "crd_lang_v1";

  let currentLang = localStorage.getItem(LANG_KEY) || "pt";
  let jobs = loadJobs();
  let activeFilter = "all";

  function loadJobs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      console.warn("Não foi possível ler vagas salvas, usando dados padrão.", e);
    }
    return SEED_JOBS.slice();
  }

  function saveJobs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs));
    } catch (e) {
      console.warn("Não foi possível salvar vagas.", e);
    }
  }

  /* ============================================================
     I18N
  ============================================================ */
  function t(key) {
    return (I18N[currentLang] && I18N[currentLang][key]) || key;
  }

  function applyI18n() {
    document.documentElement.lang = currentLang === "pt" ? "pt-BR" : "en";
    document.documentElement.dataset.lang = currentLang;

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      el.textContent = t(key);
    });

    document.querySelectorAll(".lang-toggle__opt").forEach((el) => {
      el.classList.toggle("active", el.dataset.lang === currentLang);
    });

    renderJobs();
  }

  function setLang(lang) {
    currentLang = lang;
    localStorage.setItem(LANG_KEY, lang);
    applyI18n();
  }

  /* ============================================================
     NAVIGATION
  ============================================================ */
  function setupNav() {
    const links = document.querySelectorAll(".navlink");
    links.forEach((link) => {
      link.addEventListener("click", () => {
        links.forEach((l) => l.classList.remove("active"));
        link.classList.add("active");

        const targetId = link.dataset.target;
        document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
        document.getElementById(targetId).classList.add("active");
      });
    });

    document.getElementById("langToggle").addEventListener("click", () => {
      setLang(currentLang === "pt" ? "en" : "pt");
    });
  }

  /* ============================================================
     GAUGE COLOR
  ============================================================ */
  function gaugeColor(pct) {
    if (pct >= 80) return "var(--green)";
    if (pct >= 60) return "var(--amber)";
    return "var(--red)";
  }

  /* ============================================================
     RENDER JOBS
  ============================================================ */
  function renderJobs() {
    const list = document.getElementById("jobsList");
    const empty = document.getElementById("jobsEmpty");
    list.innerHTML = "";

    const filtered = jobs.filter((j) => activeFilter === "all" || j.status === activeFilter);

    // Sort by compatibility descending (nulls last)
    filtered.sort((a, b) => (b.pct ?? -1) - (a.pct ?? -1));

    if (filtered.length === 0) {
      empty.style.display = "block";
      return;
    }
    empty.style.display = "none";

    filtered.forEach((job) => {
      const pct = typeof job.pct === "number" ? job.pct : 0;
      const card = document.createElement("article");
      card.className = "jobcard";
      card.dataset.id = job.id;

      const dateLabel = job.date
        ? new Date(job.date + "T00:00:00").toLocaleDateString(currentLang === "pt" ? "pt-BR" : "en-US")
        : t("noDate");

      card.innerHTML = `
        <div class="jobcard__gauge">
          <svg viewBox="0 0 52 52">
            <circle class="track" cx="26" cy="26" r="22"></circle>
            <circle class="fill" cx="26" cy="26" r="22" style="--pct:${pct / 100}; stroke:${gaugeColor(pct)}"></circle>
          </svg>
          <div class="jobcard__gauge-num">${job.pct != null ? pct + "%" : "—"}</div>
        </div>
        <div class="jobcard__main">
          <p class="jobcard__role">${escapeHtml(job.role)}</p>
          <p class="jobcard__company">${escapeHtml(job.company)}</p>
        </div>
        <span class="jobcard__date">${dateLabel}</span>
        <span class="status-pill" data-status="${job.status}">${t("jobs.filter." + statusKey(job.status))}</span>
      `;

      card.addEventListener("click", () => openModal(job));
      list.appendChild(card);
    });
  }

  function statusKey(status) {
    const map = {
      aguardando: "waiting",
      aplicada: "applied",
      entrevista: "interview",
      oferta: "offer",
      rejeitada: "rejected"
    };
    return map[status] || "waiting";
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str || "";
    return div.innerHTML;
  }

  /* ============================================================
     FILTERS
  ============================================================ */
  function setupFilters() {
    document.getElementById("jobsFilter").addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-chip");
      if (!btn) return;
      document.querySelectorAll(".filter-chip").forEach((c) => c.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.dataset.status;
      renderJobs();
    });
  }

  /* ============================================================
     MODAL
  ============================================================ */
  const overlay = document.getElementById("modalOverlay");
  const form = document.getElementById("jobForm");

  function openModal(job) {
    form.reset();
    document.getElementById("btnDeleteJob").style.display = job ? "inline-block" : "none";
    document.getElementById("modalTitle").textContent = job ? t("modal.title.edit") : t("modal.title.add");

    document.getElementById("jobId").value = job ? job.id : "";
    document.getElementById("jobCompany").value = job ? job.company : "";
    document.getElementById("jobRole").value = job ? job.role : "";
    document.getElementById("jobPct").value = job && job.pct != null ? job.pct : "";
    document.getElementById("jobStatus").value = job ? job.status : "aguardando";
    document.getElementById("jobDate").value = job ? job.date : "";
    document.getElementById("jobLink").value = job ? job.link : "";
    document.getElementById("jobNotes").value = job ? job.notes : "";

    overlay.classList.add("active");
    document.getElementById("jobCompany").focus();
  }

  function closeModal() {
    overlay.classList.remove("active");
  }

  function setupModal() {
    document.getElementById("btnAddJob").addEventListener("click", () => openModal(null));
    document.getElementById("modalClose").addEventListener("click", closeModal);
    document.getElementById("btnCancelJob").addEventListener("click", closeModal);

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeModal();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && overlay.classList.contains("active")) closeModal();
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();

      const id = document.getElementById("jobId").value;
      const pctRaw = document.getElementById("jobPct").value;

      const data = {
        id: id || "job-" + Date.now(),
        company: document.getElementById("jobCompany").value.trim(),
        role: document.getElementById("jobRole").value.trim(),
        pct: pctRaw === "" ? null : Math.max(0, Math.min(100, Number(pctRaw))),
        status: document.getElementById("jobStatus").value,
        date: document.getElementById("jobDate").value,
        link: document.getElementById("jobLink").value.trim(),
        notes: document.getElementById("jobNotes").value.trim()
      };

      if (id) {
        jobs = jobs.map((j) => (j.id === id ? data : j));
      } else {
        jobs.push(data);
      }

      saveJobs();
      renderJobs();
      closeModal();
    });

    document.getElementById("btnDeleteJob").addEventListener("click", () => {
      const id = document.getElementById("jobId").value;
      if (!id) return;
      jobs = jobs.filter((j) => j.id !== id);
      saveJobs();
      renderJobs();
      closeModal();
    });
  }

  /* ============================================================
     INIT
  ============================================================ */
  document.addEventListener("DOMContentLoaded", () => {
    setupNav();
    setupFilters();
    setupModal();
    applyI18n();
  });
})();
