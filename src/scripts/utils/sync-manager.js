/**
 * Sync Manager untuk melakukan sinkronisasi data offline ke server
 * Advanced (+4 pts) - Offline/Online Data Sync
 */

import IDBHelper from './idb-helper';
import StoryApi from '../data/story-api';

class SyncManager {
  static isOnline() {
    return navigator.onLine;
  }

  /**
   * Cek apakah ada pending queue dan sync jika online
   * @returns {Promise<{success: number, failed: number}>}
   */
  static async syncPendingQueue() {
    if (!this.isOnline()) {
      console.log('[SyncManager] ⚠️ Offline - Skip sync');
      return { success: 0, failed: 0 };
    }

    try {
      const pendingItems = await IDBHelper.getPendingQueue();

      if (pendingItems.length === 0) {
        console.log('[SyncManager] ✅ No pending items to sync');
        return { success: 0, failed: 0 };
      }

      console.log(`[SyncManager] 🔄 Syncing ${pendingItems.length} pending items...`);

      let successCount = 0;
      let failedCount = 0;

      for (const item of pendingItems) {
        try {
          await this.syncQueueItem(item);
          successCount++;
        } catch (error) {
          console.error(`[SyncManager] ❌ Failed to sync item ${item.queueId}:`, error);
          failedCount++;
        }
      }

      console.log(`[SyncManager] ✅ Sync complete: ${successCount} success, ${failedCount} failed`);

      return { success: successCount, failed: failedCount };
    } catch (error) {
      console.error('[SyncManager] ❌ Sync error:', error);
      return { success: 0, failed: 0 };
    }
  }

  /**
   * Sync single queue item ke server
   * @param {Object} queueItem
   * @returns {Promise<void>}
   */
  static async syncQueueItem(queueItem) {
    const { queueId, description, photo, lat, lon } = queueItem;

    try {
      // Update status ke 'syncing'
      await IDBHelper.updateQueueStatus(queueId, 'syncing');

      // Buat FormData untuk upload
      const formData = new FormData();
      formData.append('description', description);
      formData.append('photo', photo);

      if (lat && lon) {
        formData.append('lat', lat);
        formData.append('lon', lon);
      }

      // Upload ke server
      console.log(`[SyncManager] 📤 Uploading queue item ${queueId}...`);
      await StoryApi.createStory(formData);

      // Update status ke 'success' dan hapus dari queue
      await IDBHelper.updateQueueStatus(queueId, 'success');
      await IDBHelper.deleteQueueItem(queueId);

      console.log(`[SyncManager] ✅ Successfully synced item ${queueId}`);
    } catch (error) {
      console.error(`[SyncManager] ❌ Failed to sync item ${queueId}:`, error);

      // Update status ke 'failed'
      await IDBHelper.updateQueueStatus(queueId, 'failed');

      throw error;
    }
  }

  /**
   * Auto-sync saat browser online
   */
  static startAutoSync() {
    // Sync immediately jika online
    if (this.isOnline()) {
      this.syncPendingQueue();
    }

    // Listen untuk online event
    window.addEventListener('online', () => {
      console.log('[SyncManager] 🌐 Back online! Starting sync...');
      this.syncPendingQueue();
    });

    window.addEventListener('offline', () => {
      console.log('[SyncManager] 📵 Offline mode - Queue enabled');
    });

    // Periodic sync setiap 5 menit (jika online)
    setInterval(() => {
      if (this.isOnline()) {
        this.syncPendingQueue();
      }
    }, 5 * 60 * 1000); // 5 minutes

    console.log('[SyncManager] ✅ Auto-sync started');
  }

  /**
   * Get sync status
   * @returns {Promise<Object>}
   */
  static async getSyncStatus() {
    const pendingItems = await IDBHelper.getPendingQueue();
    
    return {
      isOnline: this.isOnline(),
      pendingCount: pendingItems.length,
      pendingItems: pendingItems.map(item => ({
        queueId: item.queueId,
        description: item.description?.substring(0, 50) + '...',
        timestamp: item.timestamp,
        status: item.status,
        retryCount: item.retryCount || 0,
      })),
    };
  }
}

export default SyncManager;
