from langchain_core.embeddings import Embeddings

from app.config import settings


def get_embeddings() -> Embeddings:
    """Return the embedding model for the configured EMBEDDING_PROVIDER.

    Anthropic has no embeddings endpoint, so EMBEDDING_PROVIDER is
    independent of LLM_PROVIDER — e.g. Ollama embeddings + Claude generation.
    """
    if settings.embedding_provider == "ollama":
        from langchain_ollama import OllamaEmbeddings

        return OllamaEmbeddings(
            base_url=settings.ollama_base_url, model=settings.ollama_embedding_model
        )

    if settings.embedding_provider == "openai":
        from langchain_openai import OpenAIEmbeddings

        return OpenAIEmbeddings(
            api_key=settings.openai_api_key, model=settings.openai_embedding_model
        )

    raise ValueError(f"Unknown EMBEDDING_PROVIDER: {settings.embedding_provider}")
