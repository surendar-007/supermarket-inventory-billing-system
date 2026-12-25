from datetime import datetime, timezone
from bson import ObjectId


def build_purchase_order(data, supplier, products):
    items_data = data.get("items")

    if not isinstance(items_data, list) or not items_data:
        raise ValueError("At least one product is required.")

    seen_product_ids = set()
    order_items = []
    total_paise = 0

    for item in items_data:
        if not isinstance(item, dict):
            raise ValueError("Each order item must be an object.")

        product_id = item.get("product_id")
        quantity = item.get("quantity")

        try:
            product_id = ObjectId(str(product_id))
        except Exception as exc:
            raise ValueError("A valid product ID is required.") from exc

        if product_id in seen_product_ids:
            raise ValueError("A product can only appear once in an order.")

        seen_product_ids.add(product_id)

        if isinstance(quantity, bool) or not isinstance(quantity, int) or quantity <= 0:
            raise ValueError("Product quantities must be positive whole numbers.")

        product = products.get(str(product_id))
        if product is None:
            raise LookupError("One or more products are unavailable or do not belong to this supplier.")

        price = product.get("purchase_price_paise")
        if isinstance(price, bool) or not isinstance(price, int) or price < 0:
            raise ValueError("A product has an invalid purchase price.")

        line_total = price * quantity
        total_paise += line_total

        order_items.append({
            "product_id": product_id,
            "product_name": product["name"],
            "sku": product.get("sku", ""),
            "quantity": quantity,
            "purchase_price_paise": price,
            "line_total_paise": line_total
        })

    now = datetime.now(timezone.utc)

    return {
        "order_number": data["order_number"],
        "supplier_id": supplier["_id"],
        "supplier_name": supplier["name"],
        "supplier_phone": supplier.get("phone", ""),
        "supplier_address": supplier.get("address", ""),
        "items": order_items,
        "total_paise": total_paise,
        "status": "pending",
        "created_at": now,
        "updated_at": now,
        "received_at": None
    }
