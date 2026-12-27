from flask import Blueprint, jsonify, request

from app.services.reports_service import get_reports


reports_bp = Blueprint("reports", __name__)


@reports_bp.route("/reports", methods=["GET"])
def reports():
    try:
        start_date = request.args.get("start_date")
        end_date = request.args.get("end_date")

        report_data = get_reports(
            start_date=start_date,
            end_date=end_date
        )

        return jsonify({
            "success": True,
            "data": report_data
        }), 200

    except ValueError as exc:
        return jsonify({
            "success": False,
            "message": str(exc)
        }), 400

    except Exception:
        return jsonify({
            "success": False,
            "message": "Unable to generate reports."
        }), 500