import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getDatabase, ref, set, onValue } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js";

const FIREBASE_CONFIG = {
  databaseURL: "https://lacomsansfiltre-default-rtdb.europe-west1.firebasedatabase.app/"
};

const STORAGE_KEY = "cdq-epstein-state-v1";
const DB_PATH = "plateau-epstein/state";

const params = new URLSearchParams(window.location.search);
const forcedMode = params.get("mode");
const isMobileDevice = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
  (navigator.maxTouchPoints > 1 && window.innerWidth < 1024);
const mode = forcedMode || (isMobileDevice ? "remote" : "tv");

document.body.classList.add(mode === "remote" ? "mode-remote" : "mode-tv");

const SPEAKERS = {
  louann: { tag: "Présentation", name: "Lou-Ann", role: "Journaliste - Présentatrice" },
  manon: { tag: "Témoin", name: "Manon", role: "Ancienne employée de la propriété" },
  charline: { tag: "Experte", name: "Charline", role: "Experte en pédocriminalité" },
  jade: { tag: "Scientifique", name: "Jade", role: "Spécialiste des traumatismes psychologiques" },
  tristan: { tag: "Témoignage", name: "Tristan", role: "Meilleur ami de Jeffrey Epstein" },
  anais: { tag: "Témoin", name: "Anaïs", role: "Témoin direct" },
  loan: { tag: "Expert", name: "Loan", role: "Expert en pédocriminalité" },
  elyne: { tag: "Scientifique", name: "Elyne", role: "Spécialiste en psychologie sociale" }
};

function loadLocalState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {}
  return {
    topicVisible: true,
    speaker: null,
    media: null,
    step: 1
  };
}

function saveLocalState(nextState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  } catch (e) {}
}

const state = loadLocalState();

const clockEl = document.getElementById("live-clock");
const fsBtn = document.getElementById("fullscreen-btn");
const topicEl = document.getElementById("tv-topic");
const ltEl = document.getElementById("tv-lower-third");
const ltTagEl = document.getElementById("lt-tag");
const ltNameEl = document.getElementById("lt-name");
const ltRoleEl = document.getElementById("lt-role");
const mediaStageEl = document.getElementById("tv-media-stage");
const reportageLayerEl = document.getElementById("tv-reportage");
const reportageVideoEl = document.getElementById("reportage-video");

function updateClock() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  clockEl.textContent = `${hours} : ${minutes}`;
}

updateClock();
setInterval(updateClock, 1000);

fsBtn.addEventListener("click", () => {
  const el = document.documentElement;
  if (el.requestFullscreen) {
    el.requestFullscreen();
  } else if (el.webkitRequestFullscreen) {
    el.webkitRequestFullscreen();
  }
});

function syncFullscreenButton() {
  const isFullscreen = Boolean(
    document.fullscreenElement || document.webkitFullscreenElement
  );
  fsBtn.style.display = isFullscreen ? "none" : "flex";
}

document.addEventListener("fullscreenchange", syncFullscreenButton);
document.addEventListener("webkitfullscreenchange", syncFullscreenButton);

let cursorTimer;
document.addEventListener("mousemove", () => {
  document.body.classList.remove("hide-cursor");
  clearTimeout(cursorTimer);
  cursorTimer = setTimeout(() => {
    document.body.classList.add("hide-cursor");
  }, 2000);
});

function renderMediaHTML(mediaKey, step) {
  if (mediaKey === "carte-visite") {
    return `
      <div class="media-card">
        <div class="media-header">
          <div>
            <div class="media-kicker">Pièce à conviction - Reconstitution</div>
            <div class="media-title">Carton de contact de Ghislaine Maxwell</div>
          </div>
        </div>
        <div class="media-image-wrap">
          <img src="assets/carte-visite.png" alt="Carte de visite Ghislaine Maxwell" />
        </div>
        <div class="media-caption">
          <span>Contact informel transmis lors du recrutement</span>
          <span>Archives judiciaires</span>
        </div>
      </div>
    `;
  }

  if (mediaKey === "charline-steps") {
    const items = [
      { n: 1, title: "Isolement & vulnérabilité", desc: "Ciblage de profils jeunes ou en recherche d'opportunité" },
      { n: 2, title: "Séduction & valorisation", desc: "Promesses financières, statut social et cadre luxueux" },
      { n: 3, title: "Conditionnement psychologique", desc: "Installation progressive d'une emprise et banalisation" },
      { n: 4, title: "Contrôle & silence", desc: "Dépendance financière, peur et recrutement en chaîne" }
    ];
    return `
      <div class="media-card">
        <div class="media-header">
          <div>
            <div class="media-kicker">Décryptage - Mécanismes criminels</div>
            <div class="media-title">Les 4 étapes de l'emprise</div>
          </div>
        </div>
        <div class="steps-list">
          ${items.map(it => `
            <div class="step-item ${step >= it.n ? "active" : ""}">
              <div class="step-num">${it.n}</div>
              <div class="step-text">
                <strong>${it.title}</strong>
                <span>${it.desc}</span>
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  if (mediaKey === "lancet") {
    return `
      <div class="media-card">
        <div class="media-header">
          <div>
            <div class="media-kicker">Publication scientifique - Septembre 2019</div>
            <div class="media-title">The Lancet Psychiatry — Hailes et al.</div>
          </div>
        </div>
        <div class="study-layout">
          <div class="study-doc">
            <img src="assets/page1.png" alt="Étude The Lancet Psychiatry 2019" />
          </div>
          <div class="study-stats">
            <div class="stat-box">
              <div class="stat-value">4,08 M</div>
              <div class="stat-label">Participants analysés (19 méta-analyses, 559 études)</div>
            </div>
            <div class="stat-box">
              <div class="stat-value">× 2,7</div>
              <div class="stat-label">Risque accru de dépression et d'anxiété à l'âge adulte</div>
            </div>
            <div class="stat-box">
              <div class="stat-value">26 / 28</div>
              <div class="stat-label">Troubles psychiatriques et psychosociaux significativement accrus</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  if (mediaKey === "tristan-1" || mediaKey === "tristan-2") {
    const idx = mediaKey === "tristan-1" ? 1 : 2;
    return `
      <div class="media-card">
        <div class="media-header">
          <div>
            <div class="media-kicker">Document - Archives mondaines</div>
            <div class="media-title">Jeffrey Epstein et son cercle social (${idx}/2)</div>
          </div>
        </div>
        <div class="media-image-wrap">
          <img src="assets/tristan-${idx}.jpg" alt="Montage photo Tristan et Jeffrey Epstein ${idx}" />
        </div>
        <div class="media-caption">
          <span>Photographie d'archive</span>
          <span>Photo ${idx} sur 2</span>
        </div>
      </div>
    `;
  }

    if (mediaKey === "j-house") {
    return `
      <div class="media-card">
        <div class="media-header">
          <div>
            <div class="media-kicker">Lieu des faits - Archives</div>
            <div class="media-title">Résidence de Jeffrey Epstein</div>
          </div>
        </div>
        <div class="media-image-wrap">
          <img src="assets/j-house.jpg" alt="Propriété de Jeffrey Epstein" />
        </div>
        <div class="media-caption">
          <span>Propriété de Palm Beach (Floride)</span>
          <span>Archives judiciaires</span>
        </div>
      </div>
    `;
  }


  if (mediaKey === "elyne-steps") {
    const items = [
      { n: 1, title: "Effet de statut & de pouvoir", desc: "La richesse et les fréquentations légitiment l'individu" },
      { n: 2, title: "Conformisme (Solomon Asch, 1951)", desc: "Alignement sur l'inaction du groupe par peur de se démarquer" },
      { n: 3, title: "Soumission à l'autorité (Milgram, 1963)", desc: "Obéissance face à une figure dominante influente" },
      { n: 4, title: "Effet de témoin", desc: "Diffusion de la responsabilité : chacun attend que l'autre agisse" }
    ];
    return `
      <div class="media-card">
        <div class="media-header">
          <div>
            <div class="media-kicker">Psychologie sociale - Anatomie d'un système</div>
            <div class="media-title">Pourquoi personne n'a parlé ?</div>
          </div>
        </div>
        <div class="steps-list">
          ${items.map(it => `
            <div class="step-item ${step >= it.n ? "active" : ""}">
              <div class="step-num">${it.n}</div>
              <div class="step-text">
                <strong>${it.title}</strong>
                <span>${it.desc}</span>
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  return "";
}

let renderedMediaKey = null;

function applyTVState(nextState) {
  state.topicVisible = Boolean(nextState.topicVisible);
  state.speaker = nextState.speaker || null;
  state.media = nextState.media || null;
  state.step = Number(nextState.step) || 1;
  saveLocalState(state);

  topicEl.classList.toggle("visible", state.topicVisible);

  if (state.speaker && SPEAKERS[state.speaker]) {
    const s = SPEAKERS[state.speaker];
    ltTagEl.textContent = s.tag;
    ltNameEl.textContent = s.name;
    ltRoleEl.textContent = s.role;
    ltEl.classList.add("visible");
  } else {
    ltEl.classList.remove("visible");
  }

  if (state.media === "reportage") {
    renderedMediaKey = null;
    mediaStageEl.classList.remove("visible");
    reportageLayerEl.classList.add("visible");
    if (reportageVideoEl.paused) {
      reportageVideoEl.play().catch(() => {});
    }
  } else {
    if (!reportageVideoEl.paused) {
      reportageVideoEl.pause();
    }
    reportageVideoEl.currentTime = 0;
    reportageLayerEl.classList.remove("visible");

    if (state.media) {
      if (renderedMediaKey !== state.media) {
        renderedMediaKey = state.media;
        mediaStageEl.classList.remove("visible");
        mediaStageEl.innerHTML = renderMediaHTML(state.media, 0);
        requestAnimationFrame(() => {
          mediaStageEl.classList.add("visible");
          requestAnimationFrame(() => {
            mediaStageEl.querySelectorAll(".step-item").forEach((el, idx) => {
              el.classList.toggle("active", state.step >= idx + 1);
            });
          });
        });
      } else {
        mediaStageEl.classList.add("visible");
        mediaStageEl.querySelectorAll(".step-item").forEach((el, idx) => {
          el.classList.toggle("active", state.step >= idx + 1);
        });
      }
    } else {
      renderedMediaKey = null;
      mediaStageEl.classList.remove("visible");
    }
  }
}

const isConfigured = FIREBASE_CONFIG.databaseURL && !FIREBASE_CONFIG.databaseURL.includes("TON-PROJET");
let stateRef = null;

if (isConfigured) {
  const app = initializeApp(FIREBASE_CONFIG);
  const db = getDatabase(app);
  stateRef = ref(db, DB_PATH);
}

if (mode === "tv") {
  applyTVState(state);

  if (stateRef) {
    onValue(stateRef, (snapshot) => {
      if (snapshot.exists()) {
        applyTVState(snapshot.val());
      }
    });
  }
} else {
  const badgeEl = document.getElementById("conn-badge");
  const connTextEl = document.getElementById("conn-text");
  const statusTextEl = document.getElementById("current-status");

  function setConnStatus(connected, label) {
    badgeEl.classList.toggle("connected", connected);
    connTextEl.textContent = label;
  }

  function updateRemoteUI() {
    document.querySelectorAll(".r-btn[data-lt]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.lt === state.speaker);
    });
    document.querySelectorAll(".r-btn[data-media]").forEach(btn => {
      const sameMedia = btn.dataset.media === state.media;
      const sameStep = !btn.dataset.step || Number(btn.dataset.step) === state.step;
      btn.classList.toggle("active", sameMedia && sameStep);
    });

    const parts = [];
    if (state.speaker && SPEAKERS[state.speaker]) parts.push(SPEAKERS[state.speaker].name);
    if (state.media) parts.push(state.media);
    statusTextEl.textContent = parts.length ? parts.join(" + ") : "Fond seul";
  }

  function pushState() {
    saveLocalState(state);
    updateRemoteUI();

    if (!stateRef) {
      setConnStatus(false, "URL Firebase manquante");
      return;
    }

    set(stateRef, {
      topicVisible: state.topicVisible,
      speaker: state.speaker,
      media: state.media,
      step: state.step
    })
      .then(() => {
        setConnStatus(true, "Synchronisé (Cloud)");
      })
      .catch(() => {
        setConnStatus(false, "Erreur écriture Firebase");
      });
  }

  if (!stateRef) {
    setConnStatus(false, "URL Firebase manquante");
  } else {
    onValue(
      stateRef,
      (snapshot) => {
        setConnStatus(true, "Synchronisé (Cloud)");
        if (snapshot.exists()) {
          const remoteVal = snapshot.val();
          state.topicVisible = Boolean(remoteVal.topicVisible);
          state.speaker = remoteVal.speaker || null;
          state.media = remoteVal.media || null;
          state.step = Number(remoteVal.step) || 1;
          saveLocalState(state);
          updateRemoteUI();
        }
      },
      () => {
        setConnStatus(false, "Erreur connexion Firebase");
      }
    );
  }

  document.querySelectorAll(".r-btn[data-lt]").forEach(btn => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.lt;
      state.speaker = state.speaker === key ? null : key;
      pushState();
    });
  });

  document.querySelectorAll(".r-btn[data-media]").forEach(btn => {
    btn.addEventListener("click", () => {
      const mediaKey = btn.dataset.media;
      const step = btn.dataset.step ? Number(btn.dataset.step) : 1;
      if (state.media === mediaKey && (!btn.dataset.step || state.step === step)) {
        state.media = null;
      } else {
        state.media = mediaKey;
        state.step = step;
      }
      pushState();
    });
  });

  document.querySelector("[data-action='toggle-topic']").addEventListener("click", () => {
    state.topicVisible = !state.topicVisible;
    pushState();
  });

  document.querySelector("[data-action='restart-reportage']").addEventListener("click", () => {
    state.media = null;
    pushState();
    setTimeout(() => {
      state.media = "reportage";
      state.step = 1;
      pushState();
    }, 150);
  });


  document.querySelector("[data-action='hide-media']").addEventListener("click", () => {
    state.media = null;
    pushState();
  });

  document.querySelector("[data-action='clear-all']").addEventListener("click", () => {
    state.speaker = null;
    state.media = null;
    pushState();
  });

  updateRemoteUI();
}