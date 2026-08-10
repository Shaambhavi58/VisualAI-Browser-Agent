import base64
import json
import os
import re

from fastapi import HTTPException, status
from google import genai
from google.genai import types


SYSTEM_PROMPT = """
Analyze this consented browser screenshot.

Return only a valid JSON object with exactly these fields:
{
  "summary": "one concise description of the visible screen",
  "activity": "the likely user activity",
  "page_type": "search, article, documentation, shopping, form, dashboard, video, social, or other",
  "visible_elements": ["up to five important visible interface elements"],
  "sensitive_content_detected": false,
  "confidence": 0.0
}

Never transcribe passwords, access tokens, payment information,
private messages, email addresses, phone numbers, or sensitive values.
If sensitive content might be visible, set
sensitive_content_detected to true without repeating that information.
"""


def clean_json_response(value: str) -> str:
    value = value.strip()

    value = re.sub(
        r"^```(?:json)?\s*",
        "",
        value,
        flags=re.IGNORECASE,
    )
    value = re.sub(r"\s*```$", "", value)

    return value.strip()


def decode_image_data(image_data: str) -> tuple[bytes, str]:
    supported_prefixes = {
        "data:image/jpeg;base64,": "image/jpeg",
        "data:image/png;base64,": "image/png",
    }

    for prefix, mime_type in supported_prefixes.items():
        if image_data.startswith(prefix):
            encoded_image = image_data[len(prefix):]

            try:
                return (
                    base64.b64decode(
                        encoded_image,
                        validate=True,
                    ),
                    mime_type,
                )
            except ValueError as error:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Invalid screenshot encoding",
                ) from error

    raise HTTPException(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        detail="Only JPEG and PNG data URLs are supported",
    )


def analyze_browser_screen(
    image_data: str,
    page_url: str,
    page_title: str | None,
) -> dict:
    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="GEMINI_API_KEY is not configured",
        )

    model = os.getenv(
        "GEMINI_VISION_MODEL",
        "gemini-3-flash-preview",
    )

    image_bytes, mime_type = decode_image_data(image_data)
    client = genai.Client(api_key=api_key)

    prompt = (
        f"{SYSTEM_PROMPT}\n"
        f"Page title: {page_title or 'Unknown'}\n"
        f"Page URL: {page_url}"
    )

    try:
        response = client.models.generate_content(
            model=model,
            contents=[
                prompt,
                types.Part.from_bytes(
                    data=image_bytes,
                    mime_type=mime_type,
                ),
            ],
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.1,
            ),
        )

        parsed = json.loads(
            clean_json_response(response.text)
        )

    except json.JSONDecodeError as error:
        print(
            f"Gemini JSON error: {error}",
            flush=True,
        )

        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Gemini returned invalid JSON",
        ) from error

    except Exception as error:
        print(
            f"Gemini vision error: "
            f"{type(error).__name__}: {error}",
            flush=True,
        )

        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Gemini vision analysis failed: {error}",
        ) from error

    visible_elements = parsed.get("visible_elements", [])

    if not isinstance(visible_elements, list):
        visible_elements = []

    try:
        confidence = float(parsed.get("confidence", 0.0))
    except (TypeError, ValueError):
        confidence = 0.0

    return {
        "summary": str(
            parsed.get("summary", "Screen analyzed")
        ),
        "activity": str(
            parsed.get("activity", "Unknown activity")
        ),
        "page_type": str(
            parsed.get("page_type", "other")
        ),
        "visible_elements": [
            str(item) for item in visible_elements
        ][:5],
        "sensitive_content_detected": bool(
            parsed.get(
                "sensitive_content_detected",
                False,
            )
        ),
        "confidence": max(
            0.0,
            min(1.0, confidence),
        ),
        "model": model,
    }