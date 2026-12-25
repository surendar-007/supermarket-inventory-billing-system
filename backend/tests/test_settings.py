from app.config.settings import Settings

def test_database_name_has_default():
    assert Settings.DATABASE_NAME

def test_secret_key_has_default():
    assert Settings.SECRET_KEY
