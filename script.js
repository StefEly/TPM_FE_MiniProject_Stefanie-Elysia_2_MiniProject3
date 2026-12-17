const API_URL = "https://fakestoreapi.com/products";

let products = [];
let editingId = null;

const grid = document.getElementById("productGrid");
const statusText = document.getElementById("statusText");
const productCount = document.getElementById("productCount");
const searchInput = document.getElementById("searchInput");

const overlay = document.getElementById("modalOverlay");
const form = document.getElementById("productForm");
const modalEyebrow = document.getElementById("modalEyebrow");
const modalTitle = document.getElementById("modalTitle");
const btnSubmit = document.getElementById("btnSubmit");
const formError = document.getElementById("formError");

const fTitle = document.getElementById("fTitle");
const fPrice = document.getElementById("fPrice");
const fCategory = document.getElementById("fCategory");
const fImage = document.getElementById("fImage");
const fDesc = document.getElementById("fDesc");

const toast = document.getElementById("toast");

async function getProducts() {
  showStatus("Loading products...");
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error("Gagal mengambil data");
    products = await res.json();
    renderProducts();
  } catch (err) {
    console.error(err);
    showStatus("Failed to load products. Please check your connection and refresh.");
  }
}

async function addProduct(data) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Gagal menambah produk");
  const result = await res.json();

  const newId = Math.max(0, ...products.map((p) => p.id)) + 1;
  products.unshift({ ...data, ...result, id: newId });
}

async function updateProduct(id, data) {
  try {
    const res = await fetch(`${API_URL}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Gagal mengubah produk");
  } catch (err) {
    if (id <= 20) throw err;
  }

  products = products.map((p) => (p.id === id ? { ...p, ...data, id } : p));
}

async function deleteProduct(id) {
  try {
    const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Gagal menghapus produk");
  } catch (err) {
    if (id <= 20) throw err;
  }

  products = products.filter((p) => p.id !== id);
}

function renderProducts() {
  const keyword = searchInput.value.trim().toLowerCase();
  const filtered = products.filter(
    (p) =>
      p.title.toLowerCase().includes(keyword) ||
      p.category.toLowerCase().includes(keyword)
  );

  productCount.textContent = `${filtered.length} product${filtered.length === 1 ? "" : "s"}`;

  grid.innerHTML = "";

  if (filtered.length === 0) {
    showStatus(keyword ? "No products match your search." : "No products yet. Add one!");
    return;
  }
  hideStatus();

  filtered.forEach((p) => {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <div class="card-img">
        <span class="badge">${escapeHTML(p.category)}</span>
        <img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.title)}" loading="lazy"
             onerror="this.src='https://placehold.co/200x200/132a45/91a5ba?text=No+Image'" />
      </div>
      <div class="card-body">
        <h3 class="card-title">${escapeHTML(p.title)}</h3>
        <p class="card-price">$${Number(p.price).toFixed(2)}</p>
        <p class="card-desc">${escapeHTML(p.description)}</p>
      </div>
      <div class="card-foot">
        <button class="btn-edit" data-id="${p.id}">
          <svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>
          Edit
        </button>
        <button class="btn-delete" data-id="${p.id}" aria-label="Delete product">
          <svg viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>
        </button>
      </div>
    `;
    grid.appendChild(card);
  });
}

function openModal(product = null) {
  form.reset();
  clearErrors();

  if (product) {
    editingId = product.id;
    modalEyebrow.textContent = "PRODUCT EDITOR";
    modalTitle.textContent = "Update product";
    btnSubmit.textContent = "Save changes";

    fTitle.value = product.title;
    fPrice.value = product.price;
    fCategory.value = product.category;
    fImage.value = product.image;
    fDesc.value = product.description;
  } else {
    editingId = null;
    modalEyebrow.textContent = "NEW INVENTORY";
    modalTitle.textContent = "Add product";
    btnSubmit.textContent = "Add product";
  }

  overlay.classList.add("open");
  setTimeout(() => fTitle.focus(), 100);
}

function closeModal() {
  overlay.classList.remove("open");
  editingId = null;
}

function getFormData() {
  return {
    title: fTitle.value.trim(),
    price: parseFloat(fPrice.value),
    category: fCategory.value,
    image: fImage.value.trim(),
    description: fDesc.value.trim(),
  };
}

function validate(data) {
  clearErrors();
  const errors = [];

  if (!data.title) errors.push(fTitle);
  if (isNaN(data.price) || data.price < 0) errors.push(fPrice);
  if (!/^https?:\/\/.+/i.test(data.image)) errors.push(fImage);
  if (!data.description) errors.push(fDesc);

  errors.forEach((el) => el.closest(".field").classList.add("invalid"));
  if (errors.length) {
    formError.textContent = "Please fill in all fields correctly (image must be a valid URL).";
  }
  return errors.length === 0;
}

function clearErrors() {
  formError.textContent = "";
  form.querySelectorAll(".field.invalid").forEach((f) => f.classList.remove("invalid"));
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = getFormData();
  if (!validate(data)) return;

  const isEdit = editingId !== null;
  btnSubmit.disabled = true;
  btnSubmit.textContent = isEdit ? "Saving..." : "Adding...";

  try {
    if (isEdit) {
      await updateProduct(editingId, data);
      showToast("Product updated successfully");
    } else {
      await addProduct(data);
      showToast("Product added successfully");
    }
    closeModal();
    renderProducts();
  } catch (err) {
    console.error(err);
    formError.textContent = "Something went wrong. Please try again.";
  } finally {
    btnSubmit.disabled = false;
    btnSubmit.textContent = isEdit ? "Save changes" : "Add product";
  }
});

document.getElementById("btnAdd").addEventListener("click", () => openModal());
document.getElementById("btnClose").addEventListener("click", closeModal);
document.getElementById("btnCancel").addEventListener("click", closeModal);

overlay.addEventListener("click", (e) => {
  if (e.target === overlay) closeModal();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && overlay.classList.contains("open")) closeModal();
});

grid.addEventListener("click", async (e) => {
  const editBtn = e.target.closest(".btn-edit");
  const deleteBtn = e.target.closest(".btn-delete");

  if (editBtn) {
    const id = Number(editBtn.dataset.id);
    const product = products.find((p) => p.id === id);
    if (product) openModal(product);
  }

  if (deleteBtn) {
    const id = Number(deleteBtn.dataset.id);
    const product = products.find((p) => p.id === id);
    if (!product) return;
    if (!confirm(`Delete "${product.title}"?`)) return;

    deleteBtn.disabled = true;
    try {
      await deleteProduct(id);
      renderProducts();
      showToast("Product deleted");
    } catch (err) {
      console.error(err);
      deleteBtn.disabled = false;
      showToast("Failed to delete product", true);
    }
  }
});

searchInput.addEventListener("input", renderProducts);

function showStatus(msg) {
  statusText.textContent = msg;
  statusText.classList.remove("hidden");
}

function hideStatus() {
  statusText.classList.add("hidden");
}

let toastTimer;
function showToast(msg, isError = false) {
  toast.textContent = msg;
  toast.classList.toggle("error", isError);
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2500);
}

function escapeHTML(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

getProducts();
