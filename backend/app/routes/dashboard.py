from flask import Blueprint, jsonify

from app.services.dashboard_service import get_dashboard_summary


dashboard_bp = Blueprint("dashboard", __name__)


@dashboard_bp.route("/dashboard/summary", methods=["GET"])
def dashboard_summary():
    try:
        summary = get_dashboard_summary()

        return jsonify({
            "success": True,
            "data": summary
        }), 200

    except RuntimeError as exc:
        return jsonify({
            "success": False,
            "message": str(exc)
        }), 503

    except Exception:
        return jsonify({
            "success": False,
            "message": "Unable to load dashboard data."
        }), 500
