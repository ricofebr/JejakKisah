import LoginPresenter from "../../../presenter/login-presenter";
import routes from "../../../routes/routes";
import checkUserAuth from "../../../utils/check-user-auth";
import FormValidator from "../../../utils/form-validator"; // Class
import StoryAPI from "../../../data/story-api"; // Path tetap dipertahankan
import Auth from "../../../utils/auth"; // Path tetap dipertahankan

const LoginPage = {
  // Mengecek apakah user sudah login sebelum halaman dirender
  async beforeRender() {
    return checkUserAuth.checkAndRedirectAuth();
  },

  async render() {
    return `
      <div class="auth-page">
        <div class="auth-card">
          <div class="auth-header">
            <div class="auth-icon">🔐</div>
            <h2 class="auth-title">Selamat Datang Kembali!</h2>
            <p class="auth-subtitle">Masuk ke akun JejakKisah Anda</p>
          </div>

          <form id="login-form" class="auth-form" novalidate>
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
              <div class="invalid-feedback" data-for="email"></div>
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
                  placeholder="Masukkan kata sandi Anda" 
                  required 
                  autocomplete="current-password"
                />
                <button type="button" class="toggle-password" id="togglePassword" aria-label="Tampilkan kata sandi">
                  👁️
                </button>
              </div>
              <div class="invalid-feedback" data-for="password"></div>
            </div>

            <button type="submit" id="login-submit" class="btn-auth btn-primary">
              <span class="btn-text">Masuk</span>
              <span class="btn-icon">→</span>
            </button>

            <div id="message-box" class="message-box" hidden></div>
          </form>

          <div class="auth-divider">
            <span>atau</span>
          </div>

          <p class="auth-switch">
            Belum punya akun? 
            <a href="#${routes.REGISTER.url}" class="auth-link">Daftar sekarang</a>
          </p>
        </div>
      </div>
    `;
  },

  async afterRender() {
    const form = document.querySelector("#login-form");
    const messageBox = document.querySelector("#message-box");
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

    // Inisialisasi validator sebagai class instance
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
          if (!validator.validateForm()) {
            return;
          }

          const email = form.querySelector("#email").value;
          const password = form.querySelector("#password").value;
          handler({ email, password });
        });
      },

      showSuccessMessage: (msg) => {
        messageBox.textContent = msg;
        messageBox.className = "message-box success";
        messageBox.hidden = false;

        // Redirect setelah login sukses
        setTimeout(() => {
          window.location.hash = "#/";
        }, 1000);
      },

      showErrorMessage: (msg) => {
        messageBox.textContent = msg;
        messageBox.className = "message-box error";
        messageBox.hidden = false;
      },
    };

    // Inisialisasi Presenter
    new LoginPresenter({ view });

    // Validasi real-time
    form.addEventListener("input", () => {
      const validator = new FormValidator(form);
      validator.validateForm();
    });
  },
};

export default LoginPage;
