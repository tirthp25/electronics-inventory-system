# Electronics Inventory System

**Live demo:** https://tirthp25.github.io/electronics-inventory-system/

A simple full-stack web application built with **Node.js and Express** to manage electronic components in a small store or manufacturing unit.

I built this project to learn how a real full-stack application works: a frontend sends requests to a backend API, the backend checks the data, saves it, and sends a response back.

> The components in `data/components.json` are sample data for learning and demonstration.

## Features

- Dashboard showing total items, total units, low-stock items, inventory value and stock-health percentage
- Category stock chart
- Smart reorder alerts with suggested order quantity, supplier and estimated cost
- Recent stock activity history for every stock in/out change
- Export inventory report as a CSV file for Excel
- Add a new electronic component with category, quantity, minimum stock, price, rack location and supplier
- Search components by name
- Filter by category
- See only low-stock components
- Increase stock when new material arrives (`+10`)
- Decrease stock when a component is used in production (`Use 1`)
- Delete a component
- Automatic **Low Stock** warning when quantity is equal to or below the minimum stock level

## Tech Stack

- **Backend:** Node.js, Express
- **Frontend:** HTML, CSS, JavaScript
- **Data storage:** JSON file (`data/components.json`)
- **API style:** REST API with GET, POST, PUT and DELETE

## How to Run

```bash
npm install
npm start
```

Then open:

```text
http://localhost:3000
```

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/components` | Get all components, with optional search/filter |
| GET | `/api/stats` | Get dashboard totals |
| GET | `/api/analytics` | Get category totals, stock health and reorder suggestions |
| GET | `/api/transactions` | Get recent stock activity history |
| GET | `/api/export.csv` | Download inventory report as CSV |
| POST | `/api/components` | Add a new component |
| PUT | `/api/components/:id/stock` | Increase or decrease stock |
| DELETE | `/api/components/:id` | Delete a component |

Example: using 5 units of a component sends this request body:

```json
{ "change": -5 }
```

## Project Structure

```text
electronics-inventory-system/
|-- server.js              Backend API and server
|-- package.json           Project details and dependencies
|-- data/
|   |-- components.json    Sample component data
|   `-- transactions.json  Stock activity history
|-- docs/
|   `-- index.html         Live demo page for GitHub Pages
`-- public/
    |-- index.html         Page structure
    |-- style.css          Page design
    `-- app.js             Frontend logic and API calls
```

## What I Learned

- How Express routes handle GET, POST, PUT and DELETE requests
- How the frontend uses `fetch()` to talk to the backend
- How to validate data before saving it, for example stock cannot go below zero
- How to calculate dashboard values from stored data
- How a low-stock rule can help a company order material before it finishes

## Future Improvements

- Replace the JSON file with MySQL or PostgreSQL
- Add login for admin and store staff
- Add supplier details and purchase history
- Export a low-stock report to Excel or PDF
- Add barcode scanning for faster stock entry

## Author

**Tirth Patel** — B.Tech CSE, GSFC University
