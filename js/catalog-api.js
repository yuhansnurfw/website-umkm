// P13: sumber data JSON lokal dan state loading/error biar tidak fetch dobel
const DATA_URL = "data/products.json";

const catalogStatus = document.querySelector("#catalog-status");
const produkGrid = document.querySelector("#produk-dinamis");
const produkRingkasan = document.querySelector("#produk-ringkasan");
const produkUnggulan = document.querySelector("#produk-unggulan");
const tombolFilter = document.querySelectorAll("[data-filter]");

const CATEGORY_LABELS = {
  Firmware: "Instalasi OS dan ROM",
  Recovery: "Root dan custom recovery",
  Unbrick: "Penanganan darurat chipset",
  Optimasi: "Debloat dan multi-boot sistem",
  Hardware: "Perbaikan dan partisi lanjutan",
};

let products = [];
let activeCategory = "Semua";
let hasLoadError = false;
let isLoading = false;

function setStatus(state, message) {
  if (!catalogStatus) {
    return;
  }

  catalogStatus.className = "catalog-status";
  if (state) {
    catalogStatus.classList.add(state);
  }
  catalogStatus.textContent = message;
}

// P10: format angka ke Rupiah dan cek label status stok
function formatRupiah(value) {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) {
    return "Harga belum tersedia";
  }

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(numericValue);
}

function getStockStatus(stock) {
  const count = Number(stock);
  if (!Number.isFinite(count) || count <= 0) {
    return { label: "Slot habis (0)", className: "empty" };
  }

  if (count <= 5) {
    return { label: `Slot terbatas (${count})`, className: "warning" };
  }

  return { label: `Tersedia (${count})`, className: "" };
}

// P13: komponen tampilan untuk state loading, empty, dan error + tombol muat ulang
function createLoadingState() {
  const loading = document.createElement("p");
  loading.classList.add("empty-state", "loading-state");
  loading.textContent = "Sedang memuat daftar layanan dari server...";
  return loading;
}

function createEmptyState(category, totalCount) {
  const empty = document.createElement("p");
  empty.classList.add("empty-state");
  empty.textContent = totalCount === 0
    ? "Belum ada layanan tersedia pada data JSON."
    : `Belum ada layanan pada kategori ${category}.`;
  return empty;
}

function createErrorState(message) {
  const box = document.createElement("div");
  box.classList.add("empty-state", "error-state");

  const text = document.createElement("p");
  text.textContent = `Data katalog gagal dimuat (${message}).`;

  const retryButton = document.createElement("button");
  retryButton.type = "button";
  retryButton.classList.add("ghost-button");
  retryButton.textContent = "Muat ulang data";
  retryButton.addEventListener("click", () => {
    loadProducts();
  });

  box.append(text, retryButton);
  return box;
}

// P11: bikin kartu layanan lewat createElement & textContent biar aman dari XSS
function createProductCard(product) {
  const card = document.createElement("article");
  card.classList.add("product-card", "catalog-card");

  if (product.image) {
    const thumb = document.createElement("img");
    thumb.classList.add("catalog-thumb");
    thumb.src = product.image;
    thumb.alt = product.alt || product.name;
    thumb.width = 1280;
    thumb.height = 800;
    thumb.loading = "lazy";
    card.append(thumb);
  }

  const metaRow = document.createElement("div");
  metaRow.classList.add("catalog-meta");

  const category = document.createElement("p");
  category.classList.add("category-note");
  const categoryDetail = CATEGORY_LABELS[product.category] || "Layanan JasaOprek";
  category.textContent = `${product.category} (${categoryDetail})`;
  metaRow.append(category);

  if (product.featured === true) {
    const featuredBadge = document.createElement("span");
    featuredBadge.classList.add("featured-badge");
    featuredBadge.textContent = "Unggulan";
    metaRow.append(featuredBadge);
  }

  const title = document.createElement("h3");
  title.textContent = product.name;

  const description = document.createElement("p");
  description.classList.add("catalog-desc");
  description.textContent = product.description || "Detail penanganan tersedia saat konsultasi teknis.";

  const footer = document.createElement("div");
  footer.classList.add("catalog-footer");

  const priceRow = document.createElement("div");
  priceRow.classList.add("catalog-price-row");

  const price = document.createElement("p");
  price.classList.add("price");
  price.textContent = formatRupiah(product.price);

  const stock = document.createElement("span");
  const stockInfo = getStockStatus(product.stock);
  stock.classList.add("stock-badge");
  if (stockInfo.className) {
    stock.classList.add(stockInfo.className);
  }
  stock.textContent = stockInfo.label;

  priceRow.append(price, stock);

  const actions = document.createElement("div");
  actions.classList.add("card-actions");

  const contactLink = document.createElement("a");
  contactLink.classList.add("button");
  contactLink.href = "kontak.html";
  contactLink.textContent = "Tanya layanan";
  actions.append(contactLink);

  footer.append(priceRow, actions);
  card.append(metaRow, title, description, footer);
  return card;
}

// P10: hitung jumlah per kategori dan perbarui ringkasan layanan unggulan
function buildCategoryBreakdown(items) {
  const counts = {};
  items.forEach((item) => {
    const key = item.category || "Lainnya";
    counts[key] = (counts[key] || 0) + 1;
  });

  return Object.entries(counts)
    .map(([category, count]) => `${category}: ${count}`)
    .join(", ");
}

function updateMetaSummaries(allProducts, visibleProducts) {
  if (produkUnggulan) {
    const featuredNames = allProducts
      .filter((item) => item.featured === true)
      .map((item) => item.name);

    produkUnggulan.textContent = featuredNames.length > 0
      ? `Layanan unggulan: ${featuredNames.join(", ")}`
      : "Belum ada layanan unggulan.";
  }

  if (produkRingkasan) {
    if (visibleProducts.length === 0) {
      produkRingkasan.textContent = "0 layanan ditemukan.";
      return;
    }

    const breakdown = buildCategoryBreakdown(allProducts);
    produkRingkasan.textContent = `${visibleProducts.length} dari ${allProducts.length} layanan ditampilkan (${breakdown}).`;
  }
}

// P11 & P13: render ulang grid dan saring kategori tanpa menimpa pesan error fetch
function renderProducts(items) {
  if (!produkGrid || !catalogStatus) {
    return;
  }

  produkGrid.replaceChildren();
  updateMetaSummaries(products, items);

  if (items.length === 0) {
    produkGrid.append(createEmptyState(activeCategory, products.length));
    const statusMessage = products.length === 0
      ? "Request berhasil, tetapi data layanan pada JSON kosong."
      : `Request berhasil, tetapi hasil filter ${activeCategory} kosong.`;
    setStatus("success", statusMessage);
    return;
  }

  items.forEach((product) => {
    produkGrid.append(createProductCard(product));
  });

  const statusMessage = activeCategory === "Semua"
    ? `${items.length} layanan berhasil dimuat.`
    : `${items.length} layanan ditampilkan untuk kategori ${activeCategory}.`;
  setStatus("success", statusMessage);
}

function applyFilter(category) {
  activeCategory = category;

  if (hasLoadError) {
    return;
  }

  const filtered = category === "Semua"
    ? products
    : products.filter((product) => product.category === category);

  renderProducts(filtered);
}

// P13: ambil products.json lewat fetch async/await, cek response.ok dan Array.isArray
async function loadProducts() {
  if (!produkGrid || !catalogStatus || isLoading) {
    return;
  }

  isLoading = true;
  hasLoadError = false;
  setStatus("loading", "Memuat data layanan dari data/products.json...");
  produkGrid.setAttribute("aria-busy", "true");
  produkGrid.replaceChildren(createLoadingState());

  if (produkRingkasan) {
    produkRingkasan.textContent = "Memuat ringkasan kategori...";
  }

  try {
    const response = await fetch(DATA_URL);

    if (!response.ok) {
      throw new Error(`HTTP status ${response.status}`);
    }

    const data = await response.json();
    if (!Array.isArray(data)) {
      throw new Error("Format data JSON harus berupa Array of Objects.");
    }

    products = data;
    applyFilter(activeCategory);
  } catch (error) {
    hasLoadError = true;
    products = [];
    produkGrid.replaceChildren(createErrorState(error.message));
    setStatus("error", `Gagal memuat layanan: ${error.message}`);

    if (produkRingkasan) {
      produkRingkasan.textContent = "Ringkasan kategori tidak tersedia.";
    }
    if (produkUnggulan) {
      produkUnggulan.textContent = "Layanan unggulan gagal dimuat.";
    }
  } finally {
    produkGrid.removeAttribute("aria-busy");
    isLoading = false;
  }
}

// P11: terima klik tombol filter dan update status tombol aktif
tombolFilter.forEach((button) => {
  button.addEventListener("click", (event) => {
    if (isLoading || hasLoadError) {
      return;
    }

    const currentButton = event.currentTarget;
    tombolFilter.forEach((item) => {
      item.classList.remove("is-active");
      item.setAttribute("aria-pressed", "false");
    });

    currentButton.classList.add("is-active");
    currentButton.setAttribute("aria-pressed", "true");
    applyFilter(currentButton.dataset.filter ?? "Semua");
  });
});

loadProducts();
