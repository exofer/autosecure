// Toast notification system
const Toasts = {
  container: null,

  init() {
    this.container = document.getElementById('toast-container');
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.id = 'toast-container';
      document.body.appendChild(this.container);
    }
  },

  show(message, type = 'info', duration = 3500) {
    if (!this.container) this.init();

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    let icon = 'info-circle';
    if (type === 'success') icon = 'check-circle';
    else if (type === 'error') icon = 'alert-triangle';
    else if (type === 'warning') icon = 'alert-circle';

    toast.innerHTML = `
      <svg class="sc-ic" width="18" height="18" aria-hidden="true"><use href="/assets/icons/sprite.svg#${icon}"/></svg>
      <div style="flex:1;">${message}</div>
      <button class="toast-close-btn" style="background:none;border:none;color:var(--text-dim);cursor:pointer;margin-left:8px;padding:4px;display:flex;align-items:center;" aria-label="Close notification">
        <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#x"/></svg>
      </button>
    `;

    const closeToast = () => {
      if (toast.classList.contains('closing')) return;
      toast.classList.remove('open');
      toast.classList.add('closing');
      setTimeout(() => {
        if (toast.parentElement) toast.remove();
      }, 180);
    };

    toast.querySelector('.toast-close-btn').addEventListener('click', closeToast);

    this.container.appendChild(toast);

    // Trigger smooth entrance on next frame
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        toast.classList.add('open');
      });
    });

    // Sonner-style pause-on-hover and pause when tab is hidden
    let remaining = duration;
    let startTime = Date.now();
    let timer = setTimeout(closeToast, remaining);

    const pauseTimer = () => {
      if (!timer) return;
      clearTimeout(timer);
      timer = null;
      remaining = Math.max(0, remaining - (Date.now() - startTime));
    };

    const resumeTimer = () => {
      if (timer || document.hidden || toast.classList.contains('closing')) return;
      startTime = Date.now();
      timer = setTimeout(closeToast, Math.max(400, remaining));
    };

    toast.addEventListener('mouseenter', pauseTimer);
    toast.addEventListener('mouseleave', resumeTimer);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pauseTimer();
      else resumeTimer();
    });
  },

  success(msg) { this.show(msg, 'success'); },
  error(msg) { this.show(msg, 'error', 4500); },
  warning(msg) { this.show(msg, 'warning'); },
  info(msg) { this.show(msg, 'info'); }
};

window.Toasts = Toasts;
