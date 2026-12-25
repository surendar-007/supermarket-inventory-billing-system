from datetime import datetime, timezone

def build_supplier(data):
    name = str(data.get("name", "")).strip()

    if not name:
        raise ValueError("Supplier name is required.")

    if len(name) > 100:
        raise ValueError("Supplier name cannot exceed 100 characters.")

    phone = str(data.get("phone", "")).strip()
    address = str(data.get("address", "")).strip()

    if len(phone) > 20:
        raise ValueError("Phone number cannot exceed 20 characters.")

    return {
        "name": name,
        "phone": phone,
        "address": address,
        "active": True,
        "created_at": datetime.now(timezone.utc)
    }
