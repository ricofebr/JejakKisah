import StoryAPI from "../data/story-api";

class AddStoryPresenter {
  /**
   * @param {Object} param0
   * @param {Object} param0.view - View yang mengatur tampilan form
   * @param {Object} [param0.storyApi=StoryAPI] - API Service (bisa diganti untuk testing)
   */
  constructor({ view, storyApi = StoryAPI }) {
    this._view = view;
    this._storyApi = storyApi;
  }

  /**
   * Metode publik yang dipanggil oleh View saat form disubmit.
   * Bertanggung jawab mengirim data ke API, menampilkan status,
   * dan mengatur redirect.
   * @param {FormData} formData - Data form yang sudah divalidasi
   */
  async submitStory(formData) {
    this._view.showLoading(true);

    try {
      // Ambil data dari FormData
      const description = formData.get("description");
      const photo = formData.get("photo");
      const lat = formData.get("lat");
      const lon = formData.get("lon");

      // Validasi dasar
      if (!description || !photo) {
        throw new Error("Deskripsi dan foto wajib diisi.");
      }

      // Panggil API untuk menambahkan story baru
      const response = await this._storyApi.addNewStory({
        description,
        photo,
        lat,
        lon,
      });

      // Cek response API
      if (response?.error) {
        throw new Error(response.message || "Gagal menambahkan story.");
      }

      // Tampilkan pesan sukses
      this._view.showSuccessMessage(
        "Story berhasil ditambahkan! Anda akan diarahkan ke Beranda."
      );

      // Redirect setelah delay kecil
      setTimeout(() => {
        window.location.hash = "#/";
      }, 2000);
    } catch (error) {
      console.error("[AddStoryPresenter] Error:", error);
      const message =
        error.message || "Gagal menambahkan story. Silakan coba lagi.";
      this._view.showErrorMessage(message);
    } finally {
      this._view.showLoading(false);
    }
  }
}

export default AddStoryPresenter;
