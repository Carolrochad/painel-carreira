(function () {
  "use strict";

  /* ============================================================
     STATE
  ============================================================ */
  const LANG_KEY = "crd_lang_v1";
  const REST_URL = `${SUPABASE_URL}/rest/v1/jobs`;
  const HEADERS = {
    "Content-Type": "application/json",
    "apikey": SUPABASE_ANON_KEY,
    "Authorization": `Bearer ${SUPABASE_ANON_KEY}`
  };

  let currentLang = localStorage.getItem(LANG_KEY) || "pt";
  let jobs = [];
  let activeFilter = "all";

  /* ============================================================
     SUPABASE DATA LAYER
  ============================================================ */
  async function fetchJobs() {
    try {
      const res = await fetch(`${REST_URL}?select=*&order=created_at.desc`, {
        headers: HEADERS
      });
      if (!res.ok) throw new Error("Falha ao buscar vagas: " + res.status);
      jobs = await res.json();
    } catch (e) {
      console.error("Erro ao carregar vagas do Supabase:", e);
      showLoadError();
      jobs = [];
    }
  }

  async function createJob(data) {
    const res = await fetch(REST_URL, {
      method: "POST",
      headers: { ...HEADERS, Prefer: "return=representation" },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error("Falha ao criar vaga: " + res.status);
    const rows = await res.json();
    return rows[0];
  }

  async function updateJob(id, data) {
    const res = await fetch(`${REST_URL}?id=eq.${id}`, {
      method: "PATCH",
      headers: { ...HEADERS, Prefer: "return=representation" },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error("Falha ao atualizar vaga: " + res.status);
    const rows = await res.json();
    return rows[0];
  }

  async function deleteJob(id) {
    const res = await fetch(`${REST_URL}?id=eq.${id}`, {
      method: "DELETE",
      headers: HEADERS
    });
    if (!res.ok) throw new Error("Falha ao excluir vaga: " + res.status);
  }

  function showLoadError() {
    const list = document.getElementById("jobsList");
    const empty = document.getElementById("jobsEmpty");
    if (list) list.innerHTML = "";
    if (empty) {
      empty.style.display = "block";
      empty.textContent =
        currentLang === "pt"
          ? "Não foi possível carregar as vagas agora. Verifique sua conexão e atualize a página."
          : "Couldn't load jobs right now. Check your connection and refresh the page.";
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
    if (!list) return;
    list.innerHTML = "";

    const filtered = jobs.filter((j) => activeFilter === "all" || j.status === activeFilter);
    filtered.sort((a, b) => (b.pct ?? -1) - (a.pct ?? -1));

    if (filtered.length === 0) {
      empty.style.display = "block";
      empty.textContent = t("jobs.empty");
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
    document.getElementById("jobDate").value = job ? job.date || "" : "";
    document.getElementById("jobLink").value = job ? job.link || "" : "";
    document.getElementById("jobNotes").value = job ? job.notes || "" : "";

    overlay.classList.add("active");
    document.getElementById("jobCompany").focus();
  }

  function closeModal() {
    overlay.classList.remove("active");
  }

  function setSaving(isSaving) {
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = isSaving;
    btn.textContent = isSaving ? "…" : t("form.save");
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

    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const id = document.getElementById("jobId").value;
      const pctRaw = document.getElementById("jobPct").value;
      const dateRaw = document.getElementById("jobDate").value;

      const data = {
        company: document.getElementById("jobCompany").value.trim(),
        role: document.getElementById("jobRole").value.trim(),
        pct: pctRaw === "" ? null : Math.max(0, Math.min(100, Number(pctRaw))),
        status: document.getElementById("jobStatus").value,
        date: dateRaw === "" ? null : dateRaw,
        link: document.getElementById("jobLink").value.trim(),
        notes: document.getElementById("jobNotes").value.trim()
      };

      setSaving(true);
      try {
        if (id) {
          const updated = await updateJob(id, data);
          jobs = jobs.map((j) => (j.id === id ? updated : j));
        } else {
          const created = await createJob(data);
          jobs.unshift(created);
        }
        renderJobs();
        closeModal();
      } catch (err) {
        console.error(err);
        alert(
          currentLang === "pt"
            ? "Não foi possível salvar. Verifique sua conexão e tente novamente."
            : "Couldn't save. Check your connection and try again."
        );
      } finally {
        setSaving(false);
      }
    });

    document.getElementById("btnDeleteJob").addEventListener("click", async () => {
      const id = document.getElementById("jobId").value;
      if (!id) return;
      try {
        await deleteJob(id);
        jobs = jobs.filter((j) => j.id !== id);
        renderJobs();
        closeModal();
      } catch (err) {
        console.error(err);
        alert(
          currentLang === "pt"
            ? "Não foi possível excluir. Verifique sua conexão e tente novamente."
            : "Couldn't delete. Check your connection and try again."
        );
      }
    });
  }

  /* ============================================================
     INIT
  ============================================================ */
  document.addEventListener("DOMContentLoaded", async () => {
    setupNav();
    setupFilters();
    setupModal();
    applyI18n();
    await fetchJobs();
    renderJobs();
  });
})();
