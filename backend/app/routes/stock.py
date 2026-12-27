
from flask import Blueprint, jsonify, request

from app.database.connection import get_database
from app.services.stock_service import adjust_stock
from app.routes.resources import response_document, get_id, error

stock_bp = Blueprint("stock", __name__)


@stock_bp.route("/stock-movements", methods=["GET"])
def all_stock_movements():
    database = get_database()

    movements = database.stock_movements.find().sort(
        "created_at", -1
    ).limit(500)

    return jsonify({
        "success": True,
        "data": [response_document(item) for item in movements]
    }), 200


@stock_bp.route("/products/<product_id>/stock-adjustments", methods=["POST"])
def manual_stock_adjustment(product_id):
    data = request.get_json(silent=True) or {}

    try:
        result = adjust_stock(
            product_id,
            data.get("quantity_change"),
            data.get("note", "")
        )

        return jsonify({
            "success": True,
            "message": "Stock adjusted successfully.",
            "data": result
        }), 200

    except ValueError as exc:
        return error(str(exc), 400)
    except LookupError as exc:
        return error(str(exc), 404)
    except RuntimeError as exc:
        return error(str(exc), 503)


@stock_bp.route("/products/low-stock", methods=["GET"])
def low_stock_products():
    database = get_database()

    products = database.products.find({
        "active": True,
        "$expr": {
            "$lte": ["$stock_quantity", "$min_stock_level"]
        }
    }).sort("stock_quantity", 1)

    return jsonify({
        "success": True,
        "data": [response_document(item) for item in products]
    }), 200


@stock_bp.route("/products/<product_id>/stock-movements", methods=["GET"])
def product_stock_history(product_id):
    object_id = get_id(product_id)

    if object_id is None:
        return error("Invalid product ID.", 400)

    database = get_database()

    product = database.products.find_one({"_id": object_id})

    if not product:
        return error("Product not found.", 404)

    movements = database.stock_movements.find({
        "product_id": object_id
    }).sort("created_at", -1)

    return jsonify({
        "success": True,
        "data": [response_document(item) for item in movements]
    }), 200
