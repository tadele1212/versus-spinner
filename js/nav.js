/* ==========================================================================
   VERSUS SPINNER - NAVIGATION & THEME ENGINE (js/nav.js)
   ========================================================================== */

/**
 * Toggles theme mode between 'dark' and 'light'
 */
function toggleTheme() {
  const html = document.documentElement;
  const currentTheme = html.getAttribute('data-theme') || 'dark';
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  
  html.setAttribute('data-theme', newTheme);
  
  const themeBtn = document.getElementById('btn-theme');
  if (themeBtn) {
    themeBtn.textContent = newTheme === 'dark' ? '🌙' : '☀️';
  }

  // Save preference in localStorage
  try {
    localStorage.setItem('versus_spinner_theme', newTheme);
  } catch (e) {
    // Graceful fallback for restricted environments
  }
}

/**
 * Opens the mobile/desktop navigation drawer
 */
function toggleNavDrawer() {
  const overlay = document.getElementById('nav-drawer-overlay');
  if (overlay) {
    overlay.classList.toggle('active');
  }
}

/**
 * Closes the navigation drawer
 */
function closeNavDrawer() {
  const overlay = document.getElementById('nav-drawer-overlay');
  if (overlay) {
    overlay.classList.remove('active');
  }
}

// Restore saved theme on page load
document.addEventListener('DOMContentLoaded', () => {
  try {
    const savedTheme = localStorage.getItem('versus_spinner_theme');
    if (savedTheme) {
      document.documentElement.setAttribute('data-theme', savedTheme);
      const themeBtn = document.getElementById('btn-theme');
      if (themeBtn) {
        themeBtn.textContent = savedTheme === 'dark' ? '🌙' : '☀️';
      }
    }
  } catch (e) {
    // LocalStorage unavailable
  }
});
