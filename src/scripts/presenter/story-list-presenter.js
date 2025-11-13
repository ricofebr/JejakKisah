import StoryAPI from "../data/story-api";
import CONFIG from "../utils/config";

class StoryListPresenter {
  constructor({ view }) {
    this._view = view;
    this._initPresenter();
  }

  /**
   * Inisialisasi presenter dengan memuat daftar cerita.
   */
  async _initPresenter() {
    this._view.showLoading();

    try {
      const stories = await StoryAPI.getAllStories({ location: 1, size: 30 });

      if (!stories || stories.length === 0) {
        throw new Error("Belum ada cerita yang tersedia untuk ditampilkan.");
      }

      this._view.renderStories(stories);
      this._view.renderMap(stories);
    } catch (error) {
      console.error("StoryListPresenter Error:", error);
      const message =
        error.message || "Terjadi kesalahan saat memuat daftar cerita.";
      this._view.showErrorMessage(message);
    } finally {
      this._view.hideLoading();
    }
  }

  /**
   * Menyorot marker peta berdasarkan ID story yang dipilih dari daftar.
   * Memperkuat interaksi antara daftar cerita dan peta.
   * @param {string} storyId
   */
  highlightStory(storyId) {
    if (!storyId) return;
    this._view.highlightMarker(storyId);
  }

  /**
   * Memusatkan peta pada lokasi sebuah cerita.
   * Digunakan ketika pengguna memilih item dari daftar.
   * @param {number} lat
   * @param {number} lon
   */
  focusMapOnStory(lat, lon) {
    if (!lat || !lon) return;
    this._view.setMapView(lat, lon, CONFIG.DEFAULT_MAP_ZOOM + 1);
  }
}

export default StoryListPresenter;
