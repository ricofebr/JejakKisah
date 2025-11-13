import "regenerator-runtime"; /* for async await transpile */
import "../styles/styles.css";
import App from "./app";
import NotificationHelper from "./utils/notification-helper";
import PWAInstallHelper from "./utils/pwa-install-helper";

// Memastikan semua assets seperti marker icon dimuat jika menggunakan Webpack
// Perlu disesuaikan dengan konfigurasi Webpack Anda.

const app = new App({
  button: document.querySelector("#drawer-button"),
  drawer: document.querySelector("#navigation-drawer"),
  content: document.querySelector("#main-content"),
});

// Register Service Worker untuk Push Notification & PWA
if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      await NotificationHelper.registerServiceWorker();
      console.log('[App] Service Worker registered successfully');
    } catch (error) {
      console.error('[App] Service Worker registration failed:', error);
    }
  });
}

// Initialize PWA Install Helper
window.addEventListener('load', () => {
  PWAInstallHelper.init();
  console.log('[App] PWA Install Helper initialized');
});
