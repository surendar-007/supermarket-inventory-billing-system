from datetime import datetime, timezone

import pytest
from bson import ObjectId

from app.models.purchase_order import build_purchase_order


def sample_supplier():
    return {
        "_id": ObjectId(),
        "name": "ABC Suppliers",
        "phone": "9876543210",
        "address": "Chennai"
    }


def sample_product(supplier_id):
    product_id = ObjectId()
    product = {
        "_id": product_id,
        "name": "Rice",
        "sku": "RICE001",
        "supplier_id": supplier_id,
        "purchase_price_paise": 5000
    }
    return product_id, product


def sample_data(product_id):
    return {
        "order_number": "PO-TEST-001",
        "items": [
            {
                "product_id": str(product_id),
                "quantity": 10
            }
        ]
    }


def test_build_purchase_order():
    supplier = sample_supplier()
    product_id, product = sample_product(supplier["_id"])

    order = build_purchase_order(
        sample_data(product_id),
        supplier,
        {str(product_id): product}
    )

    assert order["status"] == "pending"
    assert order["total_paise"] == 50000
    assert order["items"][0]["quantity"] == 10
    assert order["supplier_name"] == "ABC Suppliers"
    assert order["received_at"] is None


def test_purchase_order_keeps_price_snapshot():
    supplier = sample_supplier()
    product_id, product = sample_product(supplier["_id"])

    order = build_purchase_order(
        sample_data(product_id),
        supplier,
        {str(product_id): product}
    )

    product["purchase_price_paise"] = 9000

    assert order["items"][0]["purchase_price_paise"] == 5000
    assert order["total_paise"] == 50000


def test_empty_items_rejected():
    supplier = sample_supplier()

    with pytest.raises(ValueError):
        build_purchase_order(
            {"order_number": "PO-TEST-002", "items": []},
            supplier,
            {}
        )


def test_duplicate_products_rejected():
    supplier = sample_supplier()
    product_id, product = sample_product(supplier["_id"])

    data = {
        "order_number": "PO-TEST-003",
        "items": [
            {"product_id": str(product_id), "quantity": 2},
            {"product_id": str(product_id), "quantity": 3}
        ]
    }

    with pytest.raises(ValueError):
        build_purchase_order(
            data,
            supplier,
            {str(product_id): product}
        )


@pytest.mark.parametrize("quantity", [0, -1, 1.5, True, "5", None])
def test_invalid_quantity_rejected(quantity):
    supplier = sample_supplier()
    product_id, product = sample_product(supplier["_id"])

    data = {
        "order_number": "PO-TEST-004",
        "items": [
            {"product_id": str(product_id), "quantity": quantity}
        ]
    }

    with pytest.raises(ValueError):
        build_purchase_order(
            data,
            supplier,
            {str(product_id): product}
        )


def test_missing_product_rejected():
    supplier = sample_supplier()
    product_id = ObjectId()

    with pytest.raises(LookupError):
        build_purchase_order(
            sample_data(product_id),
            supplier,
            {}
        )
