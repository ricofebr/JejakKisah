import StoryAPI from "../data/story-api";
import Auth from "../utils/auth";
import routes from "../routes/routes";

class LoginPresenter {
  constructor({ view }) {
    this._view = view;
    this._view.setFormSubmitHandler(this._handleSubmit.bind(this));
  }

  async _handleSubmit(formData) {
    try {
      const { email, password } = formData;

      if (!email || !password) {
        throw new Error("Email dan password harus diisi.");
      }

      const response = await StoryAPI.login({ email, password });
      const { token, loginResult } = response;

      Auth.setAuthToken(token);
      
      // Simpan nama user untuk notification
      if (loginResult && loginResult.name) {
        localStorage.setItem('userName', loginResult.name);
      } else {
        // Fallback: gunakan email sebagai nama
        localStorage.setItem('userName', email.split('@')[0]);
      }

      this._view.showSuccessMessage(
        "Login berhasil! Mengalihkan ke halaman utama..."
      );

      setTimeout(() => {
        window.location.hash = routes.HOME.url;
      }, 1000);
    } catch (error) {
      const errorMessage =
        error.message || "Login gagal. Coba lagi nanti.";
      this._view.showErrorMessage(errorMessage);
      console.error("Login Error:", error);
    }
  }
}

export default LoginPresenter;