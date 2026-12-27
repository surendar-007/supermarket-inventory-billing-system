from datetime import datetime, timezone
from bson import ObjectId


def build_sale(data, products, invoice_number):
    if not isinstance(data, dict):
        raise ValueError("A valid sale request is required.")

    items_data = data.get("items")

    if not isinstance(items_data, list) or not items_data:
        raise ValueError("The cart must contain at least one product.")

    payment_method = data.get("payment_method")

    if payment_method not in ("cash", "upi"):
        raise ValueError("Payment method must be cash or upi.")

    seen_product_ids = set()
    sale_items = []
    subtotal_paise = 0

    for item in items_data:
        if not isinstance(item, dict):
            raise ValueError("Each cart item must be an object.")

        try:
            product_id = ObjectId(str(item.get("product_id")))
        except Exception as exc:
            raise ValueError("A valid product ID is required.") from exc

        if product_id in seen_product_ids:
            raise ValueError("A product can only appear once in the cart.")

        seen_product_ids.add(product_id)

        quantity = item.get("quantity")

        if (
            isinstance(quantity, bool)
            or not isinstance(quantity, int)
            or quantity <= 0
        ):
            raise ValueError("Product quantities must be positive whole numbers.")

        product = products.get(str(product_id))

        if product is None:
            raise LookupError("One or more products are unavailable.")

        price = product.get("selling_price_paise")

        if isinstance(price, bool) or not isinstance(price, int) or price < 0:
            raise ValueError("A product has an invalid selling price.")

        line_total = price * quantity
        subtotal_paise += line_total

        sale_items.append({
            "product_id": product_id,
            "product_name": product["name"],
            "sku": product.get("sku", ""),
            "quantity": quantity,
            "unit_price_paise": price,
            "line_total_paise": line_total
        })

    discount_paise = data.get("discount_paise", 0)

    if (
        isinstance(discount_paise, bool)
        or not isinstance(discount_paise, int)
        or discount_paise < 0
    ):
        raise ValueError("Discount must be a non-negative whole number in paise.")

    if discount_paise > subtotal_paise:
        raise ValueError("Discount cannot exceed the subtotal.")

    now = datetime.now(timezone.utc)

    return {
        "invoice_number": invoice_number,
        "items": sale_items,
        "subtotal_paise": subtotal_paise,
        "discount_paise": discount_paise,
        "total_paise": subtotal_paise - discount_paise,
        "payment_method": payment_method,
        "status": "completed",
        "created_at": now
    }
