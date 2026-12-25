from datetime import datetime, timezone
from uuid import uuid4

from bson import ObjectId
from pymongo.errors import PyMongoError

from app.database.connection import get_database, get_mongo_client
from app.models.purchase_order import build_purchase_order


def create_purchase_order(data):
    if not isinstance(data, dict):
        raise ValueError("A valid request body is required.")

    try:
        supplier_id = ObjectId(str(data.get("supplier_id")))
    except Exception as exc:
        raise ValueError("A valid supplier ID is required.") from exc

    database = get_database()

    supplier = database.suppliers.find_one({
        "_id": supplier_id,
        "active": True
    })

    if supplier is None:
        raise LookupError("Active supplier not found.")

    items = data.get("items")
    if not isinstance(items, list) or not items:
        raise ValueError("At least one product is required.")

    product_ids = []
    for item in items:
        if not isinstance(item, dict):
            raise ValueError("Each order item must be an object.")
        try:
            product_ids.append(ObjectId(str(item.get("product_id"))))
        except Exception as exc:
            raise ValueError("A valid product ID is required.") from exc

    if len(set(product_ids)) != len(product_ids):
        raise ValueError("A product can only appear once in an order.")

    product_documents = list(database.products.find({
        "_id": {"$in": product_ids},
        "supplier_id": supplier_id,
        "active": True
    }))

    products = {
        str(product["_id"]): product
        for product in product_documents
    }

    order_number = (
        "PO-"
        + datetime.now(timezone.utc).strftime("%Y%m%d")
        + "-"
        + uuid4().hex[:8].upper()
    )

    order_data = dict(data)
    order_data["order_number"] = order_number

    purchase_order = build_purchase_order(
        order_data,
        supplier,
        products
    )

    result = database.purchase_orders.insert_one(purchase_order)
    return database.purchase_orders.find_one({"_id": result.inserted_id})


def get_purchase_orders(status=None):
    database = get_database()
    query = {}

    if status:
        if status not in ("pending", "received"):
            raise ValueError("Status must be pending or received.")
        query["status"] = status

    return list(
        database.purchase_orders.find(query).sort("created_at", -1)
    )


def get_purchase_order(order_id):
    try:
        object_id = ObjectId(str(order_id))
    except Exception as exc:
        raise ValueError("Invalid purchase order ID.") from exc

    purchase_order = get_database().purchase_orders.find_one({
        "_id": object_id
    })

    if purchase_order is None:
        raise LookupError("Purchase order not found.")

    return purchase_order


def receive_purchase_order(order_id):
    try:
        purchase_order_id = ObjectId(str(order_id))
    except Exception as exc:
        raise ValueError("Invalid purchase order ID.") from exc

    database = get_database()
    client = get_mongo_client()

    def receive_transaction(session):
        order = database.purchase_orders.find_one(
            {"_id": purchase_order_id},
            session=session
        )

        if order is None:
            raise LookupError("Purchase order not found.")

        if order["status"] == "received":
            raise ValueError("This purchase order has already been received.")

        if order["status"] != "pending":
            raise ValueError("Only pending purchase orders can be received.")

        now = datetime.now(timezone.utc)

        update_result = database.purchase_orders.update_one(
            {
                "_id": purchase_order_id,
                "status": "pending"
            },
            {
                "$set": {
                    "status": "received",
                    "received_at": now,
                    "updated_at": now
                }
            },
            session=session
        )

        if update_result.modified_count != 1:
            raise ValueError("This purchase order has already been received.")

        for item in order["items"]:
            product_result = database.products.update_one(
                {
                    "_id": item["product_id"],
                    "active": True
                },
                {
                    "$inc": {
                        "stock_quantity": item["quantity"]
                    },
                    "$set": {
                        "updated_at": now
                    }
                },
                session=session
            )

            if product_result.modified_count != 1:
                raise LookupError(
                    "A product in this order is unavailable. Delivery was not processed."
                )

            database.stock_movements.insert_one(
                {
                    "product_id": item["product_id"],
                    "product_name": item["product_name"],
                    "movement_type": "purchase",
                    "quantity_change": item["quantity"],
                    "note": f"Received purchase order {order['order_number']}",
                    "reference_type": "purchase_order",
                    "reference_id": purchase_order_id,
                    "created_at": now
                },
                session=session
            )

        return database.purchase_orders.find_one(
            {"_id": purchase_order_id},
            session=session
        )

    try:
        with client.start_session() as session:
            return session.with_transaction(receive_transaction)
    except (LookupError, ValueError):
        raise
    except PyMongoError as exc:
        raise RuntimeError(f"Could not receive purchase order: {exc}") from exc
