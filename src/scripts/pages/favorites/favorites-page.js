import IDBHelper from "../../utils/idb-helper";
import checkUserAuth from "../../utils/check-user-auth";
import L from "leaflet";
import CONFIG from "../../utils/config";

// Konfigurasi Leaflet agar ikon marker dimuat dengan benar oleh Webpack
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

const FavoritesPage = {
  async beforeRender() {
    return checkUserAuth.checkAndRedirectGuest();
  },

  async render() {
    return `
      <section class="page-section container favorites-section">
        <div class="page-header-container">
          <h2 class="page-title">📚 Cerita Tersimpan (Bookmarks)</h2>
          <div class="header-actions">
            <button id="sortBookmarks" class="btn-secondary" aria-label="Urutkan Bookmarks">
              🔄 Urutkan
            </button>
            <button id="clearAllBookmarks" class="btn-danger" aria-label="Hapus Semua Bookmarks">
               Hapus Semua
            </button>
          </div>
        </div>

        <div id="error-message" class="error-message" hidden></div>

        <div class="favorites-stats">
          <div class="stat-item">
            <span class="stat-icon">❤️</span>
            <div class="stat-content">
              <span class="stat-value" id="totalBookmarks">0</span>
              <span class="stat-label">Cerita Tersimpan</span>
            </div>
          </div>
          <div class="stat-item">
            <span class="stat-icon">🌍</span>
            <div class="stat-content">
              <span class="stat-value" id="totalWithLocation">0</span>
              <span class="stat-label">Dengan Lokasi</span>
            </div>
          </div>
        </div>

        <!-- Search & Filter -->
        <div class="filter-section">
          <input 
            type="text" 
            id="searchBookmarks" 
            class="search-input" 
            placeholder="🔍 Cari cerita tersimpan..."
            aria-label="Cari bookmarks"
          />
          <select id="filterLocation" class="filter-select" aria-label="Filter berdasarkan lokasi">
            <option value="all">Semua Cerita</option>
            <option value="with-location">Dengan Lokasi</option>
            <option value="without-location">Tanpa Lokasi</option>
          </select>
        </div>

        <!-- Peta Lokasi untuk Bookmarks dengan Lokasi -->
        <div id="bookmarksMapSection" class="story-map-section" style="display: none;">
          <h3>Peta Lokasi Cerita Tersimpan</h3>
          <div id="bookmarksMap" class="map-container" tabindex="0" role="region" aria-label="Peta lokasi cerita tersimpan"></div>
        </div>

        <!-- Daftar Bookmarks -->
        <div class="story-list-section">
          <h3>Daftar Cerita Tersimpan</h3>
          <ul id="bookmarks-list" class="story-list" role="list"></ul>
        </div>
      </section>
    `;
  },

  async afterRender() {
    this._cacheElements();
    this._currentSort = 'newest'; // newest, oldest, name
    this._currentFilter = 'all'; // all, with-location, without-location
    this._searchQuery = '';
    
    await this._loadBookmarks();
    this._setupEventListeners();
  },

  _cacheElements() {
    this._errorMessage = document.getElementById("error-message");
    this._bookmarksListElement = document.getElementById("bookmarks-list");
    this._mapElement = document.getElementById("bookmarksMap");
    this._mapSection = document.getElementById("bookmarksMapSection");
    this._totalBookmarksElement = document.getElementById("totalBookmarks");
    this._totalWithLocationElement = document.getElementById("totalWithLocation");
    this._searchInput = document.getElementById("searchBookmarks");
    this._filterSelect = document.getElementById("filterLocation");
    this._sortButton = document.getElementById("sortBookmarks");
    this._clearAllButton = document.getElementById("clearAllBookmarks");
    this._map = null;
    this._markers = [];
    this._allBookmarks = [];
  },

  async _loadBookmarks() {
    try {
      // Ambil semua bookmarks dari IndexedDB
      this._allBookmarks = await IDBHelper.getAllFavorites();
      
      // Apply filter, search, and sort
      await this._applyFiltersAndRender();
      
    } catch (error) {
      console.error('[FavoritesPage] Error loading bookmarks:', error);
      this._showErrorMessage('❌ Gagal memuat cerita tersimpan');
    }
  },

  async _applyFiltersAndRender() {
    let filteredBookmarks = [...this._allBookmarks];

    // Apply search filter
    if (this._searchQuery) {
      filteredBookmarks = filteredBookmarks.filter(story => 
        story.name?.toLowerCase().includes(this._searchQuery.toLowerCase()) ||
        story.description?.toLowerCase().includes(this._searchQuery.toLowerCase())
      );
    }

    // Apply location filter
    if (this._currentFilter === 'with-location') {
      filteredBookmarks = filteredBookmarks.filter(story => story.lat && story.lon);
    } else if (this._currentFilter === 'without-location') {
      filteredBookmarks = filteredBookmarks.filter(story => !story.lat || !story.lon);
    }

    // Apply sorting
    switch (this._currentSort) {
      case 'newest':
        filteredBookmarks.sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt));
        break;
      case 'oldest':
        filteredBookmarks.sort((a, b) => new Date(a.savedAt) - new Date(b.savedAt));
        break;
      case 'name':
        filteredBookmarks.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        break;
    }

    // Update stats
    this._updateStats(filteredBookmarks);

    // Render list
    this._renderBookmarksList(filteredBookmarks);

    // Render map if there are stories with location
    const storiesWithLocation = filteredBookmarks.filter(story => story.lat && story.lon);
    if (storiesWithLocation.length > 0) {
      this._mapSection.style.display = 'block';
      this._renderMap(storiesWithLocation);
    } else {
      this._mapSection.style.display = 'none';
      if (this._map) {
        this._map.remove();
        this._map = null;
      }
    }
  },

  _updateStats(bookmarks) {
    const total = bookmarks.length;
    const withLocation = bookmarks.filter(story => story.lat && story.lon).length;
    
    this._totalBookmarksElement.textContent = total;
    this._totalWithLocationElement.textContent = withLocation;
  },

  _renderBookmarksList(bookmarks) {
    this._bookmarksListElement.innerHTML = "";

    if (bookmarks.length === 0) {
      this._bookmarksListElement.innerHTML = `
        <li class="empty-state">
          <div class="empty-icon">📚</div>
          <h3>Belum Ada Cerita Tersimpan</h3>
          <p>Mulai simpan cerita favorit Anda dengan menekan tombol ❤️ pada halaman beranda</p>
          <a href="#/" class="btn-primary">Ke Halaman Beranda</a>
        </li>
      `;
      return;
    }

    bookmarks.forEach((story) => {
      const storyItem = document.createElement("li");
      storyItem.className = "story-item bookmark-item";
      storyItem.setAttribute("data-id", story.id);

      const photoAltText = `Foto yang diunggah oleh ${story.name}`;
      const savedDate = new Date(story.savedAt);
      const createdDate = new Date(story.createdAt);

      storyItem.innerHTML = `
        <article class="story-card">
          <img src="${story.photoUrl}" alt="${photoAltText}" class="story-img" loading="lazy">
          <div class="story-content">
            <h4 class="story-name">${story.name}</h4>
            <p class="story-description">${story.description}</p>
            <div class="story-meta">
              <time class="story-date" datetime="${story.createdAt}" title="Dibuat pada">
                📅 ${createdDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
              </time>
              <time class="story-saved-date" datetime="${story.savedAt}" title="Disimpan pada">
                💾 ${savedDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
              </time>
            </div>
            <div class="story-actions">
              ${
                story.lat && story.lon
                  ? `<button class="location-btn" data-lat="${story.lat}" data-lon="${story.lon}" title="Lihat di peta">
                      🌍 Lokasi Tersedia
                     </button>`
                  : '<span class="no-location">📍 Tanpa Lokasi</span>'
              }
              <button class="delete-story-btn" 
                      data-story-id="${story.id}" 
                      aria-label="Hapus dari bookmark"
                      title="Hapus story dari bookmark">
                <span class="btn-icon">🗑️</span>
                <span class="btn-text">Hapus Story</span>
              </button>
            </div>
          </div>
        </article>
      `;

      this._bookmarksListElement.appendChild(storyItem);

      // Add event listeners
      const deleteBtn = storyItem.querySelector('.delete-story-btn');
      deleteBtn.addEventListener('click', async () => {
        await this._handleRemoveBookmark(story.id);
      });

      const locationBtn = storyItem.querySelector('.location-btn');
      if (locationBtn) {
        locationBtn.addEventListener('click', () => {
          const lat = parseFloat(locationBtn.dataset.lat);
          const lon = parseFloat(locationBtn.dataset.lon);
          this._centerMapToLocation(lat, lon);
        });
      }
    });
  },

  _renderMap(stories) {
    if (this._map) {
      this._map.remove();
    }

    this._map = L.map(this._mapElement).setView(
      [CONFIG.DEFAULT_MAP_LATITUDE, CONFIG.DEFAULT_MAP_LONGITUDE],
      CONFIG.DEFAULT_MAP_ZOOM
    );
    
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(this._map);

    this._markers = stories.map((story) => {
      const marker = L.marker([story.lat, story.lon])
        .bindPopup(`
          <div class="map-popup">
            <strong>${story.name}</strong><br>
            <p>${story.description.substring(0, 100)}${story.description.length > 100 ? '...' : ''}</p>
            <img src="${story.photoUrl}" alt="${story.name}" style="width: 150px; height: auto; margin-top: 8px; border-radius: 4px;">
          </div>
        `);
      return marker;
    });

    const markerGroup = L.featureGroup(this._markers);
    markerGroup.addTo(this._map);

    if (this._markers.length > 0) {
      this._map.fitBounds(markerGroup.getBounds());
    }
  },

  _centerMapToLocation(lat, lon) {
    if (this._map) {
      this._map.setView([lat, lon], 15);
      
      // Find and open the marker popup
      this._markers.forEach(marker => {
        const markerLatLng = marker.getLatLng();
        if (markerLatLng.lat === lat && markerLatLng.lng === lon) {
          marker.openPopup();
        }
      });

      // Scroll to map
      this._mapSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  },

  async _handleRemoveBookmark(storyId) {
    try {
      const confirmation = confirm('Apakah Anda yakin ingin menghapus cerita ini dari bookmark?');
      if (!confirmation) return;

      await IDBHelper.deleteFavorite(storyId);
      this._showNotificationMessage('🗑️ Cerita berhasil dihapus dari bookmark', 'success');
      
      // Reload bookmarks
      await this._loadBookmarks();
    } catch (error) {
      console.error('[FavoritesPage] Error removing bookmark:', error);
      this._showNotificationMessage('❌ Gagal menghapus bookmark', 'error');
    }
  },

  async _handleClearAll() {
    try {
      const count = this._allBookmarks.length;
      if (count === 0) {
        this._showNotificationMessage('ℹ️ Tidak ada bookmark untuk dihapus', 'info');
        return;
      }

      const confirmation = confirm(
        `Apakah Anda yakin ingin menghapus SEMUA ${count} cerita tersimpan? Tindakan ini tidak dapat dibatalkan.`
      );
      if (!confirmation) return;

      await IDBHelper.clearFavorites();
      this._showNotificationMessage('🗑️ Semua bookmark berhasil dihapus', 'success');
      
      // Reload bookmarks
      await this._loadBookmarks();
    } catch (error) {
      console.error('[FavoritesPage] Error clearing bookmarks:', error);
      this._showNotificationMessage('❌ Gagal menghapus semua bookmark', 'error');
    }
  },

  _setupEventListeners() {
    // Search
    if (this._searchInput) {
      this._searchInput.addEventListener('input', (e) => {
        this._searchQuery = e.target.value;
        this._applyFiltersAndRender();
      });
    }

    // Filter
    if (this._filterSelect) {
      this._filterSelect.addEventListener('change', (e) => {
        this._currentFilter = e.target.value;
        this._applyFiltersAndRender();
      });
    }

    // Sort
    if (this._sortButton) {
      this._sortButton.addEventListener('click', () => {
        // Cycle through sort options
        const sortOptions = ['newest', 'oldest', 'name'];
        const currentIndex = sortOptions.indexOf(this._currentSort);
        const nextIndex = (currentIndex + 1) % sortOptions.length;
        this._currentSort = sortOptions[nextIndex];

        // Update button text
        const sortLabels = {
          'newest': '🔽 Terbaru',
          'oldest': '🔼 Terlama',
          'name': '🔤 A-Z'
        };
        this._sortButton.textContent = sortLabels[this._currentSort];

        this._applyFiltersAndRender();
      });
    }

    // Clear all
    if (this._clearAllButton) {
      this._clearAllButton.addEventListener('click', () => {
        this._handleClearAll();
      });
    }
  },

  _showErrorMessage(message) {
    this._errorMessage.textContent = message;
    this._errorMessage.hidden = false;
    
    setTimeout(() => {
      this._errorMessage.hidden = true;
    }, 5000);
  },

  _showNotificationMessage(message, type = 'info') {
    const messageEl = document.createElement('div');
    messageEl.className = `notification-toast ${type}`;
    messageEl.textContent = message;
    messageEl.style.cssText = `
      position: fixed;
      top: 80px;
      right: 20px;
      padding: 1rem 1.5rem;
      background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
      color: white;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      z-index: 10000;
      animation: slideInRight 0.3s ease-out;
      max-width: 300px;
    `;

    document.body.appendChild(messageEl);

    setTimeout(() => {
      messageEl.style.animation = 'slideOutRight 0.3s ease-out';
      setTimeout(() => {
        messageEl.remove();
      }, 300);
    }, 3000);
  },
};

export default FavoritesPage;
