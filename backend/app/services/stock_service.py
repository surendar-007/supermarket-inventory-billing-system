from datetime import datetime, timezone

from bson import ObjectId
from pymongo.errors import PyMongoError

from app.database.connection import get_database, get_mongo_client


def adjust_stock(product_id, quantity_change, note):
    if not ObjectId.is_valid(str(product_id)):
        raise ValueError("Invalid product ID.")

    if (
        isinstance(quantity_change, bool)
        or not isinstance(quantity_change, int)
        or quantity_change == 0
    ):
        raise ValueError("Quantity change must be a non-zero integer.")

    if not isinstance(note, str) or not note.strip():
        raise ValueError("Adjustment note is required.")

    database = get_database()
    client = get_mongo_client()
    object_id = ObjectId(str(product_id))

    def transaction(session):
        product_filter = {
            "_id": object_id,
            "active": True
        }

        if quantity_change < 0:
            product_filter["stock_quantity"] = {
                "$gte": abs(quantity_change)
            }

        result = database.products.update_one(
            product_filter,
            {
                "$inc": {"stock_quantity": quantity_change},
                "$set": {"updated_at": datetime.now(timezone.utc)}
            },
            session=session
        )

        if result.matched_count == 0:
            product = database.products.find_one(
                {"_id": object_id},
                session=session
            )

            if not product or not product.get("active", False):
                raise LookupError("Active product not found.")

            raise ValueError("Insufficient stock. Stock cannot be negative.")

        product = database.products.find_one(
            {"_id": object_id},
            session=session
        )

        movement = {
            "product_id": object_id,
            "product_name": product["name"],
            "movement_type": "manual_adjustment",
            "quantity_change": quantity_change,
            "reference_type": "manual_adjustment",
            "reference_id": None,
            "note": note.strip(),
            "created_at": datetime.now(timezone.utc)
        }

        database.stock_movements.insert_one(
            movement,
            session=session
        )

        return {
            "product_id": str(object_id),
            "product_name": product["name"],
            "stock_quantity": product["stock_quantity"],
            "quantity_change": quantity_change
        }

    try:
        with client.start_session() as session:
            return session.with_transaction(transaction)

    except (ValueError, LookupError):
        raise
    except PyMongoError as exc:
        raise RuntimeError(f"Stock adjustment failed: {exc}") from exc
