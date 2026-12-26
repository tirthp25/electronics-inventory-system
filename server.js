const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'components.json');
const TRANSACTIONS_FILE = path.join(__dirname, 'data', 'transactions.json');

// These two lines let Express read JSON from the browser
// and serve the frontend files from the public folder.
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function saveJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

const readComponents = () => readJson(DATA_FILE);
const saveComponents = (components) => saveJson(DATA_FILE, components);
const readTransactions = () => readJson(TRANSACTIONS_FILE);

function isLowStock(component) {
  return component.quantity <= component.minimumStock;
}

// Every stock change is saved in history, like a real inventory register.
function logTransaction(type, component, change, note) {
  const transactions = readTransactions();
  transactions.unshift({
    id: Date.now(),
    type,
    componentName: component.name,
    change,
    quantityAfter: component.quantity,
    note,
    createdAt: new Date().toISOString(),
  });
  saveJson(TRANSACTIONS_FILE, transactions.slice(0, 100));
}

// GET all components. Search, category and low-stock filters are optional.
app.get('/api/components', (req, res) => {
  let components = readComponents();
  const { search = '', category = '', lowStock = '' } = req.query;

  if (search) {
    components = components.filter((c) =>
      c.name.toLowerCase().includes(search.toLowerCase())
    );
  }
  if (category) {
    components = components.filter((c) => c.category === category);
  }
  if (lowStock === 'true') {
    components = components.filter(isLowStock);
  }

  res.json(components.map((c) => ({ ...c, lowStock: isLowStock(c) })));
});

// GET dashboard numbers: total items, total units, low-stock count, stock value.
app.get('/api/stats', (req, res) => {
  const components = readComponents();
  res.json({
    totalItems: components.length,
    totalUnits: components.reduce((sum, c) => sum + c.quantity, 0),
    lowStockItems: components.filter(isLowStock).length,
    inventoryValue: components.reduce(
      (sum, c) => sum + c.quantity * c.unitPrice,
      0
    ),
  });
});

// GET analytics: category totals, stock health and smart reorder suggestions.
// Reorder rule: order enough stock to reach 2x the minimum stock level.
app.get('/api/analytics', (req, res) => {
  const components = readComponents();
  const categoryTotals = {};

  components.forEach((c) => {
    categoryTotals[c.category] = (categoryTotals[c.category] || 0) + c.quantity;
  });

  const healthyItems = components.filter((c) => !isLowStock(c)).length;
  const reorderList = components.filter(isLowStock).map((c) => {
    const suggestedOrder = c.minimumStock * 2 - c.quantity;
    return {
      name: c.name,
      supplier: c.supplier || '-',
      quantity: c.quantity,
      minimumStock: c.minimumStock,
      suggestedOrder,
      estimatedCost: suggestedOrder * c.unitPrice,
    };
  });

  res.json({
    categoryTotals,
    stockHealthPercent: components.length
      ? Math.round((healthyItems / components.length) * 100)
      : 100,
    reorderList,
    totalReorderCost: reorderList.reduce((sum, r) => sum + r.estimatedCost, 0),
  });
});

// GET recent stock activity history.
app.get('/api/transactions', (req, res) => {
  res.json(readTransactions().slice(0, 10));
});

// GET a CSV report that can be opened in Excel.
app.get('/api/export.csv', (req, res) => {
  const rows = [
    ['Name', 'Category', 'Quantity', 'Minimum Stock', 'Unit Price', 'Location', 'Supplier', 'Status'],
    ...readComponents().map((c) => [
      c.name, c.category, c.quantity, c.minimumStock, c.unitPrice,
      c.location || '', c.supplier || '', isLowStock(c) ? 'Low Stock' : 'In Stock',
    ]),
  ];
  const csv = rows
    .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="inventory-report.csv"');
  res.send(csv);
});

// POST a new component.
app.post('/api/components', (req, res) => {
  const { name, category, quantity, minimumStock, unitPrice, location, supplier } = req.body;

  if (!name || !category || quantity < 0 || minimumStock < 0 || unitPrice < 0) {
    return res.status(400).json({ error: 'Please fill all fields with valid values.' });
  }

  const components = readComponents();
  const newComponent = {
    id: Date.now(),
    name: name.trim(),
    category,
    quantity: Number(quantity),
    minimumStock: Number(minimumStock),
    unitPrice: Number(unitPrice),
    location: (location || '').trim(),
    supplier: (supplier || '').trim(),
  };

  components.push(newComponent);
  saveComponents(components);
  logTransaction('ADDED', newComponent, newComponent.quantity, 'New component added');
  res.status(201).json(newComponent);
});

// PUT: increase or decrease stock. Example body: { "change": -5 } means 5 units used.
app.put('/api/components/:id/stock', (req, res) => {
  const components = readComponents();
  const component = components.find((c) => c.id === Number(req.params.id));

  if (!component) {
    return res.status(404).json({ error: 'Component not found.' });
  }

  const change = Number(req.body.change);
  if (!change) {
    return res.status(400).json({ error: 'Change value is required.' });
  }
  if (component.quantity + change < 0) {
    return res.status(400).json({ error: 'Stock cannot go below zero.' });
  }

  component.quantity += change;
  saveComponents(components);
  logTransaction(
    change > 0 ? 'STOCK_IN' : 'STOCK_OUT',
    component,
    change,
    change > 0 ? 'Stock received' : 'Used in production'
  );
  res.json({ ...component, lowStock: isLowStock(component) });
});

// DELETE a component.
app.delete('/api/components/:id', (req, res) => {
  const components = readComponents();
  const component = components.find((c) => c.id === Number(req.params.id));
  const remaining = components.filter((c) => c.id !== Number(req.params.id));

  if (!component) {
    return res.status(404).json({ error: 'Component not found.' });
  }

  saveComponents(remaining);
  logTransaction('DELETED', component, -component.quantity, 'Component deleted');
  res.json({ message: 'Component deleted.' });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
