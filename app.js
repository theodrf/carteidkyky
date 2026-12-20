(() => {
  "use strict";

  // Profil de démonstration partagé par la carte, l’accueil et la page des données.
  const identity = {
    surname: "Pons",
    givenNames: "Kylian",
    sex: "M",
    birthDate: "18/11/2008",
    birthplace: "AUBAGNE",
    nationality: "FRA",
    reference: "843500",
    expiryDate: "17/04/2033"
  };

  const fullName = `${identity.givenNames} ${identity.surname.toLocaleUpperCase("fr")}`;
  const values = {
    ...identity,
    surname: identity.surname.toLocaleUpperCase("fr"),
    displayName: identity.surname,
    cardTitle: `Carte de ${fullName}`
  };

  // Les deux faces et la vignette partagent les mêmes éléments SVG.
  document.querySelectorAll("[data-field]").forEach((field) => {
    const key = field.dataset.field;
    let value = values[key];
    if (field.tagName === "DD" && !value) {
      value = key === "nationality" ? "Non renseignée" : "Non renseigné";
      field.classList.add("missing");
    } else if (field.ownerSVGElement && (key === "birthDate" || key === "expiryDate")) {
      value = value.replaceAll("/", " ");
    }
    field.textContent = value || "—";
  });

  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);

  const byId = (id) => document.getElementById(id);
  const views = {
    card: byId("card-view"),
    home: byId("home-view"),
    details: byId("details-view")
  };
  const pageTitles = {
    home: "Accueil",
    card: "Identité numérique",
    details: "Voir vos données"
  };
  const flipButton = document.querySelector('[data-action="flip"]');
  const qrButton = document.querySelector('[data-action="qr"]');
  const flipper = byId("card-flipper");
  const frontFace = byId("front-face");
  const backFace = byId("back-face");
  const cardStage = byId("card-stage");
  const sheet = byId("sheet-dialog");
  const sheetTitle = byId("sheet-title");
  const sheetContent = byId("sheet-content");

  let currentView = "card";
  let detailsOrigin = "card";
  let detailsTrigger = null;
  let currentSide = "front";
  let sheetOpener = null;
  let pointerStart = null;

  const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

  const row = (action, symbol, title, subtitle = "") => `
    <button class="sheet-row" type="button" data-action="${action}">
      <span class="sheet-icon">${icon(symbol)}</span>
      <span class="sheet-row-text">
        <span class="sheet-row-title">${escapeHTML(title)}</span>
        ${subtitle ? `<span class="sheet-row-subtitle">${escapeHTML(subtitle)}</span>` : ""}
      </span>
      <span class="sheet-chevron">${icon("chevron-right")}</span>
    </button>`;

  const done = (label = "Fermer") => `<button class="sheet-primary" type="button" data-action="close-sheet">${escapeHTML(label)}</button>`;

  function isVisible(element) {
    return element instanceof HTMLElement && element.isConnected && !element.closest("[hidden], [inert]") && element.getClientRects().length > 0;
  }

  function closeSheet() {
    if (sheet?.open) sheet.close();
  }

  function showSheet(title, content) {
    if (!sheet || !sheetTitle || !sheetContent) return;
    if (!sheet.open) sheetOpener = document.activeElement;
    sheetTitle.textContent = title;
    sheetContent.innerHTML = content;
    sheetTitle.tabIndex = -1;
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop = 0;
    sheetTitle.focus({ preventScroll: true });
  }

  function textSheet(title, symbol, htmlContent) {
    showSheet(title, `<div class="sheet-copy">${symbol ? `<span class="sheet-icon">${icon(symbol)}</span>` : ""}${htmlContent}</div>` + done());
  }

  function simulated(title, copy, symbol = "info") {
    showSheet(title,
        ``)
  }

  function toggleQR(visible) {
    byId("qr-description").hidden = visible;
    byId("qr-example").hidden = !visible;
    qrButton.setAttribute("aria-expanded", String(visible));
    qrButton.textContent = visible ? "Masquer le QR code" : "Afficher le QR code";
  }

  function showView(name) {
    closeSheet();
    toggleQR(false);
    pointerStart = null;
    const returning = currentView === "details" && name === detailsOrigin;
    currentView = name;
    for (const [id, view] of Object.entries(views)) view.hidden = id !== name;
    document.title = `${pageTitles[name]}`;
    window.scrollTo(0, 0);
    const focusTarget = returning && isVisible(detailsTrigger)
      ? detailsTrigger
      : views[name].querySelector("h1");
    focusTarget.focus({ preventScroll: true });
  }

  function showMainView(name) {
    // Réutiliser l’entrée courante évite de rouvrir une ancienne vue au rechargement.
    if (history.state?.view) {
      try {
        history.replaceState({ view: name }, "");
      } catch {
        // La navigation interne reste disponible sans accès à l’historique.
      }
    }
    showView(name);
  }

  // La page de données a sa propre entrée pour le geste Retour du téléphone.
  function openDetails() {
    detailsOrigin = currentView;
    detailsTrigger = sheet.open ? sheetOpener : document.activeElement;
    try {
      history.replaceState({ view: detailsOrigin }, "");
      history.pushState({ view: "details", from: detailsOrigin }, "");
    } catch {
      // Certains aperçus locaux désactivent l’historique.
    }
    showView("details");
  }

  function leaveDetails() {
    if (history.state?.view === "details" && history.length > 1) history.back();
    else showView(detailsOrigin);
  }

  window.addEventListener("popstate", (event) => {
    const state = event.state;
    if (state?.view === "details") detailsOrigin = state.from;
    showView(Object.hasOwn(views, state?.view) ? state.view : "card");
  });

  function setSide(side) {
    const back = side === "back";
    currentSide = back ? "back" : "front";
    if (backFace.contains(document.activeElement)) cardStage.focus({ preventScroll: true });
    toggleQR(false);
    frontFace.inert = back;
    backFace.inert = !back;
    frontFace.setAttribute("aria-hidden", String(back));
    backFace.setAttribute("aria-hidden", String(!back));
    flipper.classList.toggle("is-flipped", back);
    flipButton.querySelector("use").setAttribute("href", back ? "#i-portrait" : "#i-qr");
    flipButton.setAttribute("aria-label", back ? "Afficher le recto" : "Afficher le verso avec le QR code");
    byId("side-label").textContent = back ? "Verso de la carte" : "Recto de la carte";
  }

  const actions = {
    home: () => showMainView("home"),
    present: () => {
      setSide("front");
      showMainView("card");
    },
    back: leaveDetails,
    qr: () => toggleQR(byId("qr-example").hidden),
    flip: () => setSide(currentSide === "front" ? "back" : "front"),
    "close-sheet": closeSheet,
    details: openDetails,
    actions: () => showSheet("Actions",
        row("details", "info", "Voir vos données") +
        row("proof", "shield", "Partager ses données", "Générer un justificatif") +
        row("certificate", "file", "Attestation", "Générer une attestation") + done()),
    more: () => showSheet("Options",
        row("details", "info", "Voir vos données") +
        row("home", "home", "Retour à l’accueil") + done()),
    proof: () => simulated("Justificatif", "La génération de justificatif n'est pas disponible.", "shield"),
    certificate: () => simulated("Attestation", "La génération d'attestation n'est pas disponible.", "file"),
    settings: () => showSheet("Paramètres",
        row("details", "user", "Identité", fullName) +
        row("about", "info", "À propos", "Version 2.1") + done()),
    about: () => textSheet("À propos", "info", "<p>Maquette indépendante de France Identité. La carte et le QR code sont des exemples sans valeur officielle.</p>"),
    history: () => textSheet("Mes justificatifs", "file", "<p>Aucun justificatif n'a été généré pour le moment.</p>"),
    notifications: () => textSheet("Notifications", "bell", "<p>Vous n'avez aucune notification.</p>"),
    scan: () => simulated("Scanner", "Le lecteur de QR code n'est pas activé.", "qr")
  };

  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const button = target?.closest("[data-action]");
    if (button && !button.disabled && actions[button.dataset.action]) {
      actions[button.dataset.action]();
    }
  });

  cardStage?.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || event.target.closest("button")) return;
    pointerStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
  });
  window.addEventListener("pointerup", (event) => {
    if (!pointerStart || event.pointerId !== pointerStart.id) return;
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    pointerStart = null;
    if (currentView === "card" && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      setSide(currentSide === "front" ? "back" : "front");
    }
  });
  window.addEventListener("pointercancel", () => { pointerStart = null; });
  cardStage?.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      setSide(event.key === "ArrowRight" ? "back" : "front");
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || sheet.open) return;
    if (currentView === "details") leaveDetails();
    else if (currentView === "card" && currentSide === "back") {
      if (byId("qr-example").hidden) setSide("front");
      else toggleQR(false);
    }
  });

  sheet?.addEventListener("click", (event) => {
    if (event.target !== sheet) return;
    const bounds = sheet.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeSheet();
  });
  sheet?.addEventListener("close", () => {
    if (isVisible(sheetOpener)) sheetOpener.focus({ preventScroll: true });
    sheetOpener = null;
  });

  // L’application ne propose plus d’installation sur l’écran d’accueil.
  window.addEventListener("beforeinstallprompt", (event) => event.preventDefault());

  setSide("front");
  if (history.state?.view === "details") {
    detailsOrigin = history.state.from;
    showView("details");
  } else if (history.state?.view === "home") {
    showView("home");
  }
  if ("serviceWorker" in navigator && window.isSecureContext && location.protocol !== "file:") {
    const registerWorker = () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    };
    if (document.readyState === "complete") registerWorker();
    else window.addEventListener("load", registerWorker, { once: true });
  }
})();
