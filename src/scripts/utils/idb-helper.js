/**
 * IndexedDB Helper untuk JejakKisah App
 * Fitur: Favorites (CREATE, READ, DELETE) + Offline Queue Sync
 */

const DB_NAME = 'JejakKisahDB';
const DB_VERSION = 1;
const STORE_FAVORITES = 'favorites';
const STORE_OFFLINE_QUEUE = 'offlineQueue';

class IDBHelper {
  /**
   * Membuka koneksi ke IndexedDB
   * @returns {Promise<IDBDatabase>}
   */
  static openDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        console.error('[IDB] Error opening database:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        console.log('[IDB] Database opened successfully');
        resolve(request.result);
      };

      request.onupgradeneeded = (event) => {
        console.log('[IDB] Upgrading database to version', DB_VERSION);
        const db = event.target.result;

        // Object Store untuk Favorite Stories (Basic +2)
        if (!db.objectStoreNames.contains(STORE_FAVORITES)) {
          const favoritesStore = db.createObjectStore(STORE_FAVORITES, {
            keyPath: 'id',
          });
          favoritesStore.createIndex('name', 'name', { unique: false });
          favoritesStore.createIndex('savedAt', 'savedAt', { unique: false });
          console.log('[IDB] ✅ Created object store: favorites');
        }

        // Object Store untuk Offline Queue (Advanced +4)
        if (!db.objectStoreNames.contains(STORE_OFFLINE_QUEUE)) {
          const queueStore = db.createObjectStore(STORE_OFFLINE_QUEUE, {
            keyPath: 'queueId',
            autoIncrement: true,
          });
          queueStore.createIndex('timestamp', 'timestamp', { unique: false });
          queueStore.createIndex('status', 'status', { unique: false });
          console.log('[IDB] ✅ Created object store: offlineQueue');
        }
      };
    });
  }

  // ==================== FAVORITES CRUD (Basic +2) ====================

  /**
   * CREATE: Simpan story ke favorites
   * @param {Object} story
   * @returns {Promise<void>}
   */
  static async addFavorite(story) {
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_FAVORITES], 'readwrite');
      const store = transaction.objectStore(STORE_FAVORITES);

      const storyData = {
        ...story,
        savedAt: new Date().toISOString(),
      };

      const request = store.put(storyData);

      request.onsuccess = () => {
        console.log('[IDB] ✅ Story added to favorites:', story.id);
        resolve();
      };

      request.onerror = () => {
        console.error('[IDB] ❌ Error adding favorite:', request.error);
        reject(request.error);
      };

      transaction.oncomplete = () => db.close();
    });
  }

  /**
   * READ: Ambil semua favorites
   * @returns {Promise<Array>}
   */
  static async getAllFavorites() {
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_FAVORITES], 'readonly');
      const store = transaction.objectStore(STORE_FAVORITES);
      const request = store.getAll();

      request.onsuccess = () => {
        console.log('[IDB] 📖 Retrieved favorites:', request.result.length);
        resolve(request.result);
      };

      request.onerror = () => {
        console.error('[IDB] ❌ Error getting favorites:', request.error);
        reject(request.error);
      };

      transaction.oncomplete = () => db.close();
    });
  }

  /**
   * READ: Ambil satu favorite berdasarkan ID
   * @param {string} storyId
   * @returns {Promise<Object|null>}
   */
  static async getFavorite(storyId) {
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_FAVORITES], 'readonly');
      const store = transaction.objectStore(STORE_FAVORITES);
      const request = store.get(storyId);

      request.onsuccess = () => {
        resolve(request.result || null);
      };

      request.onerror = () => {
        console.error('[IDB] ❌ Error getting favorite:', request.error);
        reject(request.error);
      };

      transaction.oncomplete = () => db.close();
    });
  }

  /**
   * DELETE: Hapus story dari favorites
   * @param {string} storyId
   * @returns {Promise<void>}
   */
  static async deleteFavorite(storyId) {
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_FAVORITES], 'readwrite');
      const store = transaction.objectStore(STORE_FAVORITES);
      const request = store.delete(storyId);

      request.onsuccess = () => {
        console.log('[IDB] 🗑️ Story deleted from favorites:', storyId);
        resolve();
      };

      request.onerror = () => {
        console.error('[IDB] ❌ Error deleting favorite:', request.error);
        reject(request.error);
      };

      transaction.oncomplete = () => db.close();
    });
  }

  /**
   * Cek apakah story sudah difavorite
   * @param {string} storyId
   * @returns {Promise<boolean>}
   */
  static async isFavorite(storyId) {
    try {
      const favorite = await this.getFavorite(storyId);
      return !!favorite;
    } catch (error) {
      console.error('[IDB] Error checking favorite:', error);
      return false;
    }
  }

  // ==================== SEARCH & FILTER (Skilled +3) ====================

  /**
   * SEARCH: Cari favorites berdasarkan nama atau deskripsi
   * @param {string} query
   * @returns {Promise<Array>}
   */
  static async searchFavorites(query) {
    const favorites = await this.getAllFavorites();
    
    if (!query || query.trim() === '') {
      return favorites;
    }

    const lowerQuery = query.toLowerCase().trim();

    return favorites.filter(
      (story) =>
        story.name?.toLowerCase().includes(lowerQuery) ||
        story.description?.toLowerCase().includes(lowerQuery)
    );
  }

  /**
   * SORT: Sort favorites berdasarkan kriteria
   * @param {string} sortBy - 'newest', 'oldest', 'name'
   * @returns {Promise<Array>}
   */
  static async sortFavorites(sortBy = 'newest') {
    const favorites = await this.getAllFavorites();

    switch (sortBy) {
      case 'newest':
        return favorites.sort(
          (a, b) => new Date(b.savedAt) - new Date(a.savedAt)
        );
      case 'oldest':
        return favorites.sort(
          (a, b) => new Date(a.savedAt) - new Date(b.savedAt)
        );
      case 'name':
        return favorites.sort((a, b) => 
          (a.name || '').localeCompare(b.name || '')
        );
      default:
        return favorites;
    }
  }

  /**
   * FILTER: Filter favorites berdasarkan lokasi
   * @param {boolean} hasLocation
   * @returns {Promise<Array>}
   */
  static async filterByLocation(hasLocation = true) {
    const favorites = await this.getAllFavorites();

    if (hasLocation) {
      return favorites.filter((story) => story.lat && story.lon);
    } else {
      return favorites.filter((story) => !story.lat || !story.lon);
    }
  }

  // ==================== OFFLINE QUEUE (Advanced +4) ====================

  /**
   * Tambah story ke offline queue untuk di-sync nanti
   * @param {FormData} formData
   * @returns {Promise<number>} queueId
   */
  static async addToOfflineQueue(formData) {
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_OFFLINE_QUEUE], 'readwrite');
      const store = transaction.objectStore(STORE_OFFLINE_QUEUE);

      // Convert FormData to object
      const queueItem = {
        description: formData.get('description'),
        photo: formData.get('photo'), // File object
        lat: formData.get('lat'),
        lon: formData.get('lon'),
        timestamp: new Date().toISOString(),
        status: 'pending', // pending, syncing, success, failed
        retryCount: 0,
      };

      const request = store.add(queueItem);

      request.onsuccess = () => {
        console.log('[IDB] ✅ Added to offline queue:', request.result);
        resolve(request.result);
      };

      request.onerror = () => {
        console.error('[IDB] ❌ Error adding to queue:', request.error);
        reject(request.error);
      };

      transaction.oncomplete = () => db.close();
    });
  }

  /**
   * Ambil semua pending items dari offline queue
   * @returns {Promise<Array>}
   */
  static async getPendingQueue() {
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_OFFLINE_QUEUE], 'readonly');
      const store = transaction.objectStore(STORE_OFFLINE_QUEUE);
      const request = store.getAll();

      request.onsuccess = () => {
        const pending = request.result.filter(
          (item) => item.status === 'pending' || item.status === 'failed'
        );
        console.log('[IDB] 📦 Pending queue items:', pending.length);
        resolve(pending);
      };

      request.onerror = () => {
        console.error('[IDB] ❌ Error getting queue:', request.error);
        reject(request.error);
      };

      transaction.oncomplete = () => db.close();
    });
  }

  /**
   * Update status queue item
   * @param {number} queueId
   * @param {string} status - 'pending', 'syncing', 'success', 'failed'
   * @returns {Promise<void>}
   */
  static async updateQueueStatus(queueId, status) {
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_OFFLINE_QUEUE], 'readwrite');
      const store = transaction.objectStore(STORE_OFFLINE_QUEUE);
      const getRequest = store.get(queueId);

      getRequest.onsuccess = () => {
        const item = getRequest.result;
        if (item) {
          item.status = status;
          item.syncedAt = new Date().toISOString();
          
          if (status === 'failed') {
            item.retryCount = (item.retryCount || 0) + 1;
          }

          const updateRequest = store.put(item);

          updateRequest.onsuccess = () => {
            console.log(`[IDB] ✅ Queue item ${queueId} updated to ${status}`);
            resolve();
          };

          updateRequest.onerror = () => reject(updateRequest.error);
        } else {
          reject(new Error('Queue item not found'));
        }
      };

      getRequest.onerror = () => reject(getRequest.error);
      transaction.oncomplete = () => db.close();
    });
  }

  /**
   * Hapus queue item setelah berhasil di-sync
   * @param {number} queueId
   * @returns {Promise<void>}
   */
  static async deleteQueueItem(queueId) {
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_OFFLINE_QUEUE], 'readwrite');
      const store = transaction.objectStore(STORE_OFFLINE_QUEUE);
      const request = store.delete(queueId);

      request.onsuccess = () => {
        console.log('[IDB] 🗑️ Queue item deleted:', queueId);
        resolve();
      };

      request.onerror = () => {
        console.error('[IDB] ❌ Error deleting queue item:', request.error);
        reject(request.error);
      };

      transaction.oncomplete = () => db.close();
    });
  }

  /**
   * Clear all favorites (Utility)
   * @returns {Promise<void>}
   */
  static async clearFavorites() {
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_FAVORITES], 'readwrite');
      const store = transaction.objectStore(STORE_FAVORITES);
      const request = store.clear();

      request.onsuccess = () => {
        console.log('[IDB] 🗑️ All favorites cleared');
        resolve();
      };

      request.onerror = () => {
        console.error('[IDB] ❌ Error clearing favorites:', request.error);
        reject(request.error);
      };

      transaction.oncomplete = () => db.close();
    });
  }

  /**
   * Get total count of favorites
   * @returns {Promise<number>}
   */
  static async getFavoritesCount() {
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_FAVORITES], 'readonly');
      const store = transaction.objectStore(STORE_FAVORITES);
      const request = store.count();

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        console.error('[IDB] ❌ Error counting favorites:', request.error);
        reject(request.error);
      };

      transaction.oncomplete = () => db.close();
    });
  }
}

export default IDBHelper;
