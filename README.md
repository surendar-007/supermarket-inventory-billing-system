# Supermarket Inventory & Billing Management System

A full-stack web application designed to simplify and manage the day-to-day operations of a supermarket. The system provides a centralized platform for managing products, monitoring inventory, handling supplier orders, and processing customer sales through a simple billing interface.

The application helps supermarket administrators maintain accurate stock records, manage product purchases, generate invoices, and monitor sales activity efficiently.

## Key Features

### 1. Dashboard
- View an overview of supermarket operations.
- Monitor daily sales revenue and number of bills generated.
- Track total products and low-stock items.
- View pending purchase orders and recent sales.
- Get a simple sales summary.

### 2. Products & Inventory Management
- Add, update, search, and deactivate products.
- Organize products using categories.
- Maintain product details, including SKU, purchase price, selling price, and stock quantity.
- Set minimum stock levels and identify low-stock products.
- Adjust inventory manually when required.
- Maintain a history of stock movements, including purchases, sales, and manual adjustments.

### 3. Supplier & Purchase Order Management
- Maintain supplier information.
- Associate each product with its preferred supplier.
- View products supplied by each supplier and their current stock levels.
- Select multiple products and create a combined purchase order for a supplier.
- Place individual orders directly from low-stock products.
- Track pending and received purchase orders.
- Update inventory only after confirming the delivery of ordered products.

### 4. Billing & Sales Management
- Search products and add them to a billing cart.
- Modify product quantities and remove items from the cart.
- Calculate subtotals, discounts, and final bill amounts.
- Support Cash and UPI payment methods.
- Generate simple, printable supermarket invoices.
- Maintain sales history and view or reprint previous invoices.
- Automatically update stock after a successful sale.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, TypeScript |
| Styling | Tailwind CSS |
| Backend | Python, Flask |
| Database | MongoDB |
| Database Integration | PyMongo |
| API Testing | Postman |
| Backend Testing | Pytest |
| Frontend Testing | Vitest |
| Version Control | Git, GitHub |

## Application Workflow

The system connects the major supermarket operations into one workflow:

1. The administrator manages products, categories, and suppliers.
2. Inventory levels are monitored to identify products that need replenishment.
3. Purchase orders are created and sent to the respective suppliers.
4. When goods are delivered and confirmed, the available stock is updated.
5. Products are added to the billing cart when a sale is made.
6. After successful billing, the system generates an invoice and deducts the sold quantities from inventory.
7. Stock movements and sales records are maintained for future reference.

## Project Structure

The application is organized into two main parts:

- **Backend:** Handles authentication, business logic, REST APIs, database operations, inventory updates, and billing.
- **Frontend:** Provides the administrator interface for managing products, suppliers, orders, inventory, and sales.

## Project Objective

The primary objective of this project is to develop a practical and user-friendly supermarket management system that reduces manual record-keeping, improves inventory accuracy, simplifies supplier ordering, and makes billing operations more efficient.

---