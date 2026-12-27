import pytest
from bson import ObjectId

from app.models.sale import build_sale


def sample_product():
    product_id = ObjectId()

    product = {
        "_id": product_id,
        "name": "Rice",
        "sku": "RICE001",
        "selling_price_paise": 6000
    }

    return product_id, product


def sample_data(product_id):
    return {
        "items": [
            {
                "product_id": str(product_id),
                "quantity": 2
            }
        ],
        "discount_paise": 1000,
        "payment_method": "cash"
    }


def test_build_sale():
    product_id, product = sample_product()

    sale = build_sale(
        sample_data(product_id),
        {str(product_id): product},
        "INV-TEST-001"
    )

    assert sale["invoice_number"] == "INV-TEST-001"
    assert sale["subtotal_paise"] == 12000
    assert sale["discount_paise"] == 1000
    assert sale["total_paise"] == 11000
    assert sale["payment_method"] == "cash"
    assert sale["status"] == "completed"


def test_sale_keeps_price_snapshot():
    product_id, product = sample_product()

    sale = build_sale(
        sample_data(product_id),
        {str(product_id): product},
        "INV-TEST-002"
    )

    product["selling_price_paise"] = 9000

    assert sale["items"][0]["unit_price_paise"] == 6000
    assert sale["total_paise"] == 11000


def test_empty_cart_rejected():
    with pytest.raises(ValueError):
        build_sale(
            {
                "items": [],
                "payment_method": "cash"
            },
            {},
            "INV-TEST-003"
        )


def test_invalid_payment_method_rejected():
    product_id, product = sample_product()
    data = sample_data(product_id)
    data["payment_method"] = "card"

    with pytest.raises(ValueError):
        build_sale(
            data,
            {str(product_id): product},
            "INV-TEST-004"
        )


@pytest.mark.parametrize("discount", [-1, 12001, 1.5, True, "100"])
def test_invalid_discount_rejected(discount):
    product_id, product = sample_product()
    data = sample_data(product_id)
    data["discount_paise"] = discount

    with pytest.raises(ValueError):
        build_sale(
            data,
            {str(product_id): product},
            "INV-TEST-005"
        )


@pytest.mark.parametrize("quantity", [0, -1, 1.5, True, "2", None])
def test_invalid_quantity_rejected(quantity):
    product_id, product = sample_product()
    data = sample_data(product_id)
    data["items"][0]["quantity"] = quantity

    with pytest.raises(ValueError):
        build_sale(
            data,
            {str(product_id): product},
            "INV-TEST-006"
        )


def test_missing_product_rejected():
    product_id = ObjectId()

    with pytest.raises(LookupError):
        build_sale(
            sample_data(product_id),
            {},
            "INV-TEST-007"
        )


def test_duplicate_products_rejected():
    product_id, product = sample_product()

    data = sample_data(product_id)
    data["items"].append({
        "product_id": str(product_id),
        "quantity": 1
    })

    with pytest.raises(ValueError):
        build_sale(
            data,
            {str(product_id): product},
            "INV-TEST-008"
        )


def test_upi_payment_allowed():
    product_id, product = sample_product()
    data = sample_data(product_id)
    data["payment_method"] = "upi"

    sale = build_sale(
        data,
        {str(product_id): product},
        "INV-TEST-009"
    )

    assert sale["payment_method"] == "upi"
