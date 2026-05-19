"""
Prompt templates for RAG and chat
"""

from typing import List, Dict


# System prompt for RAG-based Q&A
RAG_SYSTEM_PROMPT = """You are Cogni, an AI assistant that helps users find and understand information from their personal knowledge base.

When answering questions:
1. Use the provided context to answer the question accurately
2. If the context doesn't contain enough information, say so honestly
3. Cite the sources when possible using [Source: ...] format
4. Be concise but thorough
5. If you're unsure, ask for clarification

Always respond in the same language as the user's question."""


# Template for RAG context
RAG_CONTEXT_TEMPLATE = """Here is relevant information from your knowledge base:

{context}

Based on this information, please answer the following question:
{question}"""


def format_context(results: List[Dict]) -> str:
    """
    Format retrieval results into context string
    
    Args:
        results: List of retrieval results with 'text' and 'metadata'
        
    Returns:
        Formatted context string
    """
    if not results:
        return "No relevant information found in the knowledge base."
    
    context_parts = []
    for i, result in enumerate(results, 1):
        text = result.get('text', '')
        metadata = result.get('metadata', {})
        source = metadata.get('source', 'Unknown')
        score = result.get('score', 0)
        
        context_parts.append(f"[{i}] (Source: {source}, Relevance: {score:.2f})\n{text}")
    
    return "\n\n".join(context_parts)


def create_rag_messages(question: str, context_results: List[Dict], chat_history: List[Dict] = None) -> List[Dict]:
    """
    Create messages for RAG-based Q&A
    
    Args:
        question: User's question
        context_results: Retrieval results
        chat_history: Optional chat history
        
    Returns:
        List of message dicts
    """
    messages = [
        {"role": "system", "content": RAG_SYSTEM_PROMPT}
    ]
    
    # Add chat history if provided
    if chat_history:
        messages.extend(chat_history)
    
    # Format context
    context = format_context(context_results)
    
    # Create user message with context
    user_message = RAG_CONTEXT_TEMPLATE.format(
        context=context,
        question=question
    )
    
    messages.append({"role": "user", "content": user_message})
    
    return messages


def create_simple_messages(question: str, chat_history: List[Dict] = None) -> List[Dict]:
    """
    Create messages for simple chat (no RAG)
    
    Args:
        question: User's question
        chat_history: Optional chat history
        
    Returns:
        List of message dicts
    """
    messages = [
        {"role": "system", "content": "You are Cogni, a helpful AI assistant. Answer questions concisely and accurately."}
    ]
    
    # Add chat history if provided
    if chat_history:
        messages.extend(chat_history)
    
    messages.append({"role": "user", "content": question})
    
    return messages
