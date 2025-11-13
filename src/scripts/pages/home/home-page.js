import HomePresenter from "../../presenter/home-presenter";
import StoryAPI from "../../data/story-api";
import checkUserAuth from "../../utils/check-user-auth";
import NotificationHelper from "../../utils/notification-helper";
import SyncManager from "../../utils/sync-manager";
import L from "leaflet";
import CONFIG from "../../utils/config";

// Konfigurasi Leaflet agar ikon marker dimuat dengan benar oleh Webpack
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

const HomePage = {
  // Pastikan pengguna sudah login sebelum merender halaman
  async beforeRender() {
    return checkUserAuth.checkAndRedirectGuest();
  },

  async render() {
    // Get sync status
    const syncStatus = await SyncManager.getSyncStatus();
    const showSyncBanner = syncStatus.pendingCount > 0;
    
    return `
      <section class="page-section container home-section">
        <div class="page-header-container">
          <h2 class="page-title">Beranda Story</h2>
          <div class="header-actions">
            <button id="notificationToggle" class="btn-notification" aria-label="Toggle Notifikasi">
              <span class="notification-icon">🔔</span>
              <span class="notification-text">Aktifkan Notifikasi</span>
            </button>
            <a href="#/add-story" id="addStoryButton" class="btn-primary" aria-label="Tambah Story Baru">
              ➕ Tambah Story
            </a>
          </div>
        </div>

        ${showSyncBanner ? `
          <div id="sync-banner" class="sync-banner ${syncStatus.isOnline ? 'syncing' : 'offline'}">
            <div class="sync-content">
              <span class="sync-icon">${syncStatus.isOnline ? '🔄' : '📵'}</span>
              <div class="sync-text">
                <strong>${syncStatus.isOnline ? 'Sinkronisasi...' : 'Mode Offline'}</strong>
                <p>${syncStatus.pendingCount} cerita menunggu untuk dikirim${syncStatus.isOnline ? ' (sedang mengirim...)' : ' saat Anda online kembali'}</p>
              </div>
            </div>
            ${syncStatus.isOnline ? `
              <button id="syncNowButton" class="btn-sync">⚡ Sync Sekarang</button>
            ` : ''}
          </div>
        ` : ''}

        <div id="error-message" class="error-message" hidden></div>

        <!-- Peta Lokasi (Full Width) -->
        <div class="story-map-section">
          <h3>Peta Lokasi Story</h3>
          <div id="map" class="map-container" tabindex="0" role="region" aria-label="Peta lokasi cerita"></div>
        </div>

        <!-- Daftar Story (Grid Layout) -->
        <div class="story-list-section">
          <h3>Daftar Story</h3>
          <ul id="story-list" class="story-list" role="list"></ul>
        </div>
      </section>
    `;
  },

  async afterRender() {
    this._cacheElements();

    // Inisialisasi Presenter
    this._presenter = new HomePresenter({
      view: this,
      api: StoryAPI,
    });

    this._setupNotificationToggle();
    this._setupSyncManager();
  },

  // --- Caching Elemen DOM ---
  _cacheElements() {
    this._errorMessage = document.getElementById("error-message");
    this._storyListElement = document.getElementById("story-list");
    this._mapElement = document.getElementById("map");
    this._notificationToggle = document.getElementById("notificationToggle");
    this._map = null;
    this._markers = [];
  },

  setPresenter(presenter) {
    this._presenter = presenter;
  },

  // --- View Interface ---
  showErrorMessage(message) {
    this._errorMessage.textContent = message;
    this._errorMessage.hidden = false;
  },

  // Render daftar cerita
  async renderStories(stories) {
    this._storyListElement.innerHTML = "";

    if (stories.length === 0) {
      this._storyListElement.innerHTML = `<li class="text-center">Belum ada cerita yang tersedia.</li>`;
      if (this._map) this._map.remove();
      return;
    }

    // Cek bookmark status untuk setiap story
    const bookmarkStatuses = await Promise.all(
      stories.map(story => this._presenter.isBookmarked(story.id))
    );

    stories.forEach((story, index) => {
      const storyItem = document.createElement("li");
      storyItem.className = "story-item";
      storyItem.setAttribute("tabindex", "0");
      storyItem.setAttribute("data-id", story.id);

      const isBookmarked = bookmarkStatuses[index];

      // Event klik dan keyboard
      storyItem.addEventListener("click", (e) => {
        // Jangan trigger jika klik pada bookmark button
        if (e.target.closest('.bookmark-btn')) return;
        
        if (story.lat && story.lon) {
          this._presenter.highlightStory(story.id);
          this._presenter.centerMapToStory(story.lat, story.lon);
        }
      });
      storyItem.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          storyItem.click();
        }
      });

      const photoAltText = `Foto yang diunggah oleh ${story.name} dengan deskripsi: ${story.description.substring(0, 50)}...`;

      storyItem.innerHTML = `
        <article class="story-card" role="button" tabindex="0">
          <img src="${story.photoUrl}" alt="${photoAltText}" class="story-img" loading="lazy">
          <div class="story-content">
            <h4 class="story-name">${story.name}</h4>
            <p class="story-description">${story.description.substring(0, 100)}...</p>
            <time class="story-date" datetime="${story.createdAt}">${new Date(story.createdAt).toLocaleDateString()}</time>
            <div class="story-actions">
              ${
                story.lat && story.lon
                  ? '<span class="story-location">🌍 Lokasi Tersedia</span>'
                  : '<span class="story-location no-location">📍 Tanpa Lokasi</span>'
              }
              <button class="save-story-btn ${isBookmarked ? 'saved' : ''}" 
                      data-story-id="${story.id}" 
                      aria-label="${isBookmarked ? 'Hapus dari bookmark' : 'Simpan story'}"
                      title="${isBookmarked ? 'Hapus dari bookmark' : 'Simpan story'}">
                <span class="btn-icon">${isBookmarked ? '❤️' : '🤍'}</span>
                <span class="btn-text">${isBookmarked ? 'Tersimpan' : 'Simpan Story'}</span>
              </button>
            </div>
          </div>
        </article>
      `;

      this._storyListElement.appendChild(storyItem);

      // Add bookmark button event listener
      const bookmarkBtn = storyItem.querySelector('.save-story-btn');
      bookmarkBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        await this._handleBookmarkToggle(story.id, bookmarkBtn);
      });
    });
  },

  // --- Render dan kontrol peta ---
  renderMap(stories) {
    if (this._map) {
      this._map.remove();
    }

    this._map = L.map(this._mapElement).setView(
      [CONFIG.DEFAULT_MAP_LATITUDE, CONFIG.DEFAULT_MAP_LONGITUDE],
      CONFIG.DEFAULT_MAP_ZOOM
    );
    
    // Tambahkan OpenStreetMap layer
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(this._map);

    // Tambahkan marker
    this._markers = stories
      .filter((story) => story.lat && story.lon)
      .map((story) => {
        const marker = L.marker([story.lat, story.lon], { id: story.id })
          .bindPopup(`
            <strong>${story.name}</strong><br>
            ${story.description.substring(0, 50)}...
            <br>
            <img src="${story.photoUrl}" alt="Gambar Story ${story.name}" style="width: 100px; height: auto;">
          `);

        marker.on("click", () => {
          this._presenter.highlightStory(story.id);
        });

        return marker;
      });

    const markerGroup = L.featureGroup(this._markers);
    markerGroup.addTo(this._map);

    if (this._markers.length > 0) {
      this._map.fitBounds(markerGroup.getBounds());
    }
  },

  highlightStory(storyId) {
    // Highlight list item
    document.querySelectorAll(".story-item").forEach((item) => {
      item.classList.remove("highlighted");
      if (item.dataset.id === storyId) {
        item.classList.add("highlighted");
        item.focus();
      }
    });

    // Buka popup marker
    this._markers.forEach((marker) => {
      if (marker.options.id === storyId) {
        marker.openPopup();
      } else {
        marker.closePopup();
      }
    });
  },

  setMapView(lat, lon, zoom) {
    if (this._map) {
      this._map.setView([lat, lon], zoom);
    }
  },

  // --- Notification Toggle Setup ---
  async _setupNotificationToggle() {
    if (!NotificationHelper.isSupported()) {
      // Hide notification button if not supported
      if (this._notificationToggle) {
        this._notificationToggle.style.display = 'none';
      }
      return;
    }

    // Update button state based on current subscription
    await this._updateNotificationButton();

    // Add click event listener
    if (this._notificationToggle) {
      this._notificationToggle.addEventListener('click', async () => {
        await this._handleNotificationToggle();
      });
    }
  },

  async _updateNotificationButton() {
    if (!this._notificationToggle) return;

    const isSubscribed = await NotificationHelper.isSubscribed();
    const icon = this._notificationToggle.querySelector('.notification-icon');
    const text = this._notificationToggle.querySelector('.notification-text');

    if (isSubscribed) {
      this._notificationToggle.classList.add('active');
      if (icon) icon.textContent = '🔔';
      if (text) text.textContent = 'Notifikasi Aktif';
    } else {
      this._notificationToggle.classList.remove('active');
      if (icon) icon.textContent = '🔕';
      if (text) text.textContent = 'Aktifkan Notifikasi';
    }
  },

  async _handleNotificationToggle() {
    if (!this._notificationToggle) return;

    try {
      const isSubscribed = await NotificationHelper.isSubscribed();

      if (isSubscribed) {
        // Unsubscribe
        this._notificationToggle.disabled = true;
        await NotificationHelper.unsubscribeFromPush();
        await this._updateNotificationButton();
        this._showNotificationMessage('Notifikasi berhasil dinonaktifkan', 'success');
      } else {
        // Subscribe
        this._notificationToggle.disabled = true;
        await NotificationHelper.subscribeToPush();
        await this._updateNotificationButton();
        this._showNotificationMessage('Notifikasi berhasil diaktifkan! Anda akan menerima notifikasi saat ada story baru.', 'success');
      }
    } catch (error) {
      console.error('[HomePage] Notification toggle error:', error);
      this._showNotificationMessage(
        error.message || 'Gagal mengubah pengaturan notifikasi',
        'error'
      );
    } finally {
      if (this._notificationToggle) {
        this._notificationToggle.disabled = false;
      }
    }
  },

  _showNotificationMessage(message, type = 'info') {
    // Create temporary message element
    const messageEl = document.createElement('div');
    messageEl.className = `notification-toast ${type}`;
    messageEl.textContent = message;
    messageEl.style.cssText = `
      position: fixed;
      top: 80px;
      right: 20px;
      padding: 1rem 1.5rem;
      background: ${type === 'success' ? '#10b981' : '#ef4444'};
      color: white;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      z-index: 10000;
      animation: slideInRight 0.3s ease-out;
      max-width: 300px;
    `;

    document.body.appendChild(messageEl);

    // Remove after 5 seconds
    setTimeout(() => {
      messageEl.style.animation = 'slideOutRight 0.3s ease-out';
      setTimeout(() => {
        messageEl.remove();
      }, 300);
    }, 5000);
  },

  // --- Sync Manager Setup ---
  _setupSyncManager() {
    // Start auto-sync
    SyncManager.startAutoSync();

    // Setup sync now button if exists
    const syncNowButton = document.getElementById('syncNowButton');
    if (syncNowButton) {
      syncNowButton.addEventListener('click', async () => {
        syncNowButton.disabled = true;
        syncNowButton.textContent = '⏳ Mengirim...';

        try {
          const result = await SyncManager.syncPendingQueue();
          
          if (result.success > 0) {
            this._showNotificationMessage(
              `✅ ${result.success} cerita berhasil dikirim!`,
              'success'
            );
            
            // Refresh page to update UI
            setTimeout(() => {
              window.location.reload();
            }, 1500);
          } else if (result.failed > 0) {
            this._showNotificationMessage(
              `❌ Gagal mengirim ${result.failed} cerita`,
              'error'
            );
            syncNowButton.disabled = false;
            syncNowButton.textContent = '⚡ Sync Sekarang';
          }
        } catch (error) {
          console.error('[HomePage] Sync error:', error);
          this._showNotificationMessage('❌ Gagal melakukan sinkronisasi', 'error');
          syncNowButton.disabled = false;
          syncNowButton.textContent = '⚡ Sync Sekarang';
        }
      });
    }

    // Listen for online/offline events to update banner
    window.addEventListener('online', () => {
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    });

    window.addEventListener('offline', () => {
      this._showNotificationMessage('📵 Mode Offline - Cerita baru akan disimpan lokal', 'info');
    });
  },

  // --- Bookmark Toggle Handler ---
  async _handleBookmarkToggle(storyId, buttonElement) {
    try {
      // Disable button to prevent double clicks
      buttonElement.disabled = true;

      // Toggle bookmark
      const isAdded = await this._presenter.toggleBookmark(storyId);

      // Update button UI
      const icon = buttonElement.querySelector('.btn-icon');
      const text = buttonElement.querySelector('.btn-text');
      
      if (isAdded) {
        buttonElement.classList.add('saved');
        icon.textContent = '❤️';
        text.textContent = 'Tersimpan';
        buttonElement.setAttribute('aria-label', 'Hapus dari bookmark');
        buttonElement.setAttribute('title', 'Hapus dari bookmark');
        this._showNotificationMessage('✅ Cerita berhasil disimpan ke bookmark', 'success');
      } else {
        buttonElement.classList.remove('saved');
        icon.textContent = '🤍';
        text.textContent = 'Simpan Story';
        buttonElement.setAttribute('aria-label', 'Simpan story');
        buttonElement.setAttribute('title', 'Simpan story');
        this._showNotificationMessage('🗑️ Cerita dihapus dari bookmark', 'info');
      }

      // Re-enable button
      buttonElement.disabled = false;
    } catch (error) {
      console.error('[HomePage] Bookmark toggle error:', error);
      this._showNotificationMessage('❌ Gagal menyimpan bookmark', 'error');
      buttonElement.disabled = false;
    }
  },
};

export default HomePage;
