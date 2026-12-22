const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'components.json');

// These two lines let Express read JSON from the browser
// and serve the frontend files from the public folder.
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function readComponents() {
  const data = fs.readFileSync(DATA_FILE, 'utf8');
  return JSON.parse(data);
}

function saveComponents(components) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(components, null, 2));
}

function isLowStock(component) {
  return component.quantity <= component.minimumStock;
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

// POST a new component.
app.post('/api/components', (req, res) => {
  const { name, category, quantity, minimumStock, unitPrice, location } = req.body;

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
  };

  components.push(newComponent);
  saveComponents(components);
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
  res.json({ ...component, lowStock: isLowStock(component) });
});

// DELETE a component.
app.delete('/api/components/:id', (req, res) => {
  const components = readComponents();
  const remaining = components.filter((c) => c.id !== Number(req.params.id));

  if (remaining.length === components.length) {
    return res.status(404).json({ error: 'Component not found.' });
  }

  saveComponents(remaining);
  res.json({ message: 'Component deleted.' });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
