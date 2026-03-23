import os
import logging

from django.http import JsonResponse
from rest_framework.decorators import api_view
from rest_framework import status

import google.generativeai as genai

# configure logging
logger = logging.getLogger(__name__)

# initialize Gemini API key from environment variable
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)
else:
    logger.warning("GEMINI_API_KEY not set; AI sanitization will fallback to internal rules.")


def advanced_sanitize(text: str) -> str:
    """Fallback sanitizer that rewrites accusatory language into needs-based statements."""
    text_lower = text.lower()
    # pattern replacements dictionary
    conflict_patterns = {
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
    for pattern, replacement in conflict_patterns.items():
        if pattern in text_lower:
            return replacement
    return (
        "Counselor's Note: I hear that you are feeling strongly about this. "
        "Can we discuss what you're experiencing and what you need from this relationship?"
    )


@api_view(['GET'])
def ping(request):
    """Simple health check endpoint."""
    return JsonResponse({"message": "Django API is live"})


@api_view(['POST'])
def sanitize_message(request):
    """Endpoint that accepts JSON with `content` and `sender`, returns refactored text."""
    data = request.data
    content = data.get('content', '')
    sender = data.get('sender', '')

    if not content:
        return JsonResponse({"error": "No content provided"}, status=status.HTTP_400_BAD_REQUEST)

    refactored_content = ''
    try:
        if GEMINI_API_KEY:
            model = genai.GenerativeModel('models/gemini-1.5-flash')
            prompt = (
                "You are a compassionate relationship counselor. Rephrase the following "
                "angry or accusatory message into a calm, needs-based statement that "
                "focuses on the speaker's feelings and needs rather than blame. Keep "
                "it concise (1-2 sentences). Only return the rephrased message, nothing else.\n\n"
                f"Original message: {content}\n\nRephrased message:"
            )
            response = model.generate_content(prompt)
            refactored_content = response.text.strip()
            logger.info("AI Sanitizer succeeded")
        else:
            raise RuntimeError("No GEMINI_API_KEY")
    except Exception as exc:
        logger.warning(f"AI sanitization failed ({exc}); falling back to internal rules")
        refactored_content = advanced_sanitize(content)

    return JsonResponse(
        {
            "original": content,
            "refactored": refactored_content,
            "sender": sender,
        }
    )
