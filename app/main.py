from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.config import settings
from app.rag.chain import answer_question
from app.rag.ingest import ingest_text

app = FastAPI(title="MindVault")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_methods=["*"],
    allow_headers=["*"],
)


class IngestRequest(BaseModel):
    text: str
    source: str = "manual"


class QueryRequest(BaseModel):
    question: str


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/ingest")
def ingest(req: IngestRequest) -> dict:
    count = ingest_text(req.text, source=req.source)
    return {"chunks_ingested": count}


@app.post("/query")
def query(req: QueryRequest) -> dict:
    return {"answer": answer_question(req.question)}
