const tableBody = document.getElementById('tableBody');
const message = document.getElementById('message');
const money = (value) => 'Rs. ' + Number(value).toLocaleString('en-IN');

async function loadStats() {
  const stats = await (await fetch('/api/stats')).json();
  document.getElementById('totalItems').textContent = stats.totalItems;
  document.getElementById('totalUnits').textContent = stats.totalUnits;
  document.getElementById('lowStockItems').textContent = stats.lowStockItems;
  document.getElementById('inventoryValue').textContent = money(stats.inventoryValue);
}

async function loadAnalytics() {
  const data = await (await fetch('/api/analytics')).json();
  document.getElementById('stockHealth').textContent = data.stockHealthPercent + '%';

  const entries = Object.entries(data.categoryTotals);
  const max = Math.max(...entries.map(([, total]) => total), 1);
  document.getElementById('categoryChart').innerHTML = entries.map(([category, total]) => `
    <div class="bar-row">
      <span>${category}</span>
      <div class="bar-track"><div class="bar-fill" style="width:${(total / max) * 100}%"></div></div>
      <strong>${total}</strong>
    </div>`).join('');

  document.getElementById('reorderList').innerHTML = data.reorderList.length
    ? data.reorderList.map((r) => `
      <div class="alert-item">
        <strong>${r.name}</strong> — only ${r.quantity} left (minimum ${r.minimumStock})<br>
        <span class="muted">Suggested order: <b>${r.suggestedOrder} units</b> from ${r.supplier} · Estimated cost: <b>${money(r.estimatedCost)}</b></span>
      </div>`).join('') +
      `<p><b>Total reorder cost: ${money(data.totalReorderCost)}</b></p>`
    : '<p class="empty">All stock levels are healthy.</p>';
}

async function loadActivity() {
  const items = await (await fetch('/api/transactions')).json();
  document.getElementById('activityList').innerHTML = items.length
    ? items.map((t) => `
      <div class="activity-item">
        <b>${t.type.replace('_', ' ')}</b> · ${t.componentName} ·
        ${t.change > 0 ? '+' : ''}${t.change} units · Stock after: ${t.quantityAfter}
        <span class="muted">(${t.note})</span>
      </div>`).join('')
    : '<p class="muted">No stock activity yet.</p>';
}

async function loadComponents() {
  const search = document.getElementById('search').value;
  const category = document.getElementById('categoryFilter').value;
  const lowStock = document.getElementById('lowStockOnly').checked;

  const params = new URLSearchParams({ search, category, lowStock });
  const components = await (await fetch('/api/components?' + params)).json();

  tableBody.innerHTML = components.map((c) => `
    <tr>
      <td>${c.name}</td><td>${c.category}</td><td>${c.quantity}</td>
      <td>${c.minimumStock}</td><td>${money(c.unitPrice)}</td>
      <td>${c.location || '-'}</td><td>${c.supplier || '-'}</td>
      <td><span class="badge ${c.lowStock ? 'low' : 'ok'}">${c.lowStock ? 'Low Stock' : 'In Stock'}</span></td>
      <td class="actions">
        <button onclick="changeStock(${c.id}, 10)">+10</button>
        <button onclick="changeStock(${c.id}, -1)">Use 1</button>
        <button class="delete" onclick="deleteComponent(${c.id})">Delete</button>
      </td>
    </tr>`).join('') || '<tr><td colspan="9">No components found.</td></tr>';
}

async function refresh() {
  await Promise.all([loadStats(), loadAnalytics(), loadActivity(), loadComponents()]);
}

async function changeStock(id, change) {
  const res = await fetch(`/api/components/${id}/stock`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ change }),
  });
  const data = await res.json();
  message.textContent = res.ok ? 'Stock updated.' : data.error;
  refresh();
}

async function deleteComponent(id) {
  if (!confirm('Delete this component?')) return;
  await fetch(`/api/components/${id}`, { method: 'DELETE' });
  message.textContent = 'Component deleted.';
  refresh();
}

document.getElementById('addForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(e.target).entries());

  const res = await fetch('/api/components', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  message.textContent = res.ok ? 'Component added successfully.' : data.error;
  if (res.ok) e.target.reset();
  refresh();
});

['search', 'categoryFilter', 'lowStockOnly'].forEach((id) =>
  document.getElementById(id).addEventListener('input', loadComponents)
);

refresh();
