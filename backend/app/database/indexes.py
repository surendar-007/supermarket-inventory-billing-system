def create_indexes(database):
    """Create indexes required by the supermarket database."""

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

    return True
