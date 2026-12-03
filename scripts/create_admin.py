import argparse
import getpass
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from backend.app.db.database import init_db
from backend.app.services.auth_service import register_user


def main() -> None:
    parser = argparse.ArgumentParser(description="Create an initial SiteTwin admin account.")
    parser.add_argument("--email", required=True, help="Admin email address")
    parser.add_argument("--name", required=True, help="Admin full name")
    parser.add_argument("--password", default="", help="Optional password (prompts interactively if omitted)")
    args = parser.parse_args()

    password = args.password or getpass.getpass("Admin password (>= 8 chars): ")
    init_db()
    user = register_user(args.email, password, args.name, role="admin")
    print(f"Created admin user: {user.email} (id={user.id})")


if __name__ == "__main__":
    main()
