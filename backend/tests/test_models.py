import pytest
from bson import ObjectId

from app.models.category import build_category
from app.models.supplier import build_supplier
from app.models.product import build_product


def test_category_creation():
    category = build_category({
        "name": "  Beverages  ",
        "description": "Drinks"
    })

    assert category["name"] == "Beverages"
    assert category["active"] is True
    assert "created_at" in category


def test_category_requires_name():
    with pytest.raises(ValueError):
        build_category({"name": " "})


def test_supplier_creation():
    supplier = build_supplier({
        "name": "ABC Distributors",
        "phone": "9876543210",
        "address": "Chennai"
    })

    assert supplier["name"] == "ABC Distributors"
    assert supplier["phone"] == "9876543210"
    assert supplier["active"] is True


def test_supplier_requires_name():
    with pytest.raises(ValueError):
        build_supplier({"name": ""})


def valid_product_data():
    return {
        "name": "Rice",
        "sku": "rice-001",
        "category_id": str(ObjectId()),
        "category_name": "Groceries",
        "supplier_id": str(ObjectId()),
        "supplier_name": "ABC Distributors",
        "purchase_price_paise": 5000,
        "selling_price_paise": 6000,
        "stock_quantity": 100,
        "min_stock_level": 10
    }


def test_product_creation():
    product = build_product(valid_product_data())

    assert product["name"] == "Rice"
    assert product["sku"] == "RICE-001"
    assert product["purchase_price_paise"] == 5000
    assert product["selling_price_paise"] == 6000
    assert product["stock_quantity"] == 100
    assert product["active"] is True


def test_product_rejects_negative_stock():
    data = valid_product_data()
    data["stock_quantity"] = -5

    with pytest.raises(ValueError):
        build_product(data)


def test_product_rejects_invalid_category_id():
    data = valid_product_data()
    data["category_id"] = "invalid-id"

    with pytest.raises(ValueError):
        build_product(data)


def test_product_rejects_negative_price():
    data = valid_product_data()
    data["selling_price_paise"] = -100

    with pytest.raises(ValueError):
        build_product(data)
