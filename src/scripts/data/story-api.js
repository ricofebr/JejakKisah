import CONFIG from "../utils/config";
import Auth from "../utils/auth"; // Diperlukan untuk mengambil token

class StoryAPI {
  /**
   * Metode internal untuk menangani respons fetch (JSON) dan melempar error.
   * Dipanggil secara internal oleh semua metode API.
   * @param {Response} response
   * @returns {Promise<any>}
   */
  static async _handleResponse(response) {
    // 1. Cek kode status HTTP terlebih dahulu
    if (!response.ok) {
      // Coba baca pesan JSON untuk mendapatkan detail error dari server
      try {
        const errorJson = await response.json();
        throw new Error(
          errorJson.message ||
            `Gagal menghubungi API: ${response.status} ${response.statusText}`
        );
      } catch (e) {
        // Jika gagal parse JSON (misal server down atau 404), lempar error HTTP
        throw new Error(
          `Gagal menghubungi API: ${response.status} ${response.statusText}`
        );
      }
    }

    const responseJson = await response.json();

    // 2. Cek properti 'error' dari API (khusus Dicoding API)
    if (responseJson.error) {
      throw new Error(
        responseJson.message ||
          "Terjadi kesalahan saat berkomunikasi dengan server."
      );
    }

    return responseJson; // Mengembalikan seluruh objek respons JSON
  }

  /**
   * Melakukan registrasi pengguna baru.
   * @param {{name: string, email: string, password: string}} userData
   * @returns {Promise<{error: boolean, message: string}>}
   */
  static async register({ name, email, password }) {
    const response = await fetch(`${CONFIG.STORY_API_BASE_URL}/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name, email, password }),
    });

    return StoryAPI._handleResponse(response);
  }

  /**
   * Melakukan login pengguna dan mendapatkan token.
   * @param {{email: string, password: string}} credentials
   * @returns {Promise<{error: boolean, message: string, loginResult: {userId: string, name: string, token: string}}>}
   */
  static async login({ email, password }) {
    const response = await fetch(`${CONFIG.STORY_API_BASE_URL}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    const data = await StoryAPI._handleResponse(response);

    if (data.loginResult && data.loginResult.token) {
      return { token: data.loginResult.token, ...data };
    }

    throw new Error(
      "Login berhasil, tetapi token tidak ditemukan dalam respons."
    );
  }

  // =========================
  // ====== FUNGSI STORY =====
  // =========================

  /**
   * Mendapatkan semua cerita dengan opsional pagination dan filter lokasi.
   * @param {{page?: number, size?: number, location?: 0|1}} params
   * @returns {Promise<{error: boolean, message: string, listStory: Array}>}
   */
  static async getStories({
    page = 1,
    size = 10,
    location = 0, // 0 = semua cerita, 1 = hanya cerita dengan lokasi
  } = {}) {
    const token = Auth.getAuthToken();

    if (!token) {
      throw new Error("Anda harus login untuk melihat cerita.");
    }

    const url = new URL(`${CONFIG.STORY_API_BASE_URL}/stories`);
    url.searchParams.set("page", page);
    url.searchParams.set("size", size);
    url.searchParams.set("location", location);

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return StoryAPI._handleResponse(response);
  }

  /**
   * Mendapatkan detail cerita berdasarkan ID.
   * @param {string} id - ID cerita
   * @returns {Promise<{error: boolean, message: string, story: Object}>}
   */
  static async getStoryDetail(id) {
    const token = Auth.getAuthToken();

    if (!token) {
      throw new Error("Anda harus login untuk melihat detail cerita.");
    }

    const response = await fetch(`${CONFIG.STORY_API_BASE_URL}/stories/${id}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return StoryAPI._handleResponse(response);
  }

  /**
   * Menambahkan cerita baru (memerlukan autentikasi).
   * @param {{description: string, photo: File, lat?: number, lon?: number}} storyData
   * @returns {Promise<{error: boolean, message: string}>}
   */
  static async addNewStory({ description, photo, lat, lon }) {
    const token = Auth.getAuthToken();

    if (!token) {
      throw new Error("Anda harus login untuk menambahkan cerita.");
    }

    const formData = new FormData();
    formData.append("description", description);
    formData.append("photo", photo);
    if (lat !== undefined && lat !== null) formData.append("lat", lat);
    if (lon !== undefined && lon !== null) formData.append("lon", lon);

    const response = await fetch(`${CONFIG.STORY_API_BASE_URL}/stories`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    return StoryAPI._handleResponse(response);
  }

  /**
   * Menambahkan cerita baru tanpa autentikasi (guest).
   * @param {{description: string, photo: File, lat?: number, lon?: number}} storyData
   * @returns {Promise<{error: boolean, message: string}>}
   */
  static async addNewStoryGuest({ description, photo, lat, lon }) {
    const formData = new FormData();
    formData.append("description", description);
    formData.append("photo", photo);
    if (lat !== undefined && lat !== null) formData.append("lat", lat);
    if (lon !== undefined && lon !== null) formData.append("lon", lon);

    const response = await fetch(`${CONFIG.STORY_API_BASE_URL}/stories/guest`, {
      method: "POST",
      body: formData,
    });

    return StoryAPI._handleResponse(response);
  }
}

export default StoryAPI;