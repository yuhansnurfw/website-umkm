// P09: interaksi tombol promo di beranda
const promo = document.querySelector("#promoButton") || document.querySelector("#promo");
if (promo) {
  promo.addEventListener("click", () => {
    promo.textContent = "Diskon 10% untuk servis pertama!";
  });
}

// P09: cetak daftar heading ke console buat cek struktur
const headings = [...document.querySelectorAll("h1, h2, h3")];

console.log("Daftar heading pada halaman JasaOprek:");
headings.forEach((heading) => {
  console.log(heading.tagName, "-", heading.textContent);
});

// P11: buka-tutup menu hamburger mobile, tutup saat klik link atau tekan Escape
const navToggle = document.querySelector(".nav-toggle");
const navMenu = document.querySelector("#nav-menu");

if (navToggle && navMenu) {
  navToggle.addEventListener("click", () => {
    const isOpen = navMenu.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
    navToggle.setAttribute("aria-label", isOpen ? "Tutup menu navigasi" : "Buka menu navigasi");
  });

  navMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navMenu.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.setAttribute("aria-label", "Buka menu navigasi");
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navMenu.classList.contains("is-open")) {
      navMenu.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.setAttribute("aria-label", "Buka menu navigasi");
      navToggle.focus();
    }
  });
}
