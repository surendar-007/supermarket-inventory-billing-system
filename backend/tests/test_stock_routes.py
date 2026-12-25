from unittest.mock import patch

from app import create_app


def setup_client():
    app = create_app()
    app.config["TESTING"] = True
    return app.test_client()


def test_stock_adjustment_rejects_invalid_product_id():
    response = setup_client().post(
        "/api/products/invalid/stock-adjustments",
        json={"quantity_change": 5, "note": "Correction"}
    )

    assert response.status_code == 400


def test_stock_adjustment_rejects_zero_quantity():
    with patch(
        "app.routes.stock.adjust_stock",
        side_effect=ValueError("Quantity change must be a non-zero integer.")
    ):
        response = setup_client().post(
            "/api/products/507f1f77bcf86cd799439011/stock-adjustments",
            json={"quantity_change": 0, "note": "Correction"}
        )

    assert response.status_code == 400


def test_stock_adjustment_rejects_missing_note():
    with patch(
        "app.routes.stock.adjust_stock",
        side_effect=ValueError("Adjustment note is required.")
    ):
        response = setup_client().post(
            "/api/products/507f1f77bcf86cd799439011/stock-adjustments",
            json={"quantity_change": 5, "note": ""}
        )

    assert response.status_code == 400


def test_stock_history_rejects_invalid_id():
    response = setup_client().get(
        "/api/products/invalid/stock-movements"
    )

    assert response.status_code == 400
