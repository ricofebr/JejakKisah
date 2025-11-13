import RegisterPresenter from "../../../presenter/register-presenter";
import StoryAPI from "../../../data/story-api"; // Dipertahankan sesuai versi a
import Auth from "../../../utils/auth"; // Dipertahankan sesuai versi a
import routes from "../../../routes/routes";
import checkUserAuth from "../../../utils/check-user-auth";
import FormValidator from "../../../utils/form-validator"; // Class

const RegisterPage = {
  // Mengecek apakah pengguna sudah login sebelum halaman dirender
  async beforeRender() {
    return checkUserAuth.checkAndRedirectAuth();
  },

  async render() {
    return `
      <div class="auth-page">
        <div class="auth-card">
          <div class="auth-header">
            <div class="auth-icon">📝</div>
            <h2 class="auth-title">Bergabung dengan JejakKisah</h2>
            <p class="auth-subtitle">Buat akun baru untuk mulai berbagi cerita Anda</p>
          </div>

          <form id="registerForm" class="auth-form" novalidate>
            <div class="form-group">
              <label for="name">
                <span class="label-icon">👤</span>
                <span>Nama Lengkap</span>
              </label>
              <input 
                type="text" 
                id="name" 
                placeholder="Masukkan nama lengkap Anda" 
                required 
                autocomplete="name"
              />
              <span class="invalid-feedback" id="name-error" data-for="name"></span>
            </div>

            <div class="form-group">
              <label for="email">
                <span class="label-icon">📧</span>
                <span>Alamat Email</span>
              </label>
              <input 
                type="email" 
                id="email" 
                placeholder="nama@email.com" 
                required 
                autocomplete="email"
              />
              <span class="invalid-feedback" id="email-error" data-for="email"></span>
            </div>

            <div class="form-group">
              <label for="password">
                <span class="label-icon">🔒</span>
                <span>Kata Sandi</span>
              </label>
              <div class="password-input-wrapper">
                <input 
                  type="password" 
                  id="password" 
                  placeholder="Minimal 8 karakter" 
                  minlength="8" 
                  required 
                  autocomplete="new-password"
                />
                <button type="button" class="toggle-password" id="togglePassword" aria-label="Tampilkan kata sandi">
                  👁️
                </button>
              </div>
              <span class="invalid-feedback" id="password-error" data-for="password"></span>
              <small class="form-hint">Password harus minimal 8 karakter</small>
            </div>

            <button type="submit" class="btn-auth btn-primary" id="registerSubmit">
              <span class="btn-text">Daftar Sekarang</span>
              <span class="btn-icon">→</span>
            </button>

            <div id="loadingIndicator" class="loading-indicator" hidden>
              <div class="spinner"></div>
              <span>Memproses pendaftaran...</span>
            </div>
            <div id="statusMessage" class="message-box" hidden></div>
          </form>

          <div class="auth-divider">
            <span>atau</span>
          </div>

          <p class="auth-switch">
            Sudah punya akun? 
            <a href="${routes.LOGIN.url}" class="auth-link">Masuk di sini</a>
          </p>
        </div>
      </div>
    `;
  },

  async afterRender() {
    const form = document.querySelector("#registerForm");
    const loadingIndicator = document.querySelector("#loadingIndicator");
    const statusMessage = document.querySelector("#statusMessage");
    const togglePassword = document.querySelector("#togglePassword");
    const passwordInput = document.querySelector("#password");

    // Toggle password visibility
    if (togglePassword && passwordInput) {
      togglePassword.addEventListener("click", () => {
        const type = passwordInput.getAttribute("type") === "password" ? "text" : "password";
        passwordInput.setAttribute("type", type);
        togglePassword.textContent = type === "password" ? "👁️" : "🙈";
      });
    }

    // Inisialisasi validator real-time (class instance)
    new FormValidator(form);

    // View Interface untuk Presenter
    const view = {
      validateForm: () => {
        const validator = new FormValidator(form);
        return validator.validateForm();
      },

      setFormSubmitHandler: (handler) => {
        form.addEventListener("submit", (e) => {
          e.preventDefault();

          const validator = new FormValidator(form);
          if (!validator.validateForm()) return;

          const formData = {
            name: form.querySelector("#name").value.trim(),
            email: form.querySelector("#email").value.trim(),
            password: form.querySelector("#password").value,
          };
          handler(formData);
        });
      },

      showLoading: () => {
        loadingIndicator.hidden = false;
        statusMessage.hidden = true;
      },

      hideLoading: () => {
        loadingIndicator.hidden = true;
      },

      showSuccessMessage: (msg) => {
        statusMessage.textContent = msg;
        statusMessage.className = "message-box success";
        statusMessage.hidden = false;

        // Redirect otomatis setelah sukses
        setTimeout(() => {
          window.location.hash = "#/login";
        }, 1200);
      },

      showErrorMessage: (msg) => {
        statusMessage.textContent = msg;
        statusMessage.className = "message-box error";
        statusMessage.hidden = false;
      },
    };

    // Inisialisasi Presenter
    new RegisterPresenter({ view });
  },
};

export default RegisterPage;
