from app import create_app


def sample_dashboard():
    return {
        "today": {
            "revenue_paise": 125000,
            "bill_count": 8
        },
        "active_products": 45,
        "low_stock_count": 4,
        "pending_purchase_orders": 2,
        "recent_sales": [],
        "sales_summary": [
            {
                "date": "2026-12-25",
                "revenue_paise": 125000,
                "bill_count": 8
            }
        ]
    }


def test_dashboard_summary_endpoint(monkeypatch):
    from app.routes import dashboard

    monkeypatch.setattr(
        dashboard,
        "get_dashboard_summary",
        sample_dashboard
    )

    client = create_app().test_client()
    response = client.get("/api/dashboard/summary")

    assert response.status_code == 200

    body = response.get_json()

    assert body["success"] is True
    assert body["data"]["today"]["revenue_paise"] == 125000
    assert body["data"]["today"]["bill_count"] == 8
    assert body["data"]["active_products"] == 45
    assert body["data"]["low_stock_count"] == 4
    assert body["data"]["pending_purchase_orders"] == 2


def test_dashboard_summary_database_error(monkeypatch):
    from app.routes import dashboard

    def raise_database_error():
        raise RuntimeError("Database is not configured.")

    monkeypatch.setattr(
        dashboard,
        "get_dashboard_summary",
        raise_database_error
    )

    client = create_app().test_client()
    response = client.get("/api/dashboard/summary")

    assert response.status_code == 503
    assert response.get_json()["success"] is False


def test_dashboard_summary_unexpected_error(monkeypatch):
    from app.routes import dashboard

    def raise_error():
        raise Exception("Unexpected error")

    monkeypatch.setattr(
        dashboard,
        "get_dashboard_summary",
        raise_error
    )

    client = create_app().test_client()
    response = client.get("/api/dashboard/summary")

    assert response.status_code == 500
    assert response.get_json()["success"] is False
