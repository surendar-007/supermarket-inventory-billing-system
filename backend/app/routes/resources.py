from datetime import datetime, timezone

from bson import ObjectId
from flask import Blueprint, jsonify, request
from pymongo.errors import DuplicateKeyError

from app.database.connection import get_database
from app.models.category import build_category
from app.models.supplier import build_supplier
from app.models.product import build_product

resources_bp = Blueprint("resources", __name__)


def serialize(value):
    if isinstance(value, ObjectId):
        return str(value)
    if isinstance(value, datetime):
        return value.isoformat()
    if isinstance(value, list):
        return [serialize(item) for item in value]
    if isinstance(value, dict):
        return {key: serialize(item) for key, item in value.items()}
    return value


def response_document(document):
    if document is None:
        return None
    document = dict(document)
    document["id"] = str(document.pop("_id"))
    return serialize(document)


def error(message, status):
    return jsonify({"success": False, "message": message}), status


def get_id(value):
    if not ObjectId.is_valid(value):
        return None
    return ObjectId(value)


# ---------------- CATEGORIES ----------------

@resources_bp.route("/categories", methods=["GET"])
def list_categories():
    database = get_database()
    include_inactive = request.args.get("include_inactive") == "true"
    query = {} if include_inactive else {"active": True}

    documents = [
        response_document(item)
        for item in database.categories.find(query).sort("name", 1)
    ]

    return jsonify({"success": True, "data": documents}), 200


@resources_bp.route("/categories", methods=["POST"])
def create_category():
    data = request.get_json(silent=True) or {}

    try:
        category = build_category(data)
        result = get_database().categories.insert_one(category)
        category["_id"] = result.inserted_id

        return jsonify({
            "success": True,
            "message": "Category created successfully.",
            "data": response_document(category)
        }), 201

    except ValueError as exc:
        return error(str(exc), 400)
    except DuplicateKeyError:
        return error("A category with this name already exists.", 409)


@resources_bp.route("/categories/<category_id>", methods=["PUT"])
def update_category(category_id):
    object_id = get_id(category_id)
    if object_id is None:
        return error("Invalid category ID.", 400)

    database = get_database()
    existing = database.categories.find_one({"_id": object_id})

    if not existing:
        return error("Category not found.", 404)

    data = request.get_json(silent=True) or {}
    merged = {**existing, **data}

    try:
        updated = build_category(merged)
        updated["created_at"] = existing["created_at"]
        updated["active"] = existing["active"]

        database.categories.update_one(
            {"_id": object_id}, {"$set": updated}
        )

        updated["_id"] = object_id
        return jsonify({
            "success": True,
            "message": "Category updated successfully.",
            "data": response_document(updated)
        }), 200

    except ValueError as exc:
        return error(str(exc), 400)
    except DuplicateKeyError:
        return error("A category with this name already exists.", 409)


@resources_bp.route("/categories/<category_id>", methods=["DELETE"])
def deactivate_category(category_id):
    object_id = get_id(category_id)
    if object_id is None:
        return error("Invalid category ID.", 400)

    database = get_database()
    result = database.categories.update_one(
        {"_id": object_id, "active": True},
        {"$set": {"active": False}}
    )

    if result.matched_count == 0:
        return error("Active category not found.", 404)

    return jsonify({
        "success": True,
        "message": "Category deactivated successfully."
    }), 200


# ---------------- SUPPLIERS ----------------

@resources_bp.route("/suppliers", methods=["GET"])
def list_suppliers():
    database = get_database()
    include_inactive = request.args.get("include_inactive") == "true"
    query = {} if include_inactive else {"active": True}

    documents = [
        response_document(item)
        for item in database.suppliers.find(query).sort("name", 1)
    ]

    return jsonify({"success": True, "data": documents}), 200


@resources_bp.route("/suppliers", methods=["POST"])
def create_supplier():
    data = request.get_json(silent=True) or {}

    try:
        supplier = build_supplier(data)
        result = get_database().suppliers.insert_one(supplier)
        supplier["_id"] = result.inserted_id

        return jsonify({
            "success": True,
            "message": "Supplier created successfully.",
            "data": response_document(supplier)
        }), 201

    except ValueError as exc:
        return error(str(exc), 400)


@resources_bp.route("/suppliers/<supplier_id>", methods=["PUT"])
def update_supplier(supplier_id):
    object_id = get_id(supplier_id)
    if object_id is None:
        return error("Invalid supplier ID.", 400)

    database = get_database()
    existing = database.suppliers.find_one({"_id": object_id})

    if not existing:
        return error("Supplier not found.", 404)

    data = request.get_json(silent=True) or {}
    merged = {**existing, **data}

    try:
        updated = build_supplier(merged)
        updated["created_at"] = existing["created_at"]
        updated["active"] = existing["active"]

        database.suppliers.update_one(
            {"_id": object_id}, {"$set": updated}
        )

        updated["_id"] = object_id
        return jsonify({
            "success": True,
            "message": "Supplier updated successfully.",
            "data": response_document(updated)
        }), 200

    except ValueError as exc:
        return error(str(exc), 400)


@resources_bp.route("/suppliers/<supplier_id>", methods=["DELETE"])
def deactivate_supplier(supplier_id):
    object_id = get_id(supplier_id)
    if object_id is None:
        return error("Invalid supplier ID.", 400)

    database = get_database()

    # A supplier used by existing products cannot be deactivated.
    linked_product = database.products.find_one({
        "supplier_id": object_id,
        "active": True
    })

    if linked_product:
        return error(
            "This supplier is assigned to active products. "
            "Reassign those products before deactivating the supplier.",
            409
        )

    result = database.suppliers.update_one(
        {"_id": object_id, "active": True},
        {"$set": {"active": False}}
    )

    if result.matched_count == 0:
        return error("Active supplier not found.", 404)

    return jsonify({
        "success": True,
        "message": "Supplier deactivated successfully."
    }), 200


# ---------------- PRODUCTS ----------------

@resources_bp.route("/products", methods=["GET"])
def list_products():
    database = get_database()
    include_inactive = request.args.get("include_inactive") == "true"
    query = {} if include_inactive else {"active": True}

    search = request.args.get("search", "").strip()
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"sku": {"$regex": search, "$options": "i"}}
        ]

    documents = [
        response_document(item)
        for item in database.products.find(query).sort("name", 1)
    ]

    return jsonify({"success": True, "data": documents}), 200


@resources_bp.route("/products/<product_id>", methods=["GET"])
def get_product(product_id):
    object_id = get_id(product_id)
    if object_id is None:
        return error("Invalid product ID.", 400)

    product = get_database().products.find_one({"_id": object_id})

    if not product:
        return error("Product not found.", 404)

    return jsonify({
        "success": True,
        "data": response_document(product)
    }), 200


@resources_bp.route("/products", methods=["POST"])
def create_product():
    data = request.get_json(silent=True) or {}

    try:
        product = build_product(data)
    except ValueError as exc:
        return error(str(exc), 400)

    database = get_database()

    category = database.categories.find_one({
        "_id": product["category_id"],
        "active": True
    })
    if not category:
        return error("Selected category does not exist or is inactive.", 400)

    supplier = database.suppliers.find_one({
        "_id": product["supplier_id"],
        "active": True
    })
    if not supplier:
        return error("Selected supplier does not exist or is inactive.", 400)

    product["category_name"] = category["name"]
    product["supplier_name"] = supplier["name"]

    try:
        result = database.products.insert_one(product)
        product["_id"] = result.inserted_id

        return jsonify({
            "success": True,
            "message": "Product created successfully.",
            "data": response_document(product)
        }), 201

    except DuplicateKeyError:
        return error("A product with this SKU already exists.", 409)


@resources_bp.route("/products/<product_id>", methods=["PUT"])
def update_product(product_id):
    object_id = get_id(product_id)
    if object_id is None:
        return error("Invalid product ID.", 400)

    database = get_database()
    existing = database.products.find_one({"_id": object_id})

    if not existing:
        return error("Product not found.", 404)

    data = request.get_json(silent=True) or {}
    merged = {**existing, **data}

    try:
        updated = build_product(merged)
    except ValueError as exc:
        return error(str(exc), 400)

    category = database.categories.find_one({
        "_id": updated["category_id"],
        "active": True
    })
    if not category:
        return error("Selected category does not exist or is inactive.", 400)

    supplier = database.suppliers.find_one({
        "_id": updated["supplier_id"],
        "active": True
    })
    if not supplier:
        return error("Selected supplier does not exist or is inactive.", 400)

    updated["category_name"] = category["name"]
    updated["supplier_name"] = supplier["name"]
    updated["created_at"] = existing["created_at"]
    updated["active"] = existing["active"]
    updated["updated_at"] = datetime.now(timezone.utc)

    try:
        database.products.update_one(
            {"_id": object_id}, {"$set": updated}
        )

        updated["_id"] = object_id
        return jsonify({
            "success": True,
            "message": "Product updated successfully.",
            "data": response_document(updated)
        }), 200

    except DuplicateKeyError:
        return error("A product with this SKU already exists.", 409)


@resources_bp.route("/products/<product_id>", methods=["DELETE"])
def deactivate_product(product_id):
    object_id = get_id(product_id)
    if object_id is None:
        return error("Invalid product ID.", 400)

    result = get_database().products.update_one(
        {"_id": object_id, "active": True},
        {
            "$set": {
                "active": False,
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )

    if result.matched_count == 0:
        return error("Active product not found.", 404)

    return jsonify({
        "success": True,
        "message": "Product deactivated successfully."
    }), 200
