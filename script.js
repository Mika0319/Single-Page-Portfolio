(() => {
  const pages = Array.from(document.querySelectorAll('.page'));
  const navLinks = Array.from(document.querySelectorAll('.sidenav a[data-page]'));
  const pageTriggers = Array.from(document.querySelectorAll('[data-page]'));
  const validPages = new Set(pages.map((section) => section.id));
  const pageAliases = {
    skills: 'about',
    experience: 'about',
  };

  /**
   * 切換目前顯示的頁面並同步左側導覽列狀態與網址 hash。
   * @param {string} targetId - 目標頁面的 section id
   * @param {boolean} updateHash - 是否同步更新瀏覽器網址 hash
   */
  function showPage(targetId, updateHash = true) {
    const resolvedId = pageAliases[targetId] || targetId;
    const nextId = validPages.has(resolvedId) ? resolvedId : 'home';

    pages.forEach((section) => {
      const isMatch = section.id === nextId;
      section.classList.toggle('is-active', isMatch);
      section.hidden = !isMatch;
    });

    navLinks.forEach((link) => {
      const isMatch = link.dataset.page === nextId;
      link.classList.toggle('is-active', isMatch);
      if (isMatch) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });

    if (updateHash && window.location.hash !== `#${nextId}`) {
      history.pushState(null, '', `#${nextId}`);
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  pageTriggers.forEach((trigger) => {
    trigger.addEventListener('click', (event) => {
      const targetId = trigger.dataset.page;
      if (!targetId || !validPages.has(targetId)) return;
      event.preventDefault();
      showPage(targetId, true);
    });
  });

  function syncFromHash() {
    const hashId = window.location.hash.replace(/^#/, '');
    showPage(hashId || 'home', false);
  }

  window.addEventListener('hashchange', syncFromHash);
  window.addEventListener('popstate', syncFromHash);

  syncFromHash();
})();
