import routes from "../routes/routes";
import { getActiveRoute } from "../routes/url-parser";

class App {
  #content;
  #drawerButton;
  #navigationDrawer;

  constructor({ navigationDrawer, drawerButton, content }) {
    this.#content = content;
    this.#drawerButton = drawerButton;
    this.#navigationDrawer = navigationDrawer;

    this._initializeDrawer();
  }

  _initializeDrawer() {
    this.#drawerButton.addEventListener("click", () => {
      this.#navigationDrawer.classList.toggle("open");
    });

    document.body.addEventListener("click", (event) => {
      const isInsideDrawer = this.#navigationDrawer.contains(event.target);
      const isButton = this.#drawerButton.contains(event.target);
      if (!isInsideDrawer && !isButton) {
        this.#navigationDrawer.classList.remove("open");
      }

      this.#navigationDrawer.querySelectorAll("a").forEach((link) => {
        if (link.contains(event.target)) {
          this.#navigationDrawer.classList.remove("open");
        }
      });
    });
  }

  async renderPage() {
    const url = getActiveRoute(); // ambil hash dari URL
    const page = routes[url];

    if (!page) {
      this.#content.innerHTML = `
        <div class="container">
          <h2>404 - Halaman Tidak Ditemukan</h2>
        </div>
      `;
      return;
    }

    this.#content.innerHTML = await page.render();
    await page.afterRender();
  }
}

export default App;
