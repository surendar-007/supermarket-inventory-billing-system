# Supermarket Inventory & Billing Management System

A full-stack web application designed to simplify the day-to-day operations of a supermarket. It provides a centralized platform for managing products, monitoring inventory, handling supplier orders, processing customer sales, and generating reports.

The system helps supermarket administrators maintain accurate stock records, manage purchases, generate invoices, and monitor sales activity efficiently.

## Key Features

### 1. Dashboard
- Overview of supermarket operations.
- Daily sales revenue and bill count.
- Active products and low-stock alerts.
- Pending purchase orders and recent sales.
- Weekly sales activity.

### 2. Products & Inventory Management
- Add, update, search, and deactivate products.
- Manage product categories.
- Maintain SKU, purchase price, selling price, and stock quantity.
- Set minimum stock levels.
- Perform manual stock adjustments.
- View stock movement history.

### 3. Supplier Management
- Add and manage supplier details.
- Associate preferred suppliers with products.
- View products supplied by each supplier.

### 4. Purchase Order Management
- Create purchase orders with multiple products.
- Track pending and received orders.
- Update inventory automatically when orders are received.

### 5. Billing & Sales Management
- Search products and add them to the billing cart.
- Modify product quantities and remove items.
- Calculate subtotal, discount, and final bill amount.
- Support cash and UPI payment methods.
- Generate and print invoices.
- View and print previous invoices.
- Automatically update stock after successful sales.

### 6. Stock Movement Management
- Track stock movements from purchases and sales.
- Record manual stock adjustments.
- View stock movement history.

### 7. Reports & Analytics
- Generate reports for selected date ranges.
- View total revenue, bill count, and average bill value.
- Identify best-selling products.
- View daily sales summaries.
- Check inventory valuation and low-stock products.

## Technology Stack

- **Frontend:** React, TypeScript
- **Styling:** Tailwind CSS
- **Backend:** Python, Flask
- **Database:** MongoDB
- **Database Integration:** PyMongo
- **Backend Testing:** Pytest
- **Version Control:** Git, GitHub

## Application Workflow

1. The administrator manages products, categories, and supplier details.
2. Inventory quantities and minimum stock levels are maintained.
3. Purchase orders are created for products from suppliers.
4. Received purchase orders automatically update stock quantities.
5. Products are searched and added to the billing cart during sales.
6. Invoices are generated after successful billing, and stock quantities are reduced.
7. Purchase, sales, and manual stock changes are recorded in stock movements.
8. Dashboard and reports provide an overview of sales and inventory performance.

## Project Structure

```text
supermarket-inventory-billing-system/
├── backend/
│   ├── app/
│   │   ├── config/
│   │   ├── database/
│   │   ├── models/
│   │   ├── routes/
│   │   └── services/
│   ├── tests/
│   ├── .env.example
│   ├── requirements.txt
│   └── run.py
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── layouts/
│   │   ├── pages/
│   │   └── services/
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
└── README.md
```

## Installation and Setup

### Prerequisites
- Python
- Node.js and npm
- MongoDB
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/surendar-007/supermarket-inventory-billing-system.git
cd supermarket-inventory-billing-system
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv
```

Activate the virtual environment in Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file using `.env.example` and configure:

```env
SECRET_KEY=your-secret-key
MONGO_URI=your-mongodb-connection-string
DATABASE_NAME=supermarket_db
```

Start the backend:

```bash
python run.py
```

Backend runs at `http://127.0.0.1:5000`.

### 3. Frontend Setup

Open a new terminal:

```bash
cd frontend
npm install
```

Create a `.env` file using `.env.example` and configure:

```env
VITE_API_BASE_URL=http://127.0.0.1:5000/api
```

Start the frontend:

```bash
npm run dev
```

Frontend runs at `http://localhost:5173`.

## Running Tests

Run backend tests from the `backend` directory:

```bash
python -m pytest -v
```

Run the frontend production build from the `frontend` directory:

```bash
npm run build
```

## Project Objective

The objective of this project is to develop a practical supermarket management system that reduces manual recordkeeping, improves inventory accuracy, simplifies supplier and purchase order management, and makes billing and sales tracking more efficient.