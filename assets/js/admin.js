if (sessionStorage.getItem("regluxco_admin") !== "true")
  location.href = "login.html";

const money = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value || 0);
let products = [];
let orders = JSON.parse(localStorage.getItem("regluxco_orders") || "[]");

// Fungsi convert file ke base64
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function loadProducts() {
  const saved = localStorage.getItem("regluxco_products");
  if (saved) {
    products = JSON.parse(saved);
  } else {
    products = await fetch("../data/products.json")
      .then((response) => response.json())
      .catch(() => []);
    saveProducts();
  }
}

function saveProducts() {
  localStorage.setItem("regluxco_products", JSON.stringify(products));
}

function saveOrders() {
  localStorage.setItem("regluxco_orders", JSON.stringify(orders));
}

// =========================================================================
// FUNGSI BARIS VARIAN DINAMIS (UKURAN & HARGA)
// =========================================================================
function createVariantRow(size = "", price = "") {
  const container = document.querySelector("#variantContainer");
  if (!container) return;

  const row = document.createElement("div");
  row.className = "variant-row";
  row.style.display = "flex";
  row.style.gap = "10px";
  row.style.marginBottom = "8px";

  // Menambahkan opsi Dewasa dan Anak langsung di pilihan varian
  row.innerHTML = `
    <select class="variant-size" required style="flex: 1; padding: 6px;">
      <option value="">Pilih Kelompok & Ukuran</option>
      <optgroup label="Dewasa">
        <option value="Dewasa - S" ${size === "Dewasa - S" ? "selected" : ""}>Dewasa - S</option>
        <option value="Dewasa - M" ${size === "Dewasa - M" ? "selected" : ""}>Dewasa - M</option>
        <option value="Dewasa - L" ${size === "Dewasa - L" ? "selected" : ""}>Dewasa - L</option>
        <option value="Dewasa - XL" ${size === "Dewasa - XL" ? "selected" : ""}>Dewasa - XL</option>
        <option value="Dewasa - XXL" ${size === "Dewasa - XXL" ? "selected" : ""}>Dewasa - XXL</option>
      </optgroup>
      <optgroup label="Anak-Anak">
        <option value="Anak - S" ${size === "Anak - S" ? "selected" : ""}>Anak - S (4-5 Thn)</option>
        <option value="Anak - M" ${size === "Anak - M" ? "selected" : ""}>Anak - M (6-7 Thn)</option>
        <option value="Anak - L" ${size === "Anak - L" ? "selected" : ""}>Anak - L (8-9 Thn)</option>
        <option value="Anak - XL" ${size === "Anak - XL" ? "selected" : ""}>Anak - XL (10-11 Thn)</option>
        <option value="Anak - XXL" ${size === "Anak - XXL" ? "selected" : ""}>Anak - XXL (12-13 Thn)</option>
      </optgroup>
    </select>
    <input type="number" class="variant-price" required placeholder="Harga (Contoh: 150000)" value="${price}" style="flex: 2; padding: 6px;" min="0">
    <button type="button" class="btn red remove-variant" style="padding: 4px 10px; font-size: 12px;">Hapus</button>
  `;

  row.querySelector(".remove-variant").addEventListener("click", () => {
    if (container.querySelectorAll(".variant-row").length > 1) {
      row.remove();
    } else {
      alert("Produk minimal harus memiliki 1 varian!");
    }
  });

  container.appendChild(row);
}

function getLowStockThreshold() {
  const el = document.querySelector("#stockThreshold");
  const fallback = 10;
  const v = el ? Number(el.value) : fallback;
  return Number.isFinite(v) ? v : fallback;
}

function renderLowStockAndChart() {
  const lowStockList = document.querySelector("#lowStockList");
  const canvas = document.querySelector("#stockChart");
  const legend = document.querySelector("#stockChartLegend");
  if (!lowStockList || !canvas) return;

  const threshold = getLowStockThreshold();
  const low = products
    .filter((p) => Number(p.stock) <= threshold)
    .sort((a, b) => Number(a.stock) - Number(b.stock));

  const allStocksSorted = products
    .map((p) => ({
      name: p.name,
      stock: Number(p.stock),
      category: p.category || "",
    }))
    .filter((p) => Number.isFinite(p.stock))
    .sort((a, b) => a.stock - b.stock);

  lowStockList.innerHTML =
    low.length > 0
      ? low
          .map(
            (p) => `
        <div style="padding: 8px 0; border-bottom: 1px solid #eee; display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <div style="min-width:0;">
            <strong style="font-size: 12px; display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${p.name}</strong>
            <span class="muted" style="font-size: 11px;">${p.category || ""}</span>
          </div>
          <span style="font-size: 12px; font-weight: 900; color: white; background:#ff4d3d; padding: 5px 8px; border-radius: 999px; white-space:nowrap;">${p.stock} pcs</span>
        </div>
      `,
          )
          .join("")
      : `
          <div style="padding: 10px 12px; background: #f6fff4; border: 1px solid #bde3b4; border-radius: 8px;">
            <div style="font-weight: 900; font-size: 13px;">Stok aman ✅</div>
            <div class="muted" style="font-size: 12px; margin-top: 4px;">Tidak ada produk dengan stok <= ${threshold} pcs.</div>
          </div>
          <div style="margin-top: 12px;">
            <div class="muted" style="font-size: 12px; font-weight: 900; margin-bottom: 8px;">Stok terendah (top 5)</div>
            ${allStocksSorted
              .slice(0, 5)
              .map(
                (p) => `
              <div style="padding: 8px 0; border-bottom: 1px solid #eee; display:flex; justify-content:space-between; align-items:center; gap:12px;">
                <div style="min-width:0;">
                  <strong style="font-size: 12px; display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${p.name}</strong>
                  <span class="muted" style="font-size: 11px;">${p.category || ""}</span>
                </div>
                <span style="font-size: 12px; font-weight: 900; color: white; background:#00a36f; padding: 5px 8px; border-radius: 999px; white-space:nowrap;">${p.stock} pcs</span>
              </div>
            `,
              )
              .join("")}
          </div>
        `;

  // Simple bar chart (tanpa library eksternal)
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  if (!ctx) return;

  ctx.clearRect(0, 0, W, H);

  const stocks = products
    .map((p) => ({ name: p.name, stock: Number(p.stock) }))
    .filter((x) => Number.isFinite(x.stock));

  if (stocks.length === 0) {
    legend && (legend.textContent = "Belum ada data stok.");
    ctx.fillStyle = "#6f7480";
    ctx.font = "12px Inter, system-ui, sans-serif";
    ctx.fillText("Belum ada data stok.", 14, 24);
    return;
  }

  // Batasi tampil 8 produk agar chart rapi
  const top = stocks.sort((a, b) => a.stock - b.stock).slice(0, 8);

  const maxVal = Math.max(...top.map((x) => x.stock), threshold);
  const barAreaTop = 18;
  const barAreaBottom = H - 34;
  const barAreaHeight = barAreaBottom - barAreaTop;
  const leftPad = 36;
  const rightPad = 10;
  const innerW = W - leftPad - rightPad;
  const barGap = 10;
  const barW = Math.max(
    10,
    Math.floor((innerW - barGap * (top.length - 1)) / top.length),
  );

  // grid + labels
  ctx.strokeStyle = "#e9edf5";
  ctx.lineWidth = 1;
  ctx.fillStyle = "#6f7480";
  ctx.font = "12px Inter, system-ui, sans-serif";

  const steps = 4;
  for (let i = 0; i <= steps; i++) {
    const y = barAreaTop + (barAreaHeight * i) / steps;
    ctx.beginPath();
    ctx.moveTo(leftPad, y);
    ctx.lineTo(leftPad + innerW, y);
    ctx.stroke();

    const val = Math.round(maxVal * (1 - i / steps));
    ctx.fillText(String(val), 6, y + 4);
  }

  // bars
  top.forEach((item, i) => {
    const x = leftPad + i * (barW + barGap);
    const ratio = maxVal === 0 ? 0 : item.stock / maxVal;
    const h = barAreaHeight * ratio;
    const y = barAreaBottom - h;

    const isLow = item.stock <= threshold;
    ctx.fillStyle = isLow ? "#ff4d3d" : "#2858ff";
    ctx.strokeStyle = "rgba(0,0,0,.06)";

    const radius = Math.min(8, barW / 2);
    // rounded rect
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + barW, y, x + barW, y + radius, radius);
    ctx.lineTo(x + barW, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + radius);
    ctx.arcTo(x, y, x + radius, y, radius);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // x labels (short)
    const label =
      item.name.length > 10 ? item.name.slice(0, 10) + "…" : item.name;
    ctx.fillStyle = "#6f7480";
    ctx.font = "11px Inter, system-ui, sans-serif";
    ctx.fillText(label, x, barAreaBottom + 18);
  });

  if (legend) {
    const lowCount = products.filter(
      (p) => Number(p.stock) <= threshold,
    ).length;
    legend.textContent = `Tampilkan ${top.length} produk (stok terendah). Warning: <= ${threshold} pcs. Total warning: ${lowCount}.`;
  }
}

function renderStats() {
  document.querySelector("#statOrders").textContent = orders.length;
  document.querySelector("#statProducts").textContent = products.length;
  document.querySelector("#statRevenue").textContent = money(
    orders.reduce((sum, order) => sum + Number(order.total || 0), 0),
  );

  // Stats tambahan
  const pending = orders.filter((o) => o.status === "proses").length;
  const completed = orders.filter((o) => o.status === "selesai").length;
  document.querySelector("#statPending").textContent = pending;
  document.querySelector("#statCompleted").textContent = completed;

  // Pesanan terbaru (5 terakhir)
  const recent = orders.slice(0, 5);
  document.querySelector("#recentOrders").innerHTML =
    recent.length > 0
      ? recent
          .map(
            (o) => `
        <div style="padding: 8px 0; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <strong style="font-size: 12px;">${o.name}</strong><br>
            <span class="muted" style="font-size: 11px;">${o.product}</span>
          </div>
          <span class="badge" style="font-size: 11px; background: ${o.status === "proses" ? "#ff9800" : "#4caf50"}; color: white; padding: 3px 6px; border-radius: 3px;">${o.status}</span>
        </div>
      `,
          )
          .join("")
      : '<p class="muted">Belum ada pesanan</p>';

  // Produk terlaris (berdasarkan jumlah pesanan)
  const productCount = {};
  orders.forEach((o) => {
    productCount[o.product] = (productCount[o.product] || 0) + Number(o.qty);
  });
  const topProds = Object.entries(productCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  document.querySelector("#topProducts").innerHTML =
    topProds.length > 0
      ? topProds
          .map(
            ([name, qty]) => `
        <div style="padding: 8px 0; border-bottom: 1px solid #eee; display: flex; justify-content: space-between;">
          <span style="font-size: 12px;">${name}</span>
          <strong style="font-size: 12px; color: #2196f3;">${qty}x</strong>
        </div>
      `,
          )
          .join("")
      : '<p class="muted">Belum ada data</p>';

  // Stok warning + chart
  renderLowStockAndChart();
}

function renderProducts() {
  document.querySelector("#productTable").innerHTML = `
    <table>
      <thead><tr><th>Produk</th><th>Varian Warna</th><th>Varian Ukuran & Harga</th><th>Stok</th><th>Aksi</th></tr></thead>
      <tbody>${products
        .map((item) => {
          const variantList = item.variants
            ? item.variants
                .map((v) => `• ${v.size}: ${money(v.price)}`)
                .join("<br>")
            : `${item.sizes?.join(", ")} (Base: ${money(item.price)})`;

          return `
        <tr>
          <td><strong>${item.name}</strong><br><span class="badge blue" style="font-size:10px; padding:2px 6px;">${item.badge || "No Badge"}</span> — <span class="muted">${item.category}</span></td>
          <td>${item.colors.join(", ")}</td>
          <td>${variantList}</td>
          <td>${item.stock} pcs</td>
          <td><button class="btn secondary edit-product" data-id="${item.id}">Edit</button> <button class="btn red delete-product" data-id="${item.id}">Hapus</button></td>
        </tr>`;
        })
        .join("")}</tbody>
    </table>
  `;
}

function renderOrders(filteredOrders = orders) {
  document.querySelector("#orderTable").innerHTML = `
    <table>
      <thead><tr><th>ID</th><th>Pelanggan</th><th>Pesanan</th><th>Alamat</th><th>Pembayaran</th><th>Total</th><th>Status</th><th>Aksi</th></tr></thead>
      <tbody>${
        filteredOrders
          .map(
            (item) => `
        <tr>
          <td>${item.id}<br><span class="muted">${new Date(item.date).toLocaleString("id-ID")}</span></td>
          <td><strong>${item.name}</strong><br>${item.phone}</td>
          <td>${item.product}<br>${item.size}/${item.color} x ${item.qty}</td>
          <td>${item.village}, ${item.district}, ${item.regency}</td>
          <td>${item.payment || "COD"}</td>
          <td>${money(item.total)}</td>
          <td>
            <div style="display: flex; gap: 5px;">
              <button class="status-btn ${item.status === "proses" ? "active-proses" : ""}" data-id="${item.id}" data-status="proses" style="flex: 1; padding: 6px 8px; font-size: 12px; border: 1px solid #ff9800; border-radius: 4px; background: ${item.status === "proses" ? "#ff9800" : "#fff"}; color: ${item.status === "proses" ? "#fff" : "#ff9800"}; cursor: pointer; font-weight: bold;">Proses</button>
              <button class="status-btn ${item.status === "selesai" ? "active-selesai" : ""}" data-id="${item.id}" data-status="selesai" style="flex: 1; padding: 6px 8px; font-size: 12px; border: 1px solid #4caf50; border-radius: 4px; background: ${item.status === "selesai" ? "#4caf50" : "#fff"}; color: ${item.status === "selesai" ? "#fff" : "#4caf50"}; cursor: pointer; font-weight: bold;">Selesai</button>
            </div>
          </td>
          <td><button class="btn secondary print-order" data-id="${item.id}" style="font-size: 12px; padding: 4px 8px;">Print</button> <button class="btn red delete-order" data-id="${item.id}" style="font-size: 12px; padding: 4px 8px;">Hapus</button></td>
        </tr>`,
          )
          .join("") || `<tr><td colspan="8">Belum ada pesanan.</td></tr>`
      }</tbody>
    </table>
  `;
}

function download(filename, text) {
  const blob = new Blob([text], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function toCsv(rows) {
  const headers = [
    "id",
    "date",
    "name",
    "phone",
    "product",
    "qty",
    "total",
    "payment",
    "status",
  ];
  const escape = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  return [
    headers.join(","),
    ...rows.map((row) => headers.map((key) => escape(row[key])).join(",")),
  ].join("\n");
}

// =========================================================================
// EVENT LISTENERS UTAMA
// =========================================================================
document.addEventListener("click", (event) => {
  const tab = event.target.closest(".tab");
  if (tab) {
    document
      .querySelectorAll(".tab")
      .forEach((item) => item.classList.remove("active"));
    tab.classList.add("active");
    document.querySelectorAll(".admin-view").forEach((view) => {
      view.hidden = view.id !== tab.dataset.tab;
    });
  }

  // Edit Produk
  const edit = event.target.closest(".edit-product");
  if (edit) {
    const product = products.find((item) => item.id === edit.dataset.id);
    const form = document.querySelector("#productForm");

    form.elements["id"].value = product.id;
    form.elements["name"].value = product.name;
    form.elements["category"].value = product.category;
    form.elements["badge"].value = product.badge;
    form.elements["image"].value = product.image;
    form.elements["description"].value = product.description;
    form.elements["stock"].value = product.stock;
    form.elements["colors"].value = product.colors.join(", ");

    // Tampilkan preview gambar yang sudah tersimpan
    if (product.image) {
      document.querySelector("#previewImg").src = product.image;
      document.querySelector("#imagePreview").style.display = "block";
    }

    // Reset file input tapi buat imageFile optional saat edit
    form.querySelector("input[name='imageFile']").value = "";
    form.querySelector("input[name='imageFile']").removeAttribute("required");

    // Render ulang baris varian ukuran saat edit
    document.querySelector("#variantContainer").innerHTML = "";
    if (product.variants && product.variants.length > 0) {
      product.variants.forEach((v) => createVariantRow(v.size, v.price));
    } else if (product.sizes) {
      product.sizes.forEach((s) => createVariantRow(s, product.price));
    } else {
      createVariantRow();
    }

    scrollTo({ top: 0, behavior: "smooth" });
  }

  // Hapus Produk
  const del = event.target.closest(".delete-product");
  if (del && confirm("Hapus produk ini?")) {
    products = products.filter((item) => item.id !== del.dataset.id);
    saveProducts();
    renderProducts();
    renderStats();
  }
});

// Submit Form Produk
document
  .querySelector("#productForm")
  .addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.target;
    const imageFile = form.querySelector("input[name='imageFile']").files[0];
    const existingImage = form.elements["image"].value;

    let base64Image = existingImage; // Gunakan gambar lama sebagai default

    if (imageFile) {
      // Jika ada file baru, convert ke base64
      base64Image = await fileToBase64(imageFile);
    } else if (!existingImage) {
      // Jika tidak ada file baru dan tidak ada gambar lama, minta upload
      alert("Mohon upload foto produk!");
      return;
    }

    form.elements["image"].value = base64Image;

    const data = Object.fromEntries(new FormData(form).entries());

    const variantRows = form.querySelectorAll(".variant-row");
    const variants = [];
    variantRows.forEach((row) => {
      const size = row.querySelector(".variant-size").value;
      const price = Number(row.querySelector(".variant-price").value);
      if (size && price) {
        variants.push({ size, price });
      }
    });

    if (variants.length === 0) {
      alert("Mohon isi minimal satu varian ukuran dan harga!");
      return;
    }

    const product = {
      id:
        data.id ||
        data.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, ""),
      name: data.name,
      category: data.category,
      badge: data.badge || "",
      image: base64Image,
      description: data.description,
      stock: Number(data.stock),
      colors: data.colors
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      variants: variants,
      sizes: variants.map((v) => v.size),
      price: variants[0].price,
    };

    products = products.filter((item) => item.id !== product.id);
    products.unshift(product);
    saveProducts();

    form.reset();
    document.querySelector("#productForm [name=id]").value = "";
    document.querySelector("#variantContainer").innerHTML = "";
    createVariantRow();
    document.querySelector("#imagePreview").style.display = "none";
    form
      .querySelector("input[name='imageFile']")
      .setAttribute("required", "true");

    renderProducts();
    renderStats();
  });

document.addEventListener("change", (event) => {
  const select = event.target.closest(".status-select");
  if (!select) return;
  const order = orders.find((item) => item.id === select.dataset.id);
  order.status = select.value;
  saveOrders();
});

// Pesanan: Delete, Print, dan Update Status
document.addEventListener("click", (event) => {
  // Update status dengan tombol
  const statusBtn = event.target.closest(".status-btn");
  if (statusBtn) {
    const orderId = statusBtn.dataset.id;
    const newStatus = statusBtn.dataset.status;
    const order = orders.find((item) => item.id === orderId);
    if (order) {
      order.status = newStatus;
      saveOrders();
      renderOrders();
      renderStats();
    }
  }

  // Delete pesanan
  const deleteBtn = event.target.closest(".delete-order");
  if (deleteBtn && confirm("Hapus pesanan ini?")) {
    orders = orders.filter((item) => item.id !== deleteBtn.dataset.id);
    saveOrders();
    renderOrders();
    renderStats();
  }

  // Print pesanan
  const printBtn = event.target.closest(".print-order");
  if (printBtn) {
    const order = orders.find((item) => item.id === printBtn.dataset.id);
    if (order) printReceipt(order);
  }
});

// Search pesanan
document.querySelector("#orderSearch")?.addEventListener("input", (e) => {
  const term = e.target.value.toLowerCase();
  const filtered = orders.filter(
    (item) =>
      item.id.toLowerCase().includes(term) ||
      item.name.toLowerCase().includes(term) ||
      item.phone.toLowerCase().includes(term),
  );
  renderOrders(filtered);
});

// Fungsi cetak struk
function printReceipt(order) {
  const receipt = `
    <div style="font-family: Arial, sans-serif; width: 80mm; padding: 10mm; background: white; color: black;">
      <div style="text-align: center; border-bottom: 2px dashed #000; padding-bottom: 10px; margin-bottom: 10px;">
        <h2 style="margin: 0; font-size: 18px;">STRUK PESANAN</h2>
        <p style="margin: 5px 0; font-size: 12px;">Reglus.Co</p>
      </div>
      
      <div style="font-size: 12px; margin-bottom: 10px; border-bottom: 1px dashed #ccc; padding-bottom: 10px;">
        <p style="margin: 3px 0;"><strong>ID Pesanan:</strong> ${order.id}</p>
        <p style="margin: 3px 0;"><strong>Tanggal:</strong> ${new Date(order.date).toLocaleString("id-ID")}</p>
        <p style="margin: 3px 0;"><strong>Status:</strong> ${order.status}</p>
      </div>
      
      <div style="font-size: 12px; margin-bottom: 10px; border-bottom: 1px dashed #ccc; padding-bottom: 10px;">
        <p style="margin: 3px 0;"><strong>Data Pembeli</strong></p>
        <p style="margin: 3px 0;">${order.name}</p>
        <p style="margin: 3px 0;">HP: ${order.phone}</p>
        <p style="margin: 3px 0; word-break: break-word;">${order.address}</p>
        <p style="margin: 3px 0;">${order.village}, ${order.district}</p>
        <p style="margin: 3px 0;">${order.regency}, ${order.province}</p>
      </div>
      
      <div style="font-size: 12px; margin-bottom: 10px; border-bottom: 1px dashed #ccc; padding-bottom: 10px;">
        <p style="margin: 3px 0;"><strong>Detail Pesanan</strong></p>
        <p style="margin: 3px 0;">${order.product}</p>
        <p style="margin: 3px 0;">Ukuran: ${order.size} | Warna: ${order.color}</p>
        <p style="margin: 3px 0;">Qty: ${order.qty} x ${money(order.price || order.total / order.qty)}</p>
      </div>
      
      <div style="font-size: 13px; margin-bottom: 10px; border-bottom: 2px dashed #000; padding-bottom: 10px;">
        <p style="margin: 3px 0; text-align: right;"><strong>Total: ${money(order.total)}</strong></p>
      </div>
      
      <div style="font-size: 12px; margin-bottom: 10px;">
        <p style="margin: 3px 0;"><strong>Pembayaran:</strong> ${order.payment || "COD"}</p>
        ${order.payment === "Transfer Manual" ? `<p style="margin: 3px 0; font-size: 10px;">⚠️ Tunggu konfirmasi pembayaran</p>` : ""}
      </div>
      
      <div style="text-align: center; font-size: 11px; margin-top: 10px; border-top: 1px dashed #ccc; padding-top: 10px;">
        <p style="margin: 3px 0;">Terima kasih telah berbelanja!</p>
        <p style="margin: 3px 0; color: #666;">Struk ini dicetak ${new Date().toLocaleString("id-ID")}</p>
      </div>
    </div>
  `;

  const printWindow = window.open("", "PRINT", "width=300,height=600");
  printWindow.document.write(receipt);
  printWindow.document.close();
  printWindow.print();
}

document
  .querySelector("#exportJson")
  .addEventListener("click", () =>
    download("regluxco-orders.json", JSON.stringify(orders, null, 2)),
  );
document
  .querySelector("#exportCsv")
  .addEventListener("click", () =>
    download("regluxco-orders.csv", toCsv(orders)),
  );
document.querySelector("#seedOrders").addEventListener("click", () => {
  orders.unshift({
    id: `RX-${Date.now()}`,
    date: new Date().toISOString(),
    status: "proses",
    name: "Raka Demo",
    phone: "081234567890",
    product: products[0]?.name || "Midnight Core Hoodie",
    size: "L",
    color: "Hitam",
    qty: 1,
    total: products[0]?.price || 249000,
    payment: "COD",
    village: "Dago",
    district: "Coblong",
    regency: "Kota Bandung",
    province: "Jawa Barat",
  });
  saveOrders();
  renderOrders();
  renderStats();
});
document.querySelector("#logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem("regluxco_admin");
  location.href = "login.html";
});

// Preview gambar saat file dipilih
document.querySelector("#imageInput").addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      document.querySelector("#previewImg").src = e.target.result;
      document.querySelector("#imagePreview").style.display = "block";
    };
    reader.readAsDataURL(file);
  }
});

// =========================================================================
// RUN/INISIALISASI AWAL HALAMAN
// =========================================================================
loadProducts().then(() => {
  // Pasang event klik ke tombol tambah varian secara aman setelah DOM siap
  document
    .querySelector("#addVariantBtn")
    ?.addEventListener("click", () => createVariantRow());

  // Apply threshold ketika tombol ditekan
  document
    .querySelector("#applyStockThreshold")
    ?.addEventListener("click", () => {
      renderStats();
    });

  // Kosongkan kontainer lalu suntik baris pertama default
  const container = document.querySelector("#variantContainer");
  if (container) {
    container.innerHTML = "";
    createVariantRow();
  }

  renderStats();
  renderProducts();
  renderOrders();
});
