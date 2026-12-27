
from flask import Blueprint, jsonify, request

from app.services.purchase_order_service import (
    create_purchase_order,
    get_purchase_orders,
    get_purchase_order,
    receive_purchase_order
)
from app.routes.resources import response_document

purchase_orders_bp = Blueprint("purchase_orders", __name__)


def api_error(message, status):
    return jsonify({
        "success": False,
        "message": message
    }), status


@purchase_orders_bp.route("/purchase-orders", methods=["GET"])
def list_purchase_orders():
    try:
        status = request.args.get("status")
        orders = get_purchase_orders(status)

        return jsonify({
            "success": True,
            "data": [response_document(order) for order in orders]
        }), 200

    except ValueError as exc:
        return api_error(str(exc), 400)
    except RuntimeError as exc:
        return api_error(str(exc), 503)


@purchase_orders_bp.route("/purchase-orders/<order_id>", methods=["GET"])
def purchase_order_detail(order_id):
    try:
        order = get_purchase_order(order_id)

        return jsonify({
            "success": True,
            "data": response_document(order)
        }), 200

    except ValueError as exc:
        return api_error(str(exc), 400)
    except LookupError as exc:
        return api_error(str(exc), 404)
    except RuntimeError as exc:
        return api_error(str(exc), 503)


@purchase_orders_bp.route("/purchase-orders", methods=["POST"])
def create_order():
    try:
        order = create_purchase_order(request.get_json(silent=True) or {})

        return jsonify({
            "success": True,
            "message": "Purchase order created successfully.",
            "data": response_document(order)
        }), 201

    except ValueError as exc:
        return api_error(str(exc), 400)
    except LookupError as exc:
        return api_error(str(exc), 404)
    except RuntimeError as exc:
        return api_error(str(exc), 503)


@purchase_orders_bp.route(
    "/purchase-orders/<order_id>/receive",
    methods=["POST"]
)
def receive_order(order_id):
    try:
        order = receive_purchase_order(order_id)

        return jsonify({
            "success": True,
            "message": "Purchase order received. Stock has been updated.",
            "data": response_document(order)
        }), 200

    except ValueError as exc:
        return api_error(str(exc), 400)
    except LookupError as exc:
        return api_error(str(exc), 404)
    except RuntimeError as exc:
        return api_error(str(exc), 503)
