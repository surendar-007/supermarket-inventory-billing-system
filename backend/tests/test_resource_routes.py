from app import create_app


def setup_client():
    app = create_app()
    app.config["TESTING"] = True
    return app.test_client()


def test_create_category_requires_name():
    response = setup_client().post(
        "/api/categories",
        json={"description": "Test"}
    )

    assert response.status_code == 400
    assert response.get_json()["success"] is False


def test_create_supplier_requires_name():
    response = setup_client().post(
        "/api/suppliers",
        json={"phone": "9876543210"}
    )

    assert response.status_code == 400
    assert response.get_json()["success"] is False


def test_create_product_requires_name():
    response = setup_client().post(
        "/api/products",
        json={}
    )

    assert response.status_code == 400
    assert response.get_json()["success"] is False


def test_product_rejects_invalid_category_id():
    response = setup_client().post(
        "/api/products",
        json={
            "name": "Rice",
            "sku": "RICE-001",
            "category_id": "invalid",
            "supplier_id": "invalid",
            "purchase_price_paise": 5000,
            "selling_price_paise": 6000,
            "stock_quantity": 10,
            "min_stock_level": 2
        }
    )

    assert response.status_code == 400
    assert "category ID" in response.get_json()["message"]


def test_invalid_resource_id_is_rejected():
    response = setup_client().get("/api/products/not-an-id")

    assert response.status_code == 400
