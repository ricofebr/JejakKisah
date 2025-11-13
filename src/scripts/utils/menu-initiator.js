/**
 * Utility untuk menginisialisasi interaksi menu navigasi (drawer).
 * Digunakan di layout utama aplikasi.
 */
const MenuInitiator = {
  /**
   * Mengaktifkan event listener untuk tombol dan konten.
   * @param {{button: HTMLElement, drawer: HTMLElement, content: HTMLElement}} param0
   */
  init({ button, drawer, content }) {
    if (!button || !drawer || !content) {
      console.warn("[MenuInitiator] Elemen menu tidak lengkap.");
      return;
    }

    // Get backdrop element
    this._backdrop = document.getElementById("drawer-backdrop");

    // Toggle drawer dengan tombol hamburger
    button.addEventListener("click", (e) => this._toggleDrawer(e, drawer));

    // Close drawer ketika klik backdrop
    if (this._backdrop) {
      this._backdrop.addEventListener("click", () => this._closeDrawer(null, drawer));
    }

    // Close drawer ketika klik di luar (fallback)
    content.addEventListener("click", (e) => this._closeDrawer(e, drawer));

    // Close drawer ketika klik link di dalam drawer
    drawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => this._closeDrawer(null, drawer));
    });

    // Close drawer dengan tombol X
    const closeButton = drawer.querySelector("#close-drawer");
    if (closeButton) {
      closeButton.addEventListener("click", (e) => {
        e.stopPropagation();
        this._closeDrawer(null, drawer);
      });
    }

    // Close drawer dengan ESC key
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && drawer.classList.contains("open")) {
        this._closeDrawer(null, drawer);
      }
    });
  },

  _toggleDrawer(e, drawer) {
    e.stopPropagation();
    drawer.classList.toggle("open");
    
    // Toggle backdrop
    if (this._backdrop) {
      this._backdrop.classList.toggle("active");
    }
    
    // Prevent body scroll when drawer is open
    if (drawer.classList.contains("open")) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
  },

  _closeDrawer(e, drawer) {
    if (e) e.stopPropagation();
    drawer.classList.remove("open");
    
    // Hide backdrop
    if (this._backdrop) {
      this._backdrop.classList.remove("active");
    }
    
    // Restore body scroll
    document.body.style.overflow = "";
  },
};

export default MenuInitiator;
