from datetime import datetime, timezone

def build_category(data):
    name = str(data.get("name", "")).strip()

    if not name:
        raise ValueError("Category name is required.")

    if len(name) > 60:
        raise ValueError("Category name cannot exceed 60 characters.")

    description = str(data.get("description", "")).strip()

    return {
        "name": name,
        "description": description,
        "active": True,
        "created_at": datetime.now(timezone.utc)
    }
