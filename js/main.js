const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
});

const menuToggle = document.getElementById('menuToggle');
const navLinks = document.getElementById('navLinks');

menuToggle.addEventListener('click', () => {
  menuToggle.classList.toggle('active');
  navLinks.classList.toggle('open');
});

navLinks.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    menuToggle.classList.remove('active');
    navLinks.classList.remove('open');
  });
});

const fadeElements = document.querySelectorAll('.fade-in');
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });

fadeElements.forEach(el => observer.observe(el));

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function(e) {
    const href = this.getAttribute('href');
    if (href === '#') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const target = document.querySelector(href);
    if (target) {
      e.preventDefault();
      window.scrollTo({
        top: target.getBoundingClientRect().top + window.pageYOffset - 80,
        behavior: 'smooth'
      });
    }
  });
});

// ========== MOBILE TABBAR ACTIVE STATE ==========
const tabbarLinks = document.querySelectorAll('.mobile-tabbar a[data-section]');
const trackedSections = Array.from(tabbarLinks)
  .map((link) => document.getElementById(link.dataset.section))
  .filter(Boolean);

function setActiveTab(sectionId) {
  tabbarLinks.forEach((link) => {
    link.classList.toggle('active', link.dataset.section === sectionId);
  });
}

tabbarLinks.forEach((link) => {
  link.addEventListener('click', () => setActiveTab(link.dataset.section));
});

if ('IntersectionObserver' in window && trackedSections.length > 0) {
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        setActiveTab(entry.target.id);
      }
    });
  }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });

  trackedSections.forEach((section) => sectionObserver.observe(section));
}

// ========== SERVICE WORKER REGISTRATION ==========
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
  });
}

// ========== FIRST-VISIT MOBILE PWA INSTALL POPUP ==========
(function initPwaInstall() {
  const PWA_SEEN_KEY = 'mr_pwa_install_prompt_seen';
  const modal = document.getElementById('pwaInstallModal');
  const installBtn = document.getElementById('pwaInstallBtn');
  const dismissBtn = document.getElementById('pwaDismissBtn');
  const closeBtn = document.getElementById('pwaCloseBtn');
  const stepsBox = document.getElementById('pwaInstallSteps');
  const triggerBtn = document.getElementById('pwaInstallTrigger');
  const toast = document.getElementById('pwaToast');

  if (!modal || !installBtn || !dismissBtn || !closeBtn || !stepsBox) {
    return;
  }

  let deferredPrompt = null;
  let stepsVisible = false;
  let autoPromptShown = false;

  function hasSeenPrompt() {
    try {
      return window.localStorage.getItem(PWA_SEEN_KEY) === '1';
    } catch {
      return false;
    }
  }

  function markPromptSeen() {
    try {
      window.localStorage.setItem(PWA_SEEN_KEY, '1');
    } catch {
      // Ignore storage failures in private browsing modes
    }
  }

  function isStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true ||
      document.referrer.includes('android-app://');
  }

  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function isMobileDevice() {
    if (navigator.userAgentData && typeof navigator.userAgentData.mobile === 'boolean') {
      if (navigator.userAgentData.mobile) {
        return true;
      }
    }
    if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)) {
      return true;
    }
    return window.matchMedia('(pointer: coarse)').matches && window.innerWidth <= 900;
  }

  function showToast(message) {
    if (!toast) {
      return;
    }
    toast.textContent = message;
    toast.hidden = false;
    window.setTimeout(() => {
      toast.hidden = true;
    }, 3500);
  }

  function resetModalState() {
    stepsVisible = false;
    stepsBox.hidden = true;
    stepsBox.innerHTML = '';
    installBtn.textContent = 'Instalar app';
  }

  function openInstallModal() {
    if (isStandalone()) {
      return;
    }
    autoPromptShown = true;
    resetModalState();
    modal.hidden = false;
  }

  function closeInstallModal(rememberSeen = true) {
    modal.hidden = true;
    if (rememberSeen) {
      markPromptSeen();
    }
  }

  function renderManualInstructions() {
    if (isIOS()) {
      stepsBox.innerHTML =
        '<div class="pwa-install-steps-title">Segu&iacute; estos 2 pasos en Safari:</div>' +
        '<ol>' +
          '<li>Toc&aacute; el bot&oacute;n <strong>Compartir</strong> <span class="pwa-inline-share" aria-hidden="true">' +
            '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>' +
              '<polyline points="16 6 12 2 8 6"/>' +
              '<line x1="12" y1="2" x2="12" y2="15"/>' +
            '</svg>' +
          '</span> en la barra inferior del navegador.</li>' +
          '<li>Eleg&iacute; <strong>&ldquo;Agregar a pantalla de inicio&rdquo;</strong> y confirm&aacute; con <strong>Agregar</strong>.</li>' +
        '</ol>';
    } else {
      stepsBox.innerHTML =
        '<div class="pwa-install-steps-title">Segu&iacute; estos 2 pasos en tu navegador:</div>' +
        '<ol>' +
          '<li>Toc&aacute; el men&uacute; del navegador (<strong>&#8942;</strong> o <strong>Compartir</strong>).</li>' +
          '<li>Seleccion&aacute; <strong>&ldquo;Instalar aplicaci&oacute;n&rdquo;</strong> o <strong>&ldquo;Agregar a pantalla principal&rdquo;</strong>.</li>' +
        '</ol>';
    }

    stepsBox.hidden = false;
    stepsVisible = true;
    installBtn.textContent = 'Entendido';
  }

  if (triggerBtn && !isStandalone() && isMobileDevice()) {
    triggerBtn.hidden = false;
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;

    if (triggerBtn && !isStandalone()) {
      triggerBtn.hidden = false;
    }

    if (!isStandalone() && isMobileDevice() && !hasSeenPrompt() && !autoPromptShown) {
      window.setTimeout(openInstallModal, 700);
    }
  });

  if (!isStandalone() && isMobileDevice() && !hasSeenPrompt()) {
    window.setTimeout(() => {
      if (!autoPromptShown && modal.hidden) {
        openInstallModal();
      }
    }, 1400);
  }

  installBtn.addEventListener('click', async () => {
    if (deferredPrompt) {
      const promptEvent = deferredPrompt;
      deferredPrompt = null;
      promptEvent.prompt();
      try {
        await promptEvent.userChoice;
      } catch {
        // Ignore userChoice rejection
      }
      closeInstallModal(true);
      return;
    }

    if (stepsVisible) {
      closeInstallModal(true);
      return;
    }

    renderManualInstructions();
  });

  dismissBtn.addEventListener('click', () => closeInstallModal(true));
  closeBtn.addEventListener('click', () => closeInstallModal(true));

  modal.addEventListener('click', (event) => {
    if (event.target === modal) {
      closeInstallModal(true);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.hidden) {
      closeInstallModal(true);
    }
  });

  if (triggerBtn) {
    triggerBtn.addEventListener('click', openInstallModal);
  }

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    closeInstallModal(true);
    if (triggerBtn) {
      triggerBtn.hidden = true;
    }
    showToast('¡App instalada en tu celular!');
  });
})();
