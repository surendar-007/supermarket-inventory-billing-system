from datetime import datetime, timezone
from bson import ObjectId

def _validate_object_id(value, field_name):
    try:
        return ObjectId(str(value))
    except Exception as error:
        raise ValueError(f"Valid {field_name} is required.") from error

def _validate_non_negative_integer(value, field_name):
    if isinstance(value, bool) or not isinstance(value, int) or value < 0:
        raise ValueError(f"{field_name} must be a non-negative integer.")
    return value

def build_product(data):
    name = str(data.get("name", "")).strip()
    sku = str(data.get("sku", "")).strip().upper()
    
    if not name:
        raise ValueError("Product name is required.")

    if len(name) > 120:
        raise ValueError("Product name cannot exceed 120 characters.")

    if not sku:
        raise ValueError("Product SKU is required.")

    if len(sku) > 40:
        raise ValueError("Product SKU cannot exceed 40 characters.")

    category_id = _validate_object_id(
        data.get("category_id"), "category ID"
    )
    supplier_id = _validate_object_id(
        data.get("supplier_id"), "supplier ID"
    )

    purchase_price = _validate_non_negative_integer(
        data.get("purchase_price_paise"), "Purchase price"
    )
    selling_price = _validate_non_negative_integer(
        data.get("selling_price_paise"), "Selling price"
    )
    stock = _validate_non_negative_integer(
        data.get("stock_quantity"), "Stock quantity"
    )
    minimum_stock = _validate_non_negative_integer(
        data.get("min_stock_level"), "Minimum stock level"
    )

    category_name = str(data.get("category_name", "")).strip()
    supplier_name = str(data.get("supplier_name", "")).strip()

    return {
        "name": name,
        "sku": sku,
        "category_id": category_id,
        "category_name": category_name,
        "supplier_id": supplier_id,
        "supplier_name": supplier_name,
        "purchase_price_paise": purchase_price,
        "selling_price_paise": selling_price,
        "stock_quantity": stock,
        "min_stock_level": minimum_stock,
        "active": True,
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
