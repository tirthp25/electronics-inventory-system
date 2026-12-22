const tableBody = document.getElementById('tableBody');
const message = document.getElementById('message');

async function loadStats() {
  const stats = await (await fetch('/api/stats')).json();
  document.getElementById('totalItems').textContent = stats.totalItems;
  document.getElementById('totalUnits').textContent = stats.totalUnits;
  document.getElementById('lowStockItems').textContent = stats.lowStockItems;
  document.getElementById('inventoryValue').textContent =
    'Rs. ' + stats.inventoryValue.toLocaleString('en-IN');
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
      <td>${c.minimumStock}</td><td>Rs. ${c.unitPrice}</td><td>${c.location || '-'}</td>
      <td><span class="badge ${c.lowStock ? 'low' : 'ok'}">${c.lowStock ? 'Low Stock' : 'In Stock'}</span></td>
      <td class="actions">
        <button onclick="changeStock(${c.id}, 10)">+10</button>
        <button onclick="changeStock(${c.id}, -1)">Use 1</button>
        <button class="delete" onclick="deleteComponent(${c.id})">Delete</button>
      </td>
    </tr>`).join('') || '<tr><td colspan="8">No components found.</td></tr>';
}

async function refresh() {
  await loadStats();
  await loadComponents();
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
  const formData = new FormData(e.target);
  const body = Object.fromEntries(formData.entries());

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
