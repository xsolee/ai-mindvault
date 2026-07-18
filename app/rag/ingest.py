from pathlib import Path

from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.config import settings
from app.rag.vectorstore import get_vectorstore


def ingest_text(text: str, source: str) -> int:
    """Chunk text, embed it, and store it in the vector store. Returns chunk count."""
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=settings.chunk_size, chunk_overlap=settings.chunk_overlap
    )
    chunks = splitter.create_documents([text], metadatas=[{"source": source}])
    get_vectorstore().add_documents(chunks)
    return len(chunks)


def ingest_file(path: str | Path) -> int:
    path = Path(path)
    if path.suffix.lower() == ".pdf":
        from langchain_community.document_loaders import PyPDFLoader

        docs = PyPDFLoader(str(path)).load()
        text = "\n\n".join(d.page_content for d in docs)
    else:
        text = path.read_text(encoding="utf-8")
    return ingest_text(text, source=path.name)
