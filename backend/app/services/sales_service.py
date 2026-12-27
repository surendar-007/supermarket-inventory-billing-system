from datetime import datetime, timezone
from uuid import uuid4

from bson import ObjectId
from pymongo.errors import PyMongoError

from app.database.connection import get_database, get_mongo_client
from app.models.sale import build_sale


def search_billing_products(search=""):
    database = get_database()

    query = {"active": True}

    if search:
        search = search.strip()
        if search:
            query["$or"] = [
                {"name": {"$regex": search, "$options": "i"}},
                {"sku": {"$regex": search, "$options": "i"}}
            ]

    products = list(
        database.products.find(query).sort("name", 1).limit(50)
    )

    return products


def complete_sale(data):
    if not isinstance(data, dict):
        raise ValueError("A valid sale request is required.")

    items = data.get("items")

    if not isinstance(items, list) or not items:
        raise ValueError("The cart must contain at least one product.")

    product_ids = []

    for item in items:
        if not isinstance(item, dict):
            raise ValueError("Each cart item must be an object.")

        try:
            product_ids.append(ObjectId(str(item.get("product_id"))))
        except Exception as exc:
            raise ValueError("A valid product ID is required.") from exc

    if len(set(product_ids)) != len(product_ids):
        raise ValueError("A product can only appear once in the cart.")

    database = get_database()
    client = get_mongo_client()

    invoice_number = (
        "INV-"
        + datetime.now(timezone.utc).strftime("%Y%m%d")
        + "-"
        + uuid4().hex[:8].upper()
    )

    def sale_transaction(session):
        products_found = list(
            database.products.find(
                {
                    "_id": {"$in": product_ids},
                    "active": True
                },
                session=session
            )
        )

        products = {
            str(product["_id"]): product
            for product in products_found
        }

        sale = build_sale(data, products, invoice_number)

        # Deduct stock only when the sale is being completed.
        for item in sale["items"]:
            stock_result = database.products.update_one(
                {
                    "_id": item["product_id"],
                    "active": True,
                    "stock_quantity": {"$gte": item["quantity"]}
                },
                {
                    "$inc": {
                        "stock_quantity": -item["quantity"]
                    },
                    "$set": {
                        "updated_at": datetime.now(timezone.utc)
                    }
                },
                session=session
            )

            if stock_result.modified_count != 1:
                raise ValueError(
                    f"Insufficient stock for {item['product_name']}."
                )

        sale_result = database.sales.insert_one(
            sale,
            session=session
        )

        sale_id = sale_result.inserted_id
        now = datetime.now(timezone.utc)

        # Record every stock deduction.
        for item in sale["items"]:
            database.stock_movements.insert_one(
                {
                    "product_id": item["product_id"],
                    "product_name": item["product_name"],
                    "movement_type": "sale",
                    "quantity_change": -item["quantity"],
                    "note": f"Sale invoice {invoice_number}",
                    "reference_type": "sale",
                    "reference_id": sale_id,
                    "created_at": now
                },
                session=session
            )

        return database.sales.find_one(
            {"_id": sale_id},
            session=session
        )

    try:
        with client.start_session() as session:
            return session.with_transaction(sale_transaction)
    except (ValueError, LookupError):
        raise
    except PyMongoError as exc:
        raise RuntimeError(f"Could not complete sale: {exc}") from exc


def get_sales():
    database = get_database()

    return list(
        database.sales.find().sort("created_at", -1).limit(100)
    )


def get_sale_by_invoice(invoice_number):
    if not invoice_number or not invoice_number.strip():
        raise ValueError("Invoice number is required.")

    sale = get_database().sales.find_one({
        "invoice_number": invoice_number.strip().upper()
    })

    if sale is None:
        raise LookupError("Invoice not found.")

    return sale
