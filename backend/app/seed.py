"""Idempotent sample data for demos, local development, and judge walkthroughs."""

from __future__ import annotations

import logging
import math
from datetime import datetime, timedelta
from pathlib import Path

from PIL import Image, ImageDraw
from sqlalchemy import select
from sqlalchemy.orm import Session

from .config import settings
from .database import SessionLocal
from .models import Claim, Notification, Report, User, utcnow
from .security import hash_password
from .services.detection import detection_service
from .services.embeddings import embedding_service
from .services.matching import recompute_for_report

logger = logging.getLogger("findora.seed")

SAMPLES = settings.upload_dir / "samples"
DEMO_ACCOUNTS = [
    {
        "name": "Campus Admin",
        "email": "admin@findora.edu",
        "password": "Admin@123",
        "role": "admin",
        "department": "Student Affairs",
        "avatar_color": "#FF9900",
    },
    {
        "name": "Aarav Sharma",
        "email": "student@findora.edu",
        "password": "Student@123",
        "role": "student",
        "student_id": "CSE2026001",
        "department": "Computer Science",
        "phone": "+91 98765 43210",
        "avatar_color": "#2563EB",
    },
    {
        "name": "Priya Nair",
        "email": "priya@findora.edu",
        "password": "Student@123",
        "role": "student",
        "student_id": "ECE2026014",
        "department": "Electronics",
        "phone": "+91 98111 22334",
        "avatar_color": "#0F766E",
    },
    {
        "name": "Rohan Verma",
        "email": "rohan@findora.edu",
        "password": "Student@123",
        "role": "student",
        "student_id": "ME2026042",
        "department": "Mechanical",
        "phone": "+91 99887 66554",
        "avatar_color": "#7C3AED",
    },
    {
        "name": "Neha Iyer",
        "email": "neha@findora.edu",
        "password": "Student@123",
        "role": "student",
        "student_id": "BBA2026019",
        "department": "Management",
        "phone": "+91 90000 11223",
        "avatar_color": "#DC2626",
    },
]


def _gradient_background(draw: ImageDraw.ImageDraw, width: int, height: int, left: tuple, right: tuple):
    for y in range(height):
        ratio = y / max(1, height - 1)
        color = tuple(int(left[i] * (1 - ratio) + right[i] * ratio) for i in range(3))
        draw.line([(0, y), (width, y)], fill=color)
    for radius, alpha in [(260, 12), (160, 18)]:
        overlay = Image.new("RGBA", (width, height), (0, 0, 0, 0))
        overlay_draw = ImageDraw.Draw(overlay)
        overlay_draw.ellipse(
            [width - radius - 90, -radius // 2, width + radius, radius * 1.5],
            fill=(255, 255, 255, alpha),
        )
        return overlay


def _create_sample_images() -> dict[str, str]:
    SAMPLES.mkdir(parents=True, exist_ok=True)
    width, height = 900, 620
    specs = {
        "phone": ((16, 42, 67), (30, 64, 95)),
        "laptop": ((23, 37, 58), (56, 72, 104)),
        "keys": ((72, 42, 15), (214, 120, 20)),
        "bag": ((29, 42, 58), (71, 85, 105)),
        "bottle": ((12, 58, 68), (20, 130, 120)),
        "wallet": ((52, 32, 24), (120, 72, 40)),
        "idcard": ((25, 38, 90), (52, 79, 160)),
        "earbuds": ((43, 20, 60), (101, 52, 133)),
    }
    files: dict[str, str] = {}
    for name, (left, right) in specs.items():
        image = Image.new("RGB", (width, height), left)
        draw = ImageDraw.Draw(image)
        for y in range(height):
            ratio = y / (height - 1)
            color = tuple(int(left[i] * (1 - ratio) + right[i] * ratio) for i in range(3))
            draw.line([(0, y), (width, y)], fill=color)
        # Soft background discs.
        draw.ellipse([620, -120, 1080, 340], fill=tuple(min(255, c + 18) for c in right))
        draw.ellipse([-130, 430, 260, 810], fill=tuple(max(0, c - 6) for c in left))
        orange = (255, 153, 0)
        white = (244, 247, 252)
        ink = (15, 23, 42)

        if name == "phone":
            draw.rounded_rectangle([356, 110, 544, 508], radius=38, fill=ink, outline=(148, 163, 184), width=3)
            draw.rounded_rectangle([371, 132, 529, 482], radius=27, fill=(22, 30, 48))
            draw.rounded_rectangle([400, 91, 500, 112], radius=10, fill=ink)
            draw.ellipse([394, 170, 506, 282], fill=orange)
            draw.text((416, 208), "13", fill=ink)
            draw.rounded_rectangle([420, 330, 480, 338], radius=4, fill=(100, 116, 139))
            draw.rounded_rectangle([420, 354, 480, 362], radius=4, fill=(71, 85, 105))
        elif name == "laptop":
            draw.rounded_rectangle([205, 112, 695, 430], radius=18, fill=(15, 23, 42), outline=(203, 213, 225), width=4)
            draw.rounded_rectangle([230, 138, 670, 402], radius=8, fill=(31, 41, 55))
            draw.polygon([(145, 455), (755, 455), (830, 505), (70, 505)], fill=(226, 232, 240))
            draw.rounded_rectangle([387, 470, 513, 482], radius=6, fill=(148, 163, 184))
            draw.ellipse([277, 190, 380, 293], outline=orange, width=7)
            draw.rounded_rectangle([420, 210, 590, 228], radius=4, fill=(148, 163, 184))
            draw.rounded_rectangle([420, 250, 548, 264], radius=4, fill=(100, 116, 139))
        elif name == "keys":
            draw.ellipse([214, 170, 378, 334], outline=orange, width=22)
            draw.rounded_rectangle([348, 235, 625, 283], radius=20, fill=(226, 232, 240))
            draw.rounded_rectangle([585, 273, 617, 360], radius=8, fill=(226, 232, 240))
            draw.rounded_rectangle([515, 273, 547, 344], radius=8, fill=(226, 232, 240))
            draw.rounded_rectangle([676, 344, 748, 454], radius=14, fill=(239, 68, 68))
            draw.ellipse([697, 351, 727, 381], fill=(254, 226, 226))
            draw.text((699, 406), "CAMPUS", fill=white)
        elif name == "bag":
            draw.arc([300, 132, 600, 380], start=180, end=360, fill=(203, 213, 225), width=18)
            draw.rounded_rectangle([238, 228, 662, 525], radius=62, fill=(30, 41, 59), outline=(100, 116, 139), width=4)
            draw.rounded_rectangle([292, 318, 608, 458], radius=34, fill=(51, 65, 85))
            draw.rounded_rectangle([400, 358, 500, 378], radius=8, fill=orange)
            draw.ellipse([292, 250, 314, 272], fill=(203, 213, 225))
            draw.ellipse([586, 250, 608, 272], fill=(203, 213, 225))
        elif name == "bottle":
            draw.rounded_rectangle([367, 128, 533, 504], radius=78, fill=(15, 118, 110), outline=(204, 251, 241), width=4)
            draw.rounded_rectangle([400, 90, 500, 154], radius=18, fill=(226, 232, 240))
            draw.rounded_rectangle([387, 235, 513, 315], radius=12, fill=(240, 253, 250))
            draw.text((411, 258), "H2O", fill=(15, 118, 110))
            draw.ellipse([390, 380, 510, 470], outline=orange, width=9)
        elif name == "wallet":
            draw.rounded_rectangle([250, 175, 650, 455], radius=32, fill=(92, 51, 28), outline=(217, 119, 6), width=4)
            draw.rounded_rectangle([250, 242, 650, 454], radius=32, fill=(120, 68, 38))
            draw.rounded_rectangle([540, 292, 670, 374], radius=20, fill=(66, 32, 18))
            draw.ellipse([580, 315, 620, 355], fill=orange)
            draw.rounded_rectangle([294, 268, 436, 290], radius=5, fill=(245, 158, 11))
            draw.rounded_rectangle([294, 305, 384, 319], radius=4, fill=(217, 119, 6))
        elif name == "idcard":
            draw.rounded_rectangle([215, 145, 685, 485], radius=28, fill=(241, 245, 249), outline=(148, 163, 184), width=3)
            draw.rounded_rectangle([215, 145, 685, 225], radius=28, fill=(30, 58, 138))
            draw.rounded_rectangle([215, 195, 685, 225], fill=(30, 58, 138))
            draw.text((262, 171), "FINDORA UNIVERSITY", fill=white)
            draw.rounded_rectangle([262, 270, 395, 403], radius=14, fill=(203, 213, 225))
            draw.ellipse([295, 291, 362, 358], fill=(100, 116, 139))
            draw.rounded_rectangle([430, 272, 625, 294], radius=5, fill=(30, 41, 59))
            draw.rounded_rectangle([430, 316, 590, 334], radius=4, fill=(100, 116, 139))
            draw.rounded_rectangle([430, 354, 550, 372], radius=4, fill=(100, 116, 139))
            draw.rounded_rectangle([262, 428, 335, 448], radius=5, fill=orange)
        elif name == "earbuds":
            draw.rounded_rectangle([305, 174, 595, 482], radius=62, fill=(241, 245, 249), outline=(203, 213, 225), width=4)
            draw.ellipse([335, 236, 430, 331], fill=(30, 41, 59))
            draw.ellipse([470, 236, 565, 331], fill=(30, 41, 59))
            draw.rounded_rectangle([342, 363, 558, 378], radius=6, fill=(148, 163, 184))
            draw.ellipse([430, 398, 470, 438], fill=orange)

        # Add a subtle white frame and label-free finish.
        draw.rounded_rectangle([24, 24, width - 24, height - 24], radius=26, outline=(255, 255, 255, 40), width=2)
        target = SAMPLES / f"{name}.jpg"
        image.save(target, quality=90)
        files[name] = f"/uploads/samples/{name}.jpg"
    return files


def _report(
    *,
    item_type: str,
    name: str,
    category: str,
    description: str,
    location: str,
    hours_ago: float,
    reporter: User,
    image_url: str,
) -> Report:
    occurred = utcnow() - timedelta(hours=hours_ago)
    image_path = settings.upload_dir / image_url.replace("/uploads/", "").replace("/", "\\")
    image_embedding, image_engine = embedding_service.embed_image(image_path)
    text_embedding, text_engine = embedding_service.embed_text(
        f"{name} {category} {description} {location}"
    )
    labels, detection_engine = detection_service.detect(image_path, category)
    return Report(
        item_type=item_type,
        name=name,
        category=category,
        description=description,
        location=location,
        occurred_at=occurred,
        status="active",
        image_url=image_url,
        image_path=str(image_path),
        image_embedding=image_embedding,
        text_embedding=text_embedding,
        embedding_engine=f"{image_engine} / {text_engine}",
        detected_labels=labels,
        detection_engine=detection_engine,
        reporter_id=reporter.id,
        created_at=occurred + timedelta(minutes=18),
        updated_at=occurred + timedelta(minutes=18),
    )


def seed_database(db: Session | None = None) -> bool:
    """Seed once. Returns True when sample data was inserted."""
    close_session = False
    if db is None:
        db = SessionLocal()
        close_session = True
    try:
        if db.scalar(select(User.id).limit(1)):
            return False
        logger.info("Seeding FINDORA demo data")
        images = _create_sample_images()
        users: dict[str, User] = {}
        for account in DEMO_ACCOUNTS:
            user = User(
                name=account["name"],
                email=account["email"],
                password_hash=hash_password(account["password"]),
                role=account["role"],
                student_id=account.get("student_id"),
                department=account.get("department"),
                phone=account.get("phone"),
                avatar_color=account["avatar_color"],
            )
            db.add(user)
            db.flush()
            users[account["email"]] = user

        aarav = users["student@findora.edu"]
        priya = users["priya@findora.edu"]
        rohan = users["rohan@findora.edu"]
        neha = users["neha@findora.edu"]
        admin = users["admin@findora.edu"]

        reports = [
            _report(
                item_type="lost",
                name="Black iPhone 13 with Blue Case",
                category="Phone",
                description=(
                    "Lost my black iPhone 13 in a deep blue silicone case near the Central Library "
                    "issue desk. Lock screen shows a mountain wallpaper. There is a small scratch "
                    "on the bottom-left corner and a white cable in the side pocket."
                ),
                location="Central Library",
                hours_ago=7.2,
                reporter=aarav,
                image_url=images["phone"],
            ),
            _report(
                item_type="found",
                name="Black Phone in Blue Case Found",
                category="Phone",
                description=(
                    "Found a black iPhone with a blue protective case on a study table in the Central "
                    "Library second-floor reading area. The phone has a mountain wallpaper and a small "
                    "scratch near the charging port. Submitted to the library help desk."
                ),
                location="Central Library",
                hours_ago=4.8,
                reporter=priya,
                image_url=images["phone"],
            ),
            _report(
                item_type="lost",
                name="Silver MacBook Air 13-inch",
                category="Laptop",
                description=(
                    "Silver MacBook Air with a circular orange AWS sticker on the lid and a black "
                    "hard shell. Lost after the cloud computing lab in CSE Block room 204. Charger "
                    "was in a separate grey sleeve."
                ),
                location="CSE Block",
                hours_ago=27,
                reporter=rohan,
                image_url=images["laptop"],
            ),
            _report(
                item_type="found",
                name="MacBook in Grey Sleeve",
                category="Laptop",
                description=(
                    "A silver laptop with an orange round sticker was left in CSE Block room 204 "
                    "after the afternoon lab. It is in a grey sleeve with a charger. Kept with the "
                    "department office for safekeeping."
                ),
                location="CSE Block",
                hours_ago=25.5,
                reporter=aarav,
                image_url=images["laptop"],
            ),
            _report(
                item_type="lost",
                name="Red Keychain with Hostel Keys",
                category="Keys",
                description=(
                    "Three keys on a steel ring with a red rectangular 'CAMPUS' keychain. One key has "
                    "a small blue cap. Lost between the Main Canteen and Hostel B, likely around "
                    "lunchtime."
                ),
                location="Main Canteen",
                hours_ago=54,
                reporter=neha,
                image_url=images["keys"],
            ),
            _report(
                item_type="found",
                name="Set of Keys with Red Tag",
                category="Keys",
                description=(
                    "Found a set of three keys with a red keychain near the Student Activity Centre "
                    "notice board. The keychain has the word CAMPUS printed on it. Handed to the SAC help desk."
                ),
                location="Student Activity Centre",
                hours_ago=49,
                reporter=aarav,
                image_url=images["keys"],
            ),
            _report(
                item_type="lost",
                name="Navy Blue Wildcraft Backpack",
                category="Bag",
                description=(
                    "Navy blue Wildcraft backpack with a grey front pocket, orange zipper pulls, and "
                    "a calculus textbook inside. Lost at the Sports Complex after badminton practice."
                ),
                location="Sports Complex",
                hours_ago=80,
                reporter=priya,
                image_url=images["bag"],
            ),
            _report(
                item_type="found",
                name="Navy Backpack Near Sports Complex",
                category="Bag",
                description=(
                    "Large navy backpack with a dark grey pocket and an orange zipper pull was left on "
                    "the bleachers beside the badminton court. Contains study material. Deposited at "
                    "the sports office."
                ),
                location="Sports Complex",
                hours_ago=76,
                reporter=neha,
                image_url=images["bag"],
            ),
            _report(
                item_type="lost",
                name="Teal Steel Water Bottle",
                category="Water Bottle",
                description=(
                    "Teal-coloured steel water bottle, 750ml, with an orange ring around the base and "
                    "H2O printed on the front. Lost during the cultural fest rehearsal at the Auditorium."
                ),
                location="Auditorium",
                hours_ago=120,
                reporter=aarav,
                image_url=images["bottle"],
            ),
            _report(
                item_type="found",
                name="Teal Bottle with Orange Base Ring",
                category="Water Bottle",
                description=(
                    "Found a teal steel bottle with an orange ring at the bottom in the Main Canteen "
                    "seating area. It has H2O written on the side. Now with the canteen supervisor."
                ),
                location="Main Canteen",
                hours_ago=112,
                reporter=rohan,
                image_url=images["bottle"],
            ),
            _report(
                item_type="lost",
                name="Brown Leather Wallet",
                category="Wallet",
                description=(
                    "Brown bi-fold leather wallet containing my library card and a small family photo. "
                    "Distinctive white stitching on the back and an orange oval clasp. Lost near Admin Block."
                ),
                location="Admin Block",
                hours_ago=200,
                reporter=neha,
                image_url=images["wallet"],
            ),
            _report(
                item_type="found",
                name="Brown Wallet with Library Card",
                category="Wallet",
                description=(
                    "Found a brown leather wallet on the steps of Admin Block. It contains a FINDORA "
                    "library card and a family photo. Orange oval clasp on the front. Submitted to admin reception."
                ),
                location="Admin Block",
                hours_ago=196,
                reporter=priya,
                image_url=images["wallet"],
            ),
            _report(
                item_type="found",
                name="Student ID Card - A. Sharma",
                category="ID Card",
                description=(
                    "Found a student ID card with a blue lanyard near the Admin Block photocopy counter. "
                    "The card belongs to a Computer Science student. Kept at reception for verification."
                ),
                location="Admin Block",
                hours_ago=18,
                reporter=neha,
                image_url=images["idcard"],
            ),
            _report(
                item_type="lost",
                name="White Wireless Earbuds and Case",
                category="Earbuds",
                description=(
                    "White wireless earbuds in a matching charging case, with a tiny orange dot on the "
                    "case lid. Lost in the Central Library after a late study session. Bluetooth name is 'Aarav Buds'."
                ),
                location="Central Library",
                hours_ago=30,
                reporter=aarav,
                image_url=images["earbuds"],
            ),
        ]
        db.add_all(reports)
        db.commit()
        for report in reports:
            db.refresh(report)
        for report in reports:
            report_id = report.id
            recompute_for_report(db, report, notify=False, commit=False)
            db.commit()

        phone_found = reports[1]
        laptop_found = reports[3]
        keys_found = reports[5]
        bottle_found = reports[9]
        wallet_found = reports[11]

        claims = [
            Claim(
                report_id=phone_found.id,
                claimant_id=aarav.id,
                ownership_answer=(
                    "My lock screen is a mountain photo taken in Manali. The phone has a small scratch "
                    "above the charging port and the case has a tiny mark from my hostel key. My phone "
                    "number ends in 3210."
                ),
                contact_phone="+91 98765 43210",
                status="pending",
                created_at=utcnow() - timedelta(hours=3),
            ),
            Claim(
                report_id=laptop_found.id,
                claimant_id=rohan.id,
                ownership_answer=(
                    "The MacBook Air is silver and has my round orange AWS Community sticker on the lid. "
                    "The lock screen is a black-and-white city photo. The charger brick has my initials "
                    "RV written in silver marker."
                ),
                contact_phone="+91 99887 66554",
                status="pending",
                created_at=utcnow() - timedelta(hours=21),
            ),
            Claim(
                report_id=keys_found.id,
                claimant_id=rohan.id,
                ownership_answer=(
                    "I think these keys might belong to my friend, but I cannot describe the remaining "
                    "key tags or the room they open."
                ),
                contact_phone="+91 99887 66554",
                status="rejected",
                admin_note="Claimant could not identify the room or hidden key tags. Please ask the actual owner to claim.",
                reviewed_by=admin.id,
                reviewed_at=utcnow() - timedelta(hours=38),
                created_at=utcnow() - timedelta(hours=42),
            ),
            Claim(
                report_id=bottle_found.id,
                claimant_id=aarav.id,
                ownership_answer=(
                    "It is a 750ml teal bottle with an orange silicone ring at the base and H2O printed "
                    "in white. I bought it from the campus store and there is a small dent on the left side."
                ),
                contact_phone="+91 98765 43210",
                status="approved",
                admin_note="Identifying details verified against the physical item. Pickup arranged at Student Affairs.",
                reviewed_by=admin.id,
                reviewed_at=utcnow() - timedelta(hours=60),
                created_at=utcnow() - timedelta(hours=70),
            ),
            Claim(
                report_id=wallet_found.id,
                claimant_id=neha.id,
                ownership_answer=(
                    "The wallet contains my library card with ID BBA2026019 and a photo of my family. "
                    "The back has white stitching and the clasp is orange. My initials NI are written on the inner flap."
                ),
                contact_phone="+91 90000 11223",
                status="approved",
                admin_note="Library card and photo match. Item returned at admin reception.",
                reviewed_by=admin.id,
                reviewed_at=utcnow() - timedelta(hours=150),
                recovered_at=utcnow() - timedelta(hours=142),
                created_at=utcnow() - timedelta(hours=166),
            ),
        ]
        bottle_found.status = "recovered"
        wallet_found.status = "recovered"
        db.add_all(claims)

        db.add_all(
            [
                Notification(
                    user_id=aarav.id,
                    title="Welcome to FINDORA",
                    message="Report lost or found items, review AI-assisted matches, and track your claims from one dashboard.",
                    type="info",
                    link="/dashboard",
                    created_at=utcnow() - timedelta(days=2),
                ),
                Notification(
                    user_id=aarav.id,
                    title="Potential match found",
                    message='FINDORA found a possible match for "Black iPhone 13 with Blue Case" at Central Library.',
                    type="match",
                    link=f"/reports/{reports[0].id}",
                    created_at=utcnow() - timedelta(hours=4),
                ),
                Notification(
                    user_id=aarav.id,
                    title="Ownership claim approved",
                    message='Your ownership claim for "Teal Bottle with Orange Base Ring" was approved. The AI did not make this decision; campus admin verified it.',
                    type="success",
                    link="/claims",
                    created_at=utcnow() - timedelta(hours=60),
                    is_read=True,
                ),
                Notification(
                    user_id=aarav.id,
                    title="Recovery confirmed",
                    message="Your teal bottle has been marked recovered. Thank you for using FINDORA.",
                    type="success",
                    link="/claims",
                    created_at=utcnow() - timedelta(hours=55),
                ),
                Notification(
                    user_id=admin.id,
                    title="3 claims awaiting review",
                    message="Ownership claims are waiting in the admin console. Private answers are visible only to you.",
                    type="claim",
                    link="/admin/claims",
                    created_at=utcnow() - timedelta(hours=2),
                ),
            ]
        )
        db.commit()
        logger.info(
            "Seeded %s users, %s reports, %s claims", len(users), len(reports), len(claims)
        )
        return True
    finally:
        if close_session:
            db.close()


if __name__ == "__main__":
    from .database import init_db

    logging.basicConfig(level=logging.INFO)
    init_db()
    seed_database()
    print("Demo data ready. admin@findora.edu / Admin@123")
