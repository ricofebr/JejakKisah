import CONFIG from './config';
import Auth from './auth';

/**
 * Helper class untuk mengelola Push Notification
 */
class NotificationHelper {
  /**
   * Mengecek apakah browser mendukung push notification
   * @returns {boolean}
   */
  static isSupported() {
    return 'serviceWorker' in navigator && 'PushManager' in window;
  }

  /**
   * Meminta permission dari user untuk push notification
   * @returns {Promise<NotificationPermission>}
   */
  static async requestPermission() {
    if (!this.isSupported()) {
      throw new Error('Push notification tidak didukung di browser ini');
    }

    const permission = await Notification.requestPermission();
    return permission;
  }

  /**
   * Mendaftarkan service worker
   * @returns {Promise<ServiceWorkerRegistration>}
   */
  static async registerServiceWorker() {
    if (!('serviceWorker' in navigator)) {
      throw new Error('Service Worker tidak didukung di browser ini');
    }

    try {
      const registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/',
      });
      console.log('[Notification] Service Worker registered:', registration);
      return registration;
    } catch (error) {
      console.error('[Notification] Service Worker registration failed:', error);
      throw error;
    }
  }

  /**
   * Subscribe ke push notification
   * @returns {Promise<PushSubscription>}
   */
  static async subscribeToPush() {
    try {
      // 1. Request permission
      const permission = await this.requestPermission();
      if (permission !== 'granted') {
        throw new Error('Permission untuk notifikasi ditolak');
      }

      // 2. Register service worker
      const registration = await this.registerServiceWorker();

      // 3. Wait for service worker to be ready
      await navigator.serviceWorker.ready;

      // 4. Check if already subscribed
      let subscription = await registration.pushManager.getSubscription();
      
      if (!subscription) {
        // 5. Subscribe to push
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: this._urlBase64ToUint8Array(CONFIG.VAPID_PUBLIC_KEY),
        });
      }

      console.log('[Notification] Push subscription:', subscription);

      // 6. Send subscription to server
      await this._sendSubscriptionToServer(subscription);

      return subscription;
    } catch (error) {
      console.error('[Notification] Subscribe failed:', error);
      throw error;
    }
  }

  /**
   * Unsubscribe dari push notification
   * @returns {Promise<boolean>}
   */
  static async unsubscribeFromPush() {
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      
      if (!registration) {
        console.log('[Notification] No service worker registration found');
        return false;
      }

      const subscription = await registration.pushManager.getSubscription();
      
      if (!subscription) {
        console.log('[Notification] No subscription found');
        return false;
      }

      // 1. Send unsubscribe request to server
      await this._sendUnsubscriptionToServer(subscription);

      // 2. Unsubscribe from browser
      const successful = await subscription.unsubscribe();
      console.log('[Notification] Unsubscribed successfully:', successful);

      return successful;
    } catch (error) {
      console.error('[Notification] Unsubscribe failed:', error);
      throw error;
    }
  }

  /**
   * Mengecek apakah user sudah subscribe
   * @returns {Promise<boolean>}
   */
  static async isSubscribed() {
    try {
      if (!this.isSupported()) {
        return false;
      }

      const registration = await navigator.serviceWorker.getRegistration();
      if (!registration) {
        return false;
      }

      const subscription = await registration.pushManager.getSubscription();
      return subscription !== null;
    } catch (error) {
      console.error('[Notification] Check subscription failed:', error);
      return false;
    }
  }

  /**
   * Mengirim subscription ke server
   * @private
   * @param {PushSubscription} subscription
   * @returns {Promise<any>}
   */
  static async _sendSubscriptionToServer(subscription) {
    const token = Auth.getAuthToken();
    
    if (!token) {
      throw new Error('User belum login');
    }

    const subscriptionData = subscription.toJSON();
    
    const response = await fetch(`${CONFIG.STORY_API_BASE_URL}/notifications/subscribe`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        endpoint: subscriptionData.endpoint,
        keys: subscriptionData.keys, 
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Gagal mengirim subscription ke server');
    }

    const data = await response.json();
    console.log('[Notification] Subscription sent to server:', data);
    return data;
  }

  /**
   * Mengirim unsubscription ke server
   * @private
   * @param {PushSubscription} subscription
   * @returns {Promise<any>}
   */
  static async _sendUnsubscriptionToServer(subscription) {
    const token = Auth.getAuthToken();
    
    if (!token) {
      throw new Error('User belum login');
    }

    const subscriptionData = subscription.toJSON();
    
    const response = await fetch(`${CONFIG.STORY_API_BASE_URL}/notifications/subscribe`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        endpoint: subscriptionData.endpoint,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Gagal mengirim unsubscription ke server');
    }

    const data = await response.json();
    console.log('[Notification] Unsubscription sent to server:', data);
    return data;
  }

  /**
   * Konversi VAPID key dari base64 ke Uint8Array
   * @private
   * @param {string} base64String
   * @returns {Uint8Array}
   */
  static _urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }
}

export default NotificationHelper;
