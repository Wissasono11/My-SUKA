import os
DATABASE_URL = os.environ["DATABASE_URL"]
LOOKUP_API_KEY = os.environ["IDENTITY_LOOKUP_API_KEY"]
ADMIN_API_KEY = os.environ.get("IDENTITY_ADMIN_API_KEY", "")
