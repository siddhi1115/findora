"""Optional Amazon Bedrock writing assistant with a rule-based fallback.

The assistant can draft descriptions and verification questions only. It has no
authority to approve ownership; approval is always an explicit admin action.
"""

from __future__ import annotations

import json

from ..config import settings

DISCLAIMER = (
    "AI-generated suggestion for drafting only. Ownership is reviewed and approved "
    "exclusively by a campus administrator."
)

CATEGORY_QUESTIONS = {
    "Phone": [
        "What lock-screen wallpaper or case is on the phone?",
        "Can you describe any scratches, dents, or stickers on the device?",
        "Which mobile number and carrier SIM are associated with it?",
    ],
    "Laptop": [
        "What is the device brand, model, or serial-number suffix?",
        "Describe any stickers, sleeve, charger, or port damage.",
        "What appears on the lock screen or desktop wallpaper?",
    ],
    "ID Card": [
        "What is the name and registration number printed on the card?",
        "Describe any lanyard, holder, or stickers attached to it.",
        "Which department and expiry date appear on the card?",
    ],
    "Keys": [
        "How many keys are on the ring and what types are they?",
        "Describe any keychain, tag, or identifying mark.",
        "Which room or vehicle do the keys belong to?",
    ],
    "Bag": [
        "What items and compartments are inside the bag?",
        "Describe the brand, colour, straps, and any pins or patches.",
        "Is there a name tag, receipt, or hidden label inside?",
    ],
    "Wallet": [
        "What cards, cash amount, or documents are inside?",
        "Describe the brand, colour, stitching, and any marks.",
        "What name is embossed or written inside?",
    ],
    "Books": [
        "Which title, author, or subject is printed on the cover?",
        "Describe handwritten notes, name labels, or bookmarks.",
        "Which edition or ISBN appears on the book?",
    ],
    "Earbuds": [
        "Describe the charging case, colour, and any scratches.",
        "What device name appears when the earbuds connect?",
        "Describe any ear-tip size or unique accessory.",
    ],
    "Water Bottle": [
        "What brand, colour, and capacity is the bottle?",
        "Describe stickers, dents, engravings, or the cap.",
        "What is written on any name label?",
    ],
}

GENERIC_QUESTIONS = [
    "What unique identifying detail is not visible in the public photo?",
    "Can you describe a mark, engraving, receipt, or accessory that proves ownership?",
    "When and where did you last use the item?",
]


class AIService:
    def _bedrock(self, prompt: str) -> str | None:
        if not settings.enable_bedrock:
            return None
        try:  # pragma: no cover - requires AWS credentials / optional extra
            import boto3  # type: ignore

            client = boto3.client("bedrock-runtime", region_name=settings.aws_region)
            body = {
                "anthropic_version": "bedrock-2023-05-31",
                "max_tokens": 500,
                "temperature": 0.2,
                "messages": [{"role": "user", "content": prompt}],
            }
            response = client.invoke_model(
                modelId=settings.bedrock_model_id,
                body=json.dumps(body),
                contentType="application/json",
                accept="application/json",
            )
            payload = json.loads(response["body"].read())
            return payload.get("content", [{}])[0].get("text", "").strip() or None
        except Exception:
            return None

    def suggest_description(
        self,
        item_type: str,
        name: str,
        category: str,
        location: str,
        keywords: str,
    ) -> tuple[str, str]:
        if settings.enable_bedrock:
            prompt = (
                "You are helping a university student write a factual lost-and-found report. "
                "Do not invent serial numbers or identifying secrets. Return one concise 2-3 "
                f"paragraph description. Item type: {item_type}. Item: {name}. Category: "
                f"{category}. Location: {location or 'campus'}. Keywords: {keywords or 'none'}."
            )
            result = self._bedrock(prompt)
            if result:
                return result, "Amazon Bedrock"
        # Rule-based fallback: factual, template-driven, and clearly labelled.
        action = "lost" if item_type == "lost" else "found"
        location_text = location or "on campus"
        keyword_text = f" Distinctive details include {keywords.strip()}." if keywords.strip() else ""
        if action == "lost":
            text = (
                f"I lost my {name.lower()} ({category.lower()}) near {location_text}. "
                f"It went missing from my possession and I would appreciate any help locating it.{keyword_text} "
                "I can accurately describe additional hidden details and provide proof of ownership "
                "to campus administration. Please submit a claim or contact me if you have information."
            )
        else:
            text = (
                f"I found a {name.lower()} ({category.lower()}) near {location_text}. "
                "The item is currently being held safely and has not been handed to an individual "
                f"without verification.{keyword_text} If this may be yours, submit an ownership claim "
                "with a specific identifying detail that is not visible in the photo."
            )
        return text, "Rule-based template (Bedrock disabled or unavailable)"

    def verification_questions(
        self, report_name: str, category: str, description: str
    ) -> tuple[list[str], str]:
        if settings.enable_bedrock:
            prompt = (
                "Draft four short, specific verification questions an administrator can use to "
                "verify ownership of a lost item. Ask about hidden details not visible in a public "
                "photo. Never decide ownership. Item: "
                f"{report_name}. Category: {category}. Description: {description[:800]}. "
                "Return only a JSON array of four question strings."
            )
            result = self._bedrock(prompt)
            if result:
                try:
                    start, end = result.find("["), result.rfind("]")
                    questions = json.loads(result[start : end + 1])
                    clean = [str(question).strip() for question in questions if str(question).strip()]
                    if clean:
                        return clean[:4], "Amazon Bedrock"
                except (ValueError, json.JSONDecodeError):
                    pass
        questions = LIST_QUESTIONS.get(category.lower(), CATEGORY_QUESTIONS.get(category, GENERIC_QUESTIONS))
        return list(questions), "Rule-based fallback (Bedrock disabled or unavailable)"


LIST_QUESTIONS = CATEGORY_QUESTIONS
ai_service = AIService()
