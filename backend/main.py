from fastapi import FastAPI
from dotenv import load_dotenv
import os

load_dotenv()

app = FastAPI()

@app.get("/")
def read_root():
    return {"Hello": "World"}

@app.get("/db-url")
def read_db_url():
    db_url = os.getenv("DB_URL")
    return {"db_url": db_url}