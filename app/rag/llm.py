from langchain_core.language_models import BaseChatModel

from app.config import settings


def get_llm() -> BaseChatModel:
    """Return the chat model for the configured LLM_PROVIDER.

    Swapping providers is a config change (LLM_PROVIDER env var) — no
    call-site changes needed since every branch returns a LangChain
    BaseChatModel.
    """
    if settings.llm_provider == "ollama":
        from langchain_ollama import ChatOllama

        return ChatOllama(base_url=settings.ollama_base_url, model=settings.ollama_model)

    if settings.llm_provider == "anthropic":
        from langchain_anthropic import ChatAnthropic

        return ChatAnthropic(
            api_key=settings.anthropic_api_key,
            model=settings.anthropic_model,
        )

    if settings.llm_provider == "openai":
        from langchain_openai import ChatOpenAI

        return ChatOpenAI(api_key=settings.openai_api_key, model=settings.openai_model)

    raise ValueError(f"Unknown LLM_PROVIDER: {settings.llm_provider}")
