import HomePage from "../pages/home/home-page";
import AddStoryPage from "../pages/add-story/add-story-page";
import LoginPage from "../pages/auth/login/login-page";
import RegisterPage from "../pages/auth/register/register-page";
import AboutPage from "../pages/about/about-page";
import FavoritesPage from "../pages/favorites/favorites-page";

/**
 * Struktur routes mengikuti kebutuhan App:
 * - Tiap entri punya: url, page, (opsional) authRequired
 * - Ada konstanta: HOME, LOGIN, REGISTER, ADD_STORY, ABOUT, FAVORITES, DEFAULT
 * - App.js mencari route dengan mencocokkan url, lalu menjalankan route.page.render()
 */
const routes = {
  HOME: {
    url: "/",
    page: HomePage,
    authRequired: false,
  },
  ADD_STORY: {
    url: "/add-story",
    page: AddStoryPage,
    authRequired: true, // biasanya menambah story butuh login
  },
  FAVORITES: {
    url: "/favorites",
    page: FavoritesPage,
    authRequired: true,
  },
  LOGIN: {
    url: "/login",
    page: LoginPage,
    authRequired: false,
  },
  REGISTER: {
    url: "/register",
    page: RegisterPage,
    authRequired: false,
  },
  ABOUT: {
    url: "/about",
    page: AboutPage,
    authRequired: false,
  },

  // Fallback ketika route tidak ditemukan
  DEFAULT: {
    url: "/",
    page: HomePage,
    authRequired: false,
  },
};

export default routes;
