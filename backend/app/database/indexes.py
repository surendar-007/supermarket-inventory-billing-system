def create_indexes(database):
    database.categories.create_index(
        "name",
        unique=True,
        name="unique_category_name"
    )

    database.products.create_index(
        "sku",
        unique=True,
        name="unique_product_sku"
    )

    database.products.create_index(
        [("category_id", 1)],
        name="products_by_category"
    )

    database.products.create_index(
        [("supplier_id", 1)],
        name="products_by_supplier"
    )

    database.products.create_index(
        [("active", 1), ("stock_quantity", 1)],
        name="active_products_by_stock"
    )

    database.stock_movements.create_index(
        [("product_id", 1), ("created_at", -1)],
        name="stock_movements_by_product"
    )

    database.purchase_orders.create_index(
        "order_number",
        unique=True,
        name="unique_purchase_order_number"
    )

    database.purchase_orders.create_index(
        [("status", 1), ("created_at", -1)],
        name="purchase_orders_by_status"
    )

    database.purchase_orders.create_index(
        [("supplier_id", 1), ("created_at", -1)],
        name="purchase_orders_by_supplier"
    )

    database.sales.create_index(
        "invoice_number",
        unique=True,
        name="unique_invoice_number"
    )

    database.sales.create_index(
        [("created_at", -1)],
        name="sales_by_date"
    )

    return True
