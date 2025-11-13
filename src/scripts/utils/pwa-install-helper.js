/**
 * PWA Install Helper
 * Menangani install prompt untuk Progressive Web App
 */

class PWAInstallHelper {
  constructor() {
    this._deferredPrompt = null;
    this._installButton = null;
  }

  /**
   * Inisialisasi PWA install handler
   */
  init() {
    // Get install button
    this._installButton = document.getElementById('install-app-button');
    
    if (!this._installButton) {
      console.warn('[PWA Install] Install button not found');
      return;
    }

    // Listen for beforeinstallprompt event
    window.addEventListener('beforeinstallprompt', (e) => {
      console.log('[PWA Install] beforeinstallprompt event fired');
      
      // Prevent the default mini-infobar from appearing on mobile
      e.preventDefault();
      
      // Stash the event so it can be triggered later
      this._deferredPrompt = e;
      
      // Show the install button
      this._showInstallButton();
    });

    // Add click event to install button
    this._installButton.addEventListener('click', async () => {
      await this._handleInstallClick();
    });

    // Listen for app installed event
    window.addEventListener('appinstalled', () => {
      console.log('[PWA Install] App was installed successfully');
      this._hideInstallButton();
      this._showInstalledMessage();
    });

    // Check if app is already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      console.log('[PWA Install] App is already running in standalone mode');
      this._hideInstallButton();
    }
  }

  /**
   * Show install button
   */
  _showInstallButton() {
    if (this._installButton) {
      this._installButton.style.display = 'flex';
      console.log('[PWA Install] Install button is now visible');
    }
  }

  /**
   * Hide install button
   */
  _hideInstallButton() {
    if (this._installButton) {
      this._installButton.style.display = 'none';
    }
  }

  /**
   * Handle install button click
   */
  async _handleInstallClick() {
    if (!this._deferredPrompt) {
      console.warn('[PWA Install] No deferred prompt available');
      return;
    }

    // Hide the install button
    this._hideInstallButton();

    // Show the install prompt
    this._deferredPrompt.prompt();

    // Wait for the user to respond to the prompt
    const { outcome } = await this._deferredPrompt.userChoice;
    
    console.log(`[PWA Install] User response: ${outcome}`);

    if (outcome === 'accepted') {
      console.log('[PWA Install] User accepted the install prompt');
    } else {
      console.log('[PWA Install] User dismissed the install prompt');
      // Show button again if user dismissed
      setTimeout(() => {
        this._showInstallButton();
      }, 3000);
    }

    // Clear the deferredPrompt
    this._deferredPrompt = null;
  }

  /**
   * Show installed message
   */
  _showInstalledMessage() {
    const message = document.createElement('div');
    message.className = 'pwa-installed-toast';
    message.innerHTML = `
      <div class="toast-content">
        <span class="toast-icon">✅</span>
        <span class="toast-text">Aplikasi berhasil di-install!</span>
      </div>
    `;
    message.style.cssText = `
      position: fixed;
      top: 80px;
      right: 20px;
      padding: 1rem 1.5rem;
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      color: white;
      border-radius: 12px;
      box-shadow: 0 4px 20px rgba(16, 185, 129, 0.3);
      z-index: 10000;
      animation: slideInRight 0.3s ease-out;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    `;

    document.body.appendChild(message);

    setTimeout(() => {
      message.style.animation = 'slideOutRight 0.3s ease-out';
      setTimeout(() => {
        message.remove();
      }, 300);
    }, 5000);
  }
}

// Export singleton instance
const pwaInstallHelper = new PWAInstallHelper();
export default pwaInstallHelper;
