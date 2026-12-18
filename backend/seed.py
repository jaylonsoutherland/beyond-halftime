from dotenv import load_dotenv
from .db import connect, seed

if __name__ == "__main__":
    load_dotenv()
    engine = connect()
    seed(engine)
    print("Database schema and sources initialized.")

