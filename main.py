"""Legacy FastAPI backend kept for reference.

The project has been migrated to a Django-based API located under
`Backend/protocol_backend` with a `chat` app exposing `/api/sanitize`.
FastAPI code below is no longer used but left for historical context.
"""

# NOTE: backend functionality has moved to Django; install dependencies and
# run `python Backend/manage.py runserver` instead.

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import google.generativeai as genai

app = FastAPI(title="[DEPRECATED] Relationship Conflict Resolution API")


def advanced_sanitize(text: str) -> str:
    """
    Advanced sanitizer function that converts accusatory/conflictual messages
    into needs-based, empathetic statements using pattern matching.
    
    This function uses a dictionary of conflict patterns and replaces them
    with needs-based alternatives, focusing on the speaker's feelings and needs
    rather than blame or attacks.
    
    Args:
        text: The original conflictual message
        
    Returns:
        A sanitized message focused on needs and feelings
    """
    text_lower: str = text.lower()
    print(f"Processing message: {text}")
    
    # Dictionary of conflict patterns mapped to needs-based replacements
    conflict_patterns: dict[str, str] = {
        "you always": "I feel overwhelmed when patterns repeat. I really need ",
        "you never": "I would really appreciate it if we could work together on ",
        "selfish": "I have a need for more support and partnership in this area.",
        "lazy": "I would appreciate more active involvement and cooperation from you.",
        "stupid": "I feel frustrated when things don't work as expected. I need better communication.",
        "dumb": "I feel frustrated when things don't work as expected. I need better communication.",
        "ignore": "I feel like I need more quality time and attention from you.",
        "disrespect": "I feel hurt and I need to feel respected and valued in this relationship.",
        "don't care": "I feel like my needs might not be fully understood. Can we talk about what I'm feeling?",
        "inconsiderate": "I have a need to feel considered and cared for in our relationship.",
        "controlling": "I have a need for more autonomy and mutual respect in our decisions.",
        "manipulative": "I feel hurt by this. I need honesty and transparency in our communication.",
        "ungrateful": "I would appreciate more acknowledgment and recognition for what I do.",
        "annoying": "I have concerns about how we're interacting. Can we discuss this calmly?",
        "burden": "I sometimes feel like a burden, but I'd like us to work through this together.",
    }
    
    # Check for pattern matches in order (longest patterns first for better matching)
    for pattern, replacement in conflict_patterns.items():
        if pattern in text_lower:
            print(f"Matched pattern: '{pattern}' -> Applying replacement")
            # Replace the pattern while preserving original casing for readability
            return replacement
    
    # If no pattern matches, return with counselor's note prefix
    print(f"No pattern matched, using default counselor's note")
    return f"Counselor's Note: I hear that you are feeling strongly about this. Can we discuss what you're experiencing and what you need from this relationship?"


@app.get("/")
def read_root() -> dict[str, str]:
    """Root endpoint that confirms API is running."""
    return {"message": "Protocol Buffer API is Live"}


@app.post("/sanitize")
def sanitize_message(message: Message) -> dict[str, str]:
    """
    Sanitize a conflictual message by refactoring accusatory language
    into needs-based, empathetic language using Gemini AI.
    Falls back to internal pattern matching if AI is unavailable.
    
    Args:
        message: Message object containing content and sender information
        
    Returns:
        Dictionary with original message, refactored version, and sender information
    """
    refactored_content: str = ""
    
    # Try using Gemini AI first
    try:
        model = genai.GenerativeModel('models/gemini-1.5-flash')
        prompt = f"""You are a compassionate relationship counselor. Rephrase the following angry or accusatory message 
        into a calm, needs-based statement that focuses on the speaker's feelings and needs rather than blame. 
        Keep it concise (1-2 sentences). Only return the rephrased message, nothing else.
        
        Original message: {message.content}
        
        Rephrased message:"""
        
        response = model.generate_content(prompt)
        refactored_content = response.text.strip()
        print(f"AI Sanitizer: Successfully refactored message")
        
    except Exception as ai_error:
        # AI call failed, fall back to internal backup
        print(f"AI failed, using Internal Backup - Error: {str(ai_error)}")
        refactored_content = advanced_sanitize(message.content)
    
    return {
        "original": message.content,
        "refactored": refactored_content,
        "sender": message.sender
    }

