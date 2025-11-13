const AboutPage = {
  async render() {
    return `
      <section class="page-section container">
        <h2 class="page-title">Tentang JejakKisah</h2>
        <div class="about-content">
          <p class="about-intro">
            <strong>JejakKisah</strong> adalah aplikasi berbagi cerita (story) yang memungkinkan pengguna 
            untuk mengunggah cerita mereka lengkap dengan foto dan lokasi geografis. 
            Setiap cerita dapat ditampilkan pada peta interaktif sehingga pengguna dapat 
            menjelajahi cerita-cerita dari berbagai lokasi.
          </p>

          <section aria-labelledby="features-heading" class="about-section">
            <h3 id="features-heading">Fitur Utama</h3>
            <ul role="list" class="feature-list">
              <li><strong>Registrasi & Login:</strong> Sistem autentikasi aman menggunakan JWT token</li>
              <li><strong>Tambah Cerita:</strong> Unggah cerita dengan deskripsi, foto, dan lokasi</li>
              <li><strong>Peta Interaktif:</strong> Visualisasi lokasi cerita menggunakan Leaflet.js</li>
              <li><strong>Responsif:</strong> Tampilan optimal di desktop, tablet, dan mobile</li>
              <li><strong>Aksesibilitas:</strong> Mendukung keyboard navigation dan screen readers</li>
              <li><strong>Kamera:</strong> Ambil foto langsung dari kamera atau pilih dari galeri</li>
              <li><strong>Kompresi Gambar:</strong> Otomatis mengkompresi foto untuk performa optimal</li>
            </ul>
          </section>

          <section aria-labelledby="tech-stack-heading" class="about-section">
            <h3 id="tech-stack-heading">Teknologi yang Digunakan</h3>
            <ul role="list" class="tech-list">
              <li><strong>JavaScript ES6+</strong> - Bahasa pemrograman utama</li>
              <li><strong>Webpack</strong> - Module bundler & build tool</li>
              <li><strong>Leaflet.js</strong> - Library peta interaktif</li>
              <li><strong>Dicoding Story API</strong> - Backend API service</li>
              <li><strong>CSS3</strong> - Styling dengan responsive design</li>
              <li><strong>HTML5</strong> - Struktur markup dengan semantic HTML</li>
            </ul>
          </section>

          <section aria-labelledby="architecture-heading" class="about-section">
            <h3 id="architecture-heading">Arsitektur Aplikasi</h3>
            <p>
              Aplikasi ini dibangun menggunakan arsitektur <strong>Single-Page Application (SPA)</strong> 
              dengan pola <strong>Model-View-Presenter (MVP)</strong> untuk memisahkan logika bisnis 
              dari tampilan UI. Ini memastikan kode yang bersih, mudah di-maintain, dan testable.
            </p>
            <ul role="list" class="architecture-list">
              <li><strong>Model:</strong> StoryAPI - Menangani komunikasi dengan backend API</li>
              <li><strong>View:</strong> Page Components - Menampilkan UI dan menangani user interactions</li>
              <li><strong>Presenter:</strong> Business Logic - Mengatur alur data antara Model dan View</li>
            </ul>
          </section>

          <section aria-labelledby="submission-heading" class="about-section">
            <h3 id="submission-heading">Kriteria Submission</h3>
            <div class="criteria-grid">
              <div class="criteria-item">
                <span class="criteria-icon">✅</span>
                <span class="criteria-text">SPA dengan transisi halaman smooth</span>
              </div>
              <div class="criteria-item">
                <span class="criteria-icon">✅</span>
                <span class="criteria-text">Menampilkan data dan marker pada peta</span>
              </div>
              <div class="criteria-item">
                <span class="criteria-icon">✅</span>
                <span class="criteria-text">Fitur tambah cerita baru dengan foto dan lokasi</span>
              </div>
              <div class="criteria-item">
                <span class="criteria-icon">✅</span>
                <span class="criteria-text">Aksesibilitas sesuai standar WCAG</span>
              </div>
            </div>
          </section>

          <div class="about-footer">
            <p>
              <strong>Dibuat dengan ❤️ untuk submission Dicoding</strong>
            </p>
            <p class="copyright-text">
              &copy; 2025 JejakKisah. Semua hak dilindungi.
            </p>
          </div>
        </div>
      </section>
    `;
  },

  async afterRender() {
    // Fungsi yang dijalankan setelah halaman di-render
    // Animasi smooth scroll untuk section
    const sections = document.querySelectorAll('.about-section');
    sections.forEach((section, index) => {
      section.style.opacity = '0';
      section.style.transform = 'translateY(20px)';
      section.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
      
      setTimeout(() => {
        section.style.opacity = '1';
        section.style.transform = 'translateY(0)';
      }, 100 * (index + 1));
    });
  },
};

export default AboutPage;
