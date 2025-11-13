// File: src/scripts/presenter/home-presenter.js
import IDBHelper from '../utils/idb-helper';

class HomePresenter {
  /**
   * Konstruktor HomePresenter.
   * Menerima View (HomePage) dan API (StoryAPI) melalui dependency injection.
   * @param {{view: Object, api: Object}} dependencies 
   */
  constructor({ view, api }) {
    this._view = view;
    this._api = api;
    this._stories = [];

    // Beri tahu View siapa Presenternya (agar event listener dapat memanggil metode presenter)
    this._view.setPresenter(this);

    // Muat data cerita saat inisialisasi
    this._loadStories();
  }
  async _loadStories() {
    try {
      const response = await this._api.getStories({
        page: 1,
        size: 30,
        location: 1, 
      });

      // Ambil data dengan aman
      const storyList = response.listStory || [];

      this._stories = storyList;

      // Minta View untuk menampilkan data dan peta
      this._view.renderStories(this._stories);
      this._view.renderMap(this._stories);
    } catch (error) {
      console.error("[HomePresenter] Gagal memuat cerita:", error);

      const message =
        error.message || "Terjadi kesalahan koneksi atau server.";
      this._view.showErrorMessage(
        `⚠️ Gagal memuat cerita: ${message}. Pastikan koneksi Anda stabil.`
      );
    }
  }

  /**
   * Menyorot story di daftar dan membuka popup pada peta.
   * Dipanggil oleh View saat pengguna mengklik item story.
   * @param {string} storyId ID cerita yang akan disorot.
   */
  highlightStory(storyId) {
    this._view.highlightStory(storyId);
  }

  /**
   * Memusatkan peta pada koordinat cerita tertentu.
   * Dipanggil oleh View saat pengguna memilih item dengan lokasi.
   * @param {number} lat - Latitude lokasi
   * @param {number} lon - Longitude lokasi
   */
  centerMapToStory(lat, lon) {
    this._view.setMapView(lat, lon, 15);
  }

  /**
   * Mengambil hanya cerita yang memiliki koordinat lokasi (untuk peta).
   * @returns {Array<Object>} Daftar cerita dengan lat dan lon
   */
  getStoriesWithLocation() {
    return this._stories.filter((story) => story.lat && story.lon);
  }

  /**
   * Toggle bookmark status untuk story tertentu
   * @param {string} storyId 
   * @returns {Promise<boolean>} true jika berhasil ditambahkan, false jika dihapus
   */
  async toggleBookmark(storyId) {
    try {
      const isFavorited = await IDBHelper.isFavorite(storyId);
      
      if (isFavorited) {
        // Hapus dari favorites
        await IDBHelper.deleteFavorite(storyId);
        console.log('[HomePresenter] Story removed from bookmarks:', storyId);
        return false;
      } else {
        // Tambah ke favorites
        const story = this._stories.find(s => s.id === storyId);
        if (story) {
          await IDBHelper.addFavorite(story);
          console.log('[HomePresenter] Story added to bookmarks:', storyId);
          return true;
        } else {
          throw new Error('Story not found');
        }
      }
    } catch (error) {
      console.error('[HomePresenter] Error toggling bookmark:', error);
      throw error;
    }
  }

  /**
   * @param {string} storyId 
   * @returns {Promise<boolean>}
   */
  async isBookmarked(storyId) {
    try {
      return await IDBHelper.isFavorite(storyId);
    } catch (error) {
      console.error('[HomePresenter] Error checking bookmark:', error);
      return false;
    }
  }

  /**
   * Ambil semua stories yang di-bookmark
   * @returns {Promise<Array>}
   */
  async getBookmarkedStories() {
    try {
      return await IDBHelper.getAllFavorites();
    } catch (error) {
      console.error('[HomePresenter] Error getting bookmarks:', error);
      return [];
    }
  }
}

export default HomePresenter;
