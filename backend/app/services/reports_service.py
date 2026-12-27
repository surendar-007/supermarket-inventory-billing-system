from datetime import date, datetime, timedelta, timezone

from app.database.connection import get_database


def _parse_date(value, field_name):
    try:
        return date.fromisoformat(value)
    except (TypeError, ValueError) as exc:
        raise ValueError(
            f"{field_name} must be a valid date in YYYY-MM-DD format."
        ) from exc


def get_reports(start_date=None, end_date=None):
    database = get_database()

    today = datetime.now(timezone.utc).date()

    if end_date:
        end_day = _parse_date(end_date, "End date")
    else:
        end_day = today

    if start_date:
        start_day = _parse_date(start_date, "Start date")
    else:
        start_day = end_day - timedelta(days=29)

    if start_day > end_day:
        raise ValueError("Start date cannot be after end date.")

    start_datetime = datetime(
        start_day.year, start_day.month, start_day.day,
        tzinfo=timezone.utc
    )

    end_exclusive = datetime(
        end_day.year, end_day.month, end_day.day,
        tzinfo=timezone.utc
    ) + timedelta(days=1)

    sales_query = {
        "status": "completed",
        "created_at": {
            "$gte": start_datetime,
            "$lt": end_exclusive
        }
    }

    sales = list(
        database.sales.find(
            sales_query,
            {
                "total_paise": 1,
                "created_at": 1
            }
        )
    )

    total_revenue_paise = 0
    daily_sales = {}
    payment_summary = {}

    current_day = start_day

    while current_day <= end_day:
        key = current_day.isoformat()
        daily_sales[key] = {
            "date": key,
            "revenue_paise": 0,
            "bill_count": 0
        }
        current_day += timedelta(days=1)

    for sale in sales:
        amount = int(sale.get("total_paise", 0))
        total_revenue_paise += amount

        created_at = sale.get("created_at")

        if created_at:
            key = created_at.date().isoformat()

            if key in daily_sales:
                daily_sales[key]["revenue_paise"] += amount
                daily_sales[key]["bill_count"] += 1

    bill_count = len(sales)

    average_bill_paise = (
        round(total_revenue_paise / bill_count)
        if bill_count else 0
    )

    best_sellers = list(
        database.sales.aggregate([
            {"$match": sales_query},
            {"$unwind": "$items"},
            {
                "$group": {
                    "_id": "$items.product_id",
                    "product_name": {"$first": "$items.product_name"},
                    "sku": {"$first": "$items.sku"},
                    "quantity_sold": {"$sum": "$items.quantity"},
                    "revenue_paise": {
                        "$sum": "$items.line_total_paise"
                    }
                }
            },
            {"$sort": {"quantity_sold": -1}},
            {"$limit": 10}
        ])
    )

    best_selling_products = [
        {
            "product_id": (
                str(item["_id"]) if item.get("_id") else None
            ),
            "product_name": item.get("product_name", ""),
            "sku": item.get("sku", ""),
            "quantity_sold": item.get("quantity_sold", 0),
            "revenue_paise": item.get("revenue_paise", 0)
        }
        for item in best_sellers
    ]

    active_products = list(
        database.products.find(
            {"active": True},
            {
                "name": 1,
                "sku": 1,
                "stock_quantity": 1,
                "min_stock_level": 1,
                "purchase_price_paise": 1
            }
        )
    )

    inventory_value_paise = 0
    low_stock_products = []

    for product in active_products:
        stock_quantity = int(product.get("stock_quantity", 0))
        purchase_price = int(
            product.get("purchase_price_paise", 0)
        )
        minimum_stock = int(product.get("min_stock_level", 0))

        inventory_value_paise += stock_quantity * purchase_price

        if stock_quantity <= minimum_stock:
            low_stock_products.append({
                "product_id": str(product["_id"]),
                "name": product.get("name", ""),
                "sku": product.get("sku", ""),
                "stock_quantity": stock_quantity,
                "min_stock_level": minimum_stock
            })

    low_stock_products.sort(
        key=lambda item: item["stock_quantity"]
    )

    return {
        "period": {
            "start_date": start_day.isoformat(),
            "end_date": end_day.isoformat()
        },
        "sales": {
            "total_revenue_paise": total_revenue_paise,
            "bill_count": bill_count,
            "average_bill_paise": average_bill_paise,
            "daily_summary": list(daily_sales.values()),
            "best_selling_products": best_selling_products
        },
        "inventory": {
            "active_products": len(active_products),
            "inventory_value_paise": inventory_value_paise,
            "low_stock_count": len(low_stock_products),
            "low_stock_products": low_stock_products
        }
    }