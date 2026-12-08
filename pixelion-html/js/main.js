/* ==========================================================================
   pixélion — comportements du site (JavaScript sans dépendance)
   1. Menu mobile
   2. Bouton « retour en haut »
   3. Galerie : filtres + fenêtre projet
   4. Contact : copie de l'adresse e-mail + formulaire
   ========================================================================== */
(function () {
  "use strict";

  /* ----------------------------- Réglages ----------------------------- */

  // Adresse copiée par le bouton « E-mail » de la page Contact.
  var OWNER_EMAIL = "yangarep@gmail.com";

  // Formulaire de contact : un site HTML statique n'a pas de serveur pour
  // recevoir les messages. Deux possibilités :
  //  - laisser vide : le message est préparé dans l'application e-mail du visiteur ;
  //  - ou coller l'adresse d'un service de formulaire (ex. Formspree :
  //    "https://formspree.io/f/xxxxxxxx") : le message est alors envoyé directement.
  var CONTACT_ENDPOINT = "";

  // Supabase : les messages sont enregistrés dans une table de votre projet.
  // Remplacez SUPABASE_URL par l'URL de votre projet (Supabase > Project Settings > API),
  // ex. "https://abcdefghijk.supabase.co". Tant qu'elle est vide, Supabase n'est pas utilisé.
  var SUPABASE_URL = "https://chajhsywjorvoveizium.supabase.co";
  var SUPABASE_PUBLISHABLE_KEY = "sb_publishable_IowtS7tWNwfnctpManTlQQ_4vbS3K79";
  var SUPABASE_TABLE = "contact_requests";

  var PROJECTS = {
    botanica: {
      title: "Botanica",
      image: "images/project-botanica.jpg",
      description:
        "Une exploration de boutique de soins botaniques : direction naturelle, mise en valeur des produits et déclinaison sur mobile.",
    },
    forme: {
      title: "Forme — Identité visuelle",
      image: "images/project-forme.jpg",
      description:
        "Une exploration d’identité visuelle pour une marque fictive : logotype, palette et déclinaisons sur différents supports imprimés.",
    },
    atelier: {
      title: "Atelier 08",
      image: "images/project-archi.jpg",
      description:
        "Une exploration de site vitrine pour un studio d’architecture fictif : composition éditoriale, images généreuses et version mobile.",
    },
  };

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }
  function $$(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  /* --------------------------- 1. Menu mobile --------------------------- */

  var menuToggle = $("#menu-toggle");
  var mobileNav = $("#mobile-nav");
  if (menuToggle && mobileNav) {
    menuToggle.addEventListener("click", function () {
      var open = mobileNav.hidden; // caché => on l'ouvre
      mobileNav.hidden = !open;
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
      $('[data-icon="open"]', menuToggle).hidden = open;
      $('[data-icon="close"]', menuToggle).hidden = !open;
    });
  }

  /* ------------------------ 2. Retour en haut de page ------------------------ */

  var backTop = $("#back-top");
  if (backTop) {
    var updateBackTop = function () {
      backTop.hidden = !(window.scrollY > 500);
    };
    updateBackTop();
    window.addEventListener("scroll", updateBackTop, { passive: true });
    backTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ------------------------ 3a. Galerie : filtres ------------------------ */

  var filterButtons = $$(".filter-button");
  if (filterButtons.length) {
    filterButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        var filter = button.getAttribute("data-filter");
        filterButtons.forEach(function (other) {
          var active = other === button;
          other.setAttribute("aria-pressed", String(active));
          other.classList.toggle("btn-portfolio", active);
          other.classList.toggle("btn-quiet", !active);
        });
        $$(".project-card").forEach(function (card) {
          card.hidden = !(filter === "all" || card.getAttribute("data-category") === filter);
        });
      });
    });
  }

  /* ------------------------ 3b. Galerie : fenêtre projet ------------------------ */

  var dialog = $("#project-dialog");
  if (dialog) {
    var dialogTitle = $("#project-dialog-title");
    var dialogDesc = $("#project-dialog-desc");
    var dialogImg = $("#project-dialog-img");
    var closing = false;

    var lockScroll = function () {
      var scrollbar = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.paddingRight = scrollbar > 0 ? scrollbar + "px" : "";
      document.body.classList.add("modal-open");
    };
    var unlockScroll = function () {
      document.body.classList.remove("modal-open");
      document.body.style.paddingRight = "";
    };
    var openProject = function (id) {
      var project = PROJECTS[id];
      if (!project) return;
      dialogTitle.textContent = project.title;
      dialogDesc.textContent = project.description + " Il ne s’agit pas d’un projet client réel.";
      dialogImg.src = project.image;
      dialogImg.alt = project.title;
      dialog.removeAttribute("data-state");
      closing = false;
      lockScroll();
      dialog.showModal();
    };
    var closeProject = function () {
      if (closing || !dialog.open) return;
      closing = true;
      dialog.setAttribute("data-state", "closed");
      var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.setTimeout(
        function () {
          dialog.close();
        },
        reduced ? 0 : 200
      );
    };

    $$(".project-trigger").forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        openProject(trigger.getAttribute("data-project"));
      });
    });
    $("#project-dialog-close").addEventListener("click", closeProject);

    // Clic sur le fond sombre (en dehors de la fenêtre) : fermeture
    dialog.addEventListener("click", function (event) {
      if (event.target !== dialog) return;
      var rect = dialog.getBoundingClientRect();
      var outside =
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom;
      if (outside) closeProject();
    });
    // Touche Échap : fermeture avec la même animation
    dialog.addEventListener("cancel", function (event) {
      event.preventDefault();
      closeProject();
    });
    dialog.addEventListener("close", function () {
      unlockScroll();
      closing = false;
    });
  }

  /* ------------------ 4a. Contact : copie de l'adresse e-mail ------------------ */

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        function () {
          return true;
        },
        function () {
          return legacyCopy(text);
        }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  // Méthode de secours (ouverture du fichier directement, anciens navigateurs…)
  function legacyCopy(text) {
    var field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.top = "-1000px";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    field.setSelectionRange(0, text.length);
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (error) {
      ok = false;
    }
    document.body.removeChild(field);
    return ok;
  }

  var copyButton = $("#copy-email");
  if (copyButton) {
    var copyLabel = $(".copy-label", copyButton);
    var iconIdle = $('.copy-icon[data-state="idle"]', copyButton);
    var iconDone = $('.copy-icon[data-state="done"]', copyButton);
    var copyStatus = $("#copy-status");
    var copyTimer = null;
    var address = copyButton.getAttribute("data-email") || OWNER_EMAIL;

    var showCopyState = function (done, label, announce) {
      copyLabel.textContent = label;
      iconIdle.hidden = done;
      iconDone.hidden = !done;
      copyStatus.textContent = announce || "";
    };

    copyButton.addEventListener("click", function () {
      copyText(address).then(function (ok) {
        window.clearTimeout(copyTimer);
        if (ok) {
          showCopyState(true, "Adresse copiée", "Adresse e-mail copiée : " + address);
        } else {
          // Copie impossible : on affiche l'adresse pour que la personne puisse la recopier.
          showCopyState(false, address, "Copie impossible. Adresse : " + address);
        }
        copyTimer = window.setTimeout(function () {
          showCopyState(false, "E-mail", "");
        }, 2400);
      });
    });
  }

  /* ------------------------ 4b. Contact : formulaire ------------------------ */

  var form = $("#contact-form");
  if (form) {
    var errorBox = $("#form-error");
    var success = $("#form-success");
    var successText = $("#form-success-text");
    var submitButton = $("#form-submit");
    var submitIdle = $("#form-submit-idle");
    var submitBusy = $("#form-submit-busy");
    var PROJECT_TYPES = ["web", "graphic", "both", "other"];
    var PROJECT_LABELS = {
      web: "Création de site web",
      graphic: "Design graphique",
      both: "Web & design graphique",
      other: "Autre projet",
    };

    var showError = function (message) {
      errorBox.textContent = message;
      errorBox.hidden = !message;
    };
    var setSending = function (sending) {
      submitButton.disabled = sending;
      submitIdle.hidden = sending;
      submitBusy.hidden = !sending;
    };
    var showSuccess = function (text) {
      successText.textContent = text;
      form.hidden = true;
      success.hidden = false;
    };

    // Mêmes règles et mêmes messages que la validation d'origine
    var validate = function (raw) {
      var data = {
        name: (raw.name || "").trim(),
        email: (raw.email || "").trim(),
        project_type: raw.project_type || "",
        budget: (raw.budget || "").trim(),
        message: (raw.message || "").trim(),
        website: raw.website || "",
      };
      if (data.name.length < 1) return { error: "Veuillez saisir votre nom." };
      if (data.name.length > 100) return { error: "Vérifiez les champs." };
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email) || data.email.length > 255)
        return { error: "Veuillez saisir une adresse e-mail valide." };
      if (PROJECT_TYPES.indexOf(data.project_type) === -1) return { error: "Vérifiez les champs." };
      if (data.budget.length > 100) return { error: "Vérifiez les champs." };
      if (data.message.length < 10) return { error: "Décrivez votre projet en au moins 10 caractères." };
      if (data.message.length > 5000) return { error: "Vérifiez les champs." };
      if (data.website.length > 0) return { error: "Envoi refusé." };
      return { data: data };
    };

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      showError("");

      var raw = {};
      new FormData(form).forEach(function (value, key) {
        raw[key] = String(value);
      });
      var result = validate(raw);
      if (result.error) {
        showError(result.error);
        return;
      }
      var data = result.data;

      // Mode 1 : enregistrement dans Supabase, ou envoi vers un service de formulaire
      if (SUPABASE_URL || CONTACT_ENDPOINT) {
        setSending(true);
        var request;
        if (SUPABASE_URL) {
          // Le champ anti-spam "website" n'est pas envoyé à la base.
          var row = {
            name: data.name,
            email: data.email,
            project_type: data.project_type,
            budget: data.budget || null,
            message: data.message,
          };
          request = fetch(SUPABASE_URL.replace(/\/+$/, "") + "/rest/v1/" + SUPABASE_TABLE, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              apikey: SUPABASE_PUBLISHABLE_KEY,
              Prefer: "return=minimal",
            },
            body: JSON.stringify(row),
          });
        } else {
          request = fetch(CONTACT_ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(data),
          });
        }
        request
          .then(function (response) {
            if (!response.ok) throw new Error("HTTP " + response.status);
            setSending(false);
            showSuccess("Merci ! Votre demande a bien été enregistrée.");
          })
          .catch(function () {
            showError("Votre message n’a pas pu être enregistré. Veuillez réessayer.");
            setSending(false);
          });
        return;
      }

      // Mode 2 (par défaut) : préparation du message dans l'application e-mail
      var subject = "Demande de projet — " + data.name;
      var body =
        "Nom : " + data.name + "\n" +
        "E-mail : " + data.email + "\n" +
        "Type de projet : " + PROJECT_LABELS[data.project_type] + "\n" +
        (data.budget ? "Budget envisagé : " + data.budget + "\n" : "") +
        "\n" + data.message;
      window.location.href =
        "mailto:" + OWNER_EMAIL +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);
      showSuccess("Merci ! Votre message est prêt dans votre application e-mail : il ne reste qu’à l’envoyer.");
    });

    $("#form-reset").addEventListener("click", function () {
      form.reset();
      showError("");
      setSending(false);
      success.hidden = true;
      form.hidden = false;
    });
  }
})();
