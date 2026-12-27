
from flask import Blueprint, jsonify, request

from app.routes.resources import response_document
from app.services.sales_service import (
    search_billing_products,
    complete_sale,
    get_sales,
    get_sale_by_invoice
)

sales_bp = Blueprint("sales", __name__)


def api_error(message, status):
    return jsonify({
        "success": False,
        "message": message
    }), status


@sales_bp.route("/billing/products", methods=["GET"])
def billing_products():
    try:
        search = request.args.get("search", "")
        products = search_billing_products(search)

        return jsonify({
            "success": True,
            "data": [response_document(product) for product in products]
        }), 200

    except RuntimeError as exc:
        return api_error(str(exc), 503)


@sales_bp.route("/sales", methods=["POST"])
def create_sale():
    try:
        sale = complete_sale(request.get_json(silent=True) or {})

        return jsonify({
            "success": True,
            "message": "Sale completed successfully.",
            "data": response_document(sale)
        }), 201

    except ValueError as exc:
        return api_error(str(exc), 400)

    except LookupError as exc:
        return api_error(str(exc), 404)

    except RuntimeError as exc:
        return api_error(str(exc), 503)


@sales_bp.route("/sales", methods=["GET"])
def sales_history():
    try:
        sales = get_sales()

        return jsonify({
            "success": True,
            "data": [response_document(sale) for sale in sales]
        }), 200

    except RuntimeError as exc:
        return api_error(str(exc), 503)


@sales_bp.route("/sales/invoice/<invoice_number>", methods=["GET"])
def invoice_detail(invoice_number):
    try:
        sale = get_sale_by_invoice(invoice_number)

        return jsonify({
            "success": True,
            "data": response_document(sale)
        }), 200

    except ValueError as exc:
        return api_error(str(exc), 400)

    except LookupError as exc:
        return api_error(str(exc), 404)

    except RuntimeError as exc:
        return api_error(str(exc), 503)
