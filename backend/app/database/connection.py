from pymongo import MongoClient
from pymongo.errors import PyMongoError
from app.config.settings import Settings

_client = None
_database = None

def get_database():
    global _client, _database

    if _database is not None:
        return _database

    if not Settings.MONGO_URI:
        raise RuntimeError("MONGO_URI is missing. Configure it in the backend .env file.")

    try:
        _client = MongoClient(
            Settings.MONGO_URI,
            serverSelectionTimeoutMS=5000
        )
        _client.admin.command("ping")
        _database = _client[Settings.DATABASE_NAME]
        return _database

    except PyMongoError as error:
        if _client is not None:
            _client.close()
        _client = None
        _database = None
        raise ConnectionError(f"Could not connect to MongoDB: {error}") from error

def get_mongo_client():
    if _client is None:
        raise RuntimeError("MongoDB is not connected.")
    return _client

def close_database():
    global _client, _database

    if _client is not None:
        _client.close()

    _client = None
    _database = None
