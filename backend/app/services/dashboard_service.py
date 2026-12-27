
from datetime import datetime, timedelta, timezone

from app.database.connection import get_database


def get_dashboard_summary():
    database = get_database()

    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    tomorrow_start = today_start + timedelta(days=1)
    week_start = today_start - timedelta(days=6)

    today_sales = list(database.sales.find({
        "status": "completed",
        "created_at": {
            "$gte": today_start,
            "$lt": tomorrow_start
        }
    }, {
        "total_paise": 1
    }))

    today_revenue = sum(
        int(sale.get("total_paise", 0))
        for sale in today_sales
    )

    active_products = database.products.count_documents({
        "active": True
    })

    # Supports the minimum-stock field names used by different product records.
    product_stock_records = database.products.find(
        {"active": True},
        {
            "stock_quantity": 1,
            "minimum_stock": 1,
            "min_stock": 1,
            "min_stock_quantity": 1,
            "minimum_stock_quantity": 1,
            "minimum_stock_level": 1
        }
    )

    low_stock_count = 0

    for product in product_stock_records:
        stock = product.get("stock_quantity", 0)
        minimum = (
            product.get("minimum_stock")
            if product.get("minimum_stock") is not None
            else product.get("min_stock")
        )

        if minimum is None:
            minimum = product.get("min_stock_quantity")
        if minimum is None:
            minimum = product.get("minimum_stock_quantity")
        if minimum is None:
            minimum = product.get("minimum_stock_level")

        if minimum is not None and stock <= minimum:
            low_stock_count += 1

    pending_orders = database.purchase_orders.count_documents({
        "status": "pending"
    })

    recent_documents = list(
        database.sales.find(
            {"status": "completed"}
        ).sort("created_at", -1).limit(5)
    )

    recent_sales = []

    for sale in recent_documents:
        created_at = sale.get("created_at")

        recent_sales.append({
            "invoice_number": sale.get("invoice_number", ""),
            "total_amount_paise": sale.get("total_paise", 0),
            "payment_method": sale.get("payment_method", ""),
            "item_count": len(sale.get("items", [])),
            "created_at": (
                created_at.isoformat()
                if created_at else None
            )
        })

    weekly_sales = {}

    for offset in range(7):
        day = week_start + timedelta(days=offset)
        key = day.date().isoformat()
        weekly_sales[key] = {
            "date": key,
            "revenue_paise": 0,
            "bill_count": 0
        }

    week_documents = database.sales.find({
        "status": "completed",
        "created_at": {
            "$gte": week_start,
            "$lt": tomorrow_start
        }
    }, {
        "created_at": 1,
        "total_paise": 1
    })

    for sale in week_documents:
        created_at = sale.get("created_at")
        if not created_at:
            continue

        key = created_at.date().isoformat()

        if key in weekly_sales:
            weekly_sales[key]["revenue_paise"] += int(
                sale.get("total_paise", 0)
            )
            weekly_sales[key]["bill_count"] += 1

    return {
        "today": {
            "revenue_paise": today_revenue,
            "bill_count": len(today_sales)
        },
        "active_products": active_products,
        "low_stock_count": low_stock_count,
        "pending_purchase_orders": pending_orders,
        "recent_sales": recent_sales,
        "sales_summary": list(weekly_sales.values())
    }
