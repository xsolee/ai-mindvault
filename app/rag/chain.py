from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.runnables import RunnablePassthrough

from app.config import settings
from app.rag.llm import get_llm
from app.rag.vectorstore import get_vectorstore

PROMPT = ChatPromptTemplate.from_messages(
    [
        (
            "system",
            "Answer the question using only the provided context. "
            "If the context doesn't contain the answer, say so.\n\nContext:\n{context}",
        ),
        ("human", "{question}"),
    ]
)


def _format_docs(docs) -> str:
    return "\n\n".join(d.page_content for d in docs)


def answer_question(question: str) -> str:
    retriever = get_vectorstore().as_retriever(search_kwargs={"k": settings.retrieval_k})
    chain = (
        {"context": retriever | _format_docs, "question": RunnablePassthrough()}
        | PROMPT
        | get_llm()
        | StrOutputParser()
    )
    return chain.invoke(question)
