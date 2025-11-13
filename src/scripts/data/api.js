import CONFIG from "../utils/config";

class API {
  /**
   * Metode internal untuk menangani respons fetch dan error handling
   * @param {Response} response
   * @returns {Promise<any>}
   */
  static async _handleResponse(response) {
    // Cek status HTTP terlebih dahulu
    if (!response.ok) {
      try {
        const errorJson = await response.json();
        throw new Error(
          errorJson.message ||
            `Request failed: ${response.status} ${response.statusText}`
        );
      } catch (e) {
        if (e.message.includes("Request failed")) {
          throw e;
        }
        throw new Error(
          `Request failed: ${response.status} ${response.statusText}`
        );
      }
    }

    const responseJson = await response.json();

    // Cek properti 'error' dari API response
    if (responseJson.error) {
      throw new Error(
        responseJson.message || "An error occurred while communicating with the server."
      );
    }

    return responseJson;
  }

  /**
   * Register user baru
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

    return API._handleResponse(response);
  }

  /**
   * Login user dan mendapatkan token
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

    const data = await API._handleResponse(response);

    // Validasi bahwa token ada di response
    if (data.loginResult && data.loginResult.token) {
      return data;
    }

    throw new Error("Login successful but token not found in response.");
  }
}

export default API;
