"""
Seeds ONLY official, owner-supplied business metadata:
- The 22 real photography/videography services specified by the owner.
- The 11 portfolio categories specified by the owner.
- Official business contact details & About Me copy (verbatim).

NO fake bookings, NO sample clients, NO demo credentials, NO fake testimonials,
NO placeholder portfolio images, NO hardcoded YouTube videos.
"""
import re
from sqlalchemy.orm import Session
from app.models.models import Service, PortfolioCategory, SiteSetting


def _slugify(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")


OFFICIAL_SERVICES = [
    ("Wedding Photography", "Weddings & Celebrations", "Heart", "Timeless wedding storytelling capturing every ritual, emotion, and celebration with artistic precision."),
    ("Pre-Wedding Photography", "Weddings & Celebrations", "Sparkles", "Thoughtfully composed pre-wedding portraits in natural and destination settings."),
    ("Cinematic Wedding Films", "Films & Video", "Film", "Narrative-driven cinematic films edited to preserve the atmosphere and warmth of your wedding."),
    ("Traditional Photography", "Weddings & Celebrations", "Camera", "Classic, comprehensive event photography covering every ceremony and family gathering."),
    ("Traditional Videography", "Films & Video", "Video", "Complete multi-angle traditional video documentation of ceremonies and celebrations."),
    ("Live Videography & Live Streaming", "Films & Video", "Radio", "In-house live videography production setup with full cabling, instruments, and real-time streaming."),
    ("Drone Photography", "Specialty & Aerial", "Plane", "High-resolution aerial drone photography delivering sweeping perspectives of venues and events."),
    ("Aerial Photography", "Specialty & Aerial", "Compass", "Elevated aerial coverage for weddings, industrial campuses, real estate, and large-scale events."),
    ("Underwater Photography", "Specialty & Aerial", "Waves", "Specialized underwater photography capturing distinctive, creative aquatic compositions."),
    ("Industrial Photography", "Industrial & Corporate", "Factory", "Detailed documentation of industrial plants, processes, infrastructure, and operations."),
    ("Chemical Industry Photography", "Industrial & Corporate", "FlaskConical", "Safe, precise visual coverage tailored to chemical plants, laboratories, and facilities."),
    ("Manufacturing Industry Photography", "Industrial & Corporate", "Cog", "Production line, machinery, and workforce photography built for corporate communications."),
    ("Trading Industry Photography", "Industrial & Corporate", "Briefcase", "Professional imagery for trading enterprises, warehouses, logistics, and business profiles."),
    ("Automotive Photography", "Industrial & Corporate", "Car", "Refined automotive photography highlighting engineering, lines, and showroom presentation."),
    ("Corporate Photography", "Industrial & Corporate", "Building2", "Executive portraits, conferences, annual meetings, and brand documentation."),
    ("Government Photography", "Industrial & Corporate", "Landmark", "Reliable, formal documentation for government events, inaugurations, and official programs."),
    ("Product Photography", "Commercial & Product", "Package", "Clean, detail-oriented product imagery crafted for catalogs, e-commerce, and brand campaigns."),
    ("Maternity Photography", "Family & Portraits", "Sun", "Graceful, comfortable maternity sessions celebrating motherhood with natural elegance."),
    ("Baby Photography", "Family & Portraits", "Baby", "Gentle, expressive baby and child portraits preserving fleeting early milestones."),
    ("Baby Shower Photography", "Family & Portraits", "Gift", "Warm candid and traditional coverage of baby shower celebrations with family and friends."),
    ("Birthday Photography", "Family & Portraits", "Cake", "Joyful coverage of birthday milestones, candid moments, and family celebrations."),
    ("Panorama Photography", "Specialty & Aerial", "Maximize2", "Wide-format panoramic photography ideal for venues, industrial sites, and architecture."),
]

PORTFOLIO_CATEGORIES = [
    "Wedding",
    "Pre-Wedding",
    "Cinematic Films",
    "Traditional Photography",
    "Industrial Photography",
    "Corporate Photography",
    "Maternity",
    "Baby Photography",
    "Birthday",
    "Product Photography",
    "Other Events",
]

OFFICIAL_ABOUT_TEXT = (
    "I have been a professional photographer since 1989. I graduated with a degree in Fine Arts in the same year "
    "and subsequently started my own business in Bharuch, a small town in Gujarat.\n\n"
    "In the past, we used film roll cameras, but technology has since advanced, and it became necessary for all "
    "of us to adapt to the changes. I upgraded my equipment and realized the importance of leveraging technology "
    "to enhance our work in every aspect.\n\n"
    "I introduced various firsts in Bharuch, such as the first digital camera, the first Jimmy Jib crane, the "
    "first live video setup, the first drone camera, and the first mirrorless camera.\n\n"
    "Today, I work as a freelance photographer in India, Canada, and the United Kingdom, servicing a wide range "
    "of industries. I specialize in chemical industry photography, manufacturing industry photography, trading "
    "industry photography, and automotive industry photography. Additionally, I have expertise in wedding "
    "photography, pre-wedding photography, maternity photography, child photography, and product photography.\n\n"
    "Furthermore, I have my own live videography production setup equipped with various cables and instruments. "
    "I offer services in aerial photography, underwater photography, industrial photography, panorama photography, "
    "pre-wedding photography, wedding photography, corporate photography, government photography, baby shower "
    "photography, birthday photography, and various other types of photography, all under one roof."
)

OFFICIAL_SETTINGS = {
    "business_name": "Vivah Photos Bharuch",
    "tagline": "Capturing Your Beautiful Moments",
    "hero_intro": "Professional photography and live videography studio established in 1989 in Bharuch, serving India, Canada, and the United Kingdom.",
    "phone": "9898714618",
    "email": "vivahphotosrp@gmail.com",
    "instagram_url": "https://www.instagram.com/vivah_photos_bharuch/",
    "youtube_url": "https://www.youtube.com/@vivahphotosrp",
    "google_maps_url": "https://maps.app.goo.gl/XqFMnRJ92HLWizyt7",
    "address": "105, Bhrugu Manzil Shopping, Railway Station Rd, opp. S T Depot, Old Town, Bharuch, Gujarat 392001",
    "locations": "India | Canada | United Kingdom",
    "about_heading": "ABOUT ME",
    "about_content": OFFICIAL_ABOUT_TEXT,
    "about_image_url": "",
    "hero_banner_url": "",
    "logo_url": "",
}


def seed_initial_reference_data(db: Session) -> None:
    existing_services = db.query(Service).count()
    if existing_services == 0:
        for idx, (name, category, icon_name, desc) in enumerate(OFFICIAL_SERVICES, start=1):
            db.add(
                Service(
                    name=name,
                    slug=_slugify(name),
                    category=category,
                    short_description=desc,
                    description=desc,
                    icon_name=icon_name,
                    display_order=idx,
                    is_active=True,
                )
            )

    existing_cats = db.query(PortfolioCategory).count()
    if existing_cats == 0:
        for idx, name in enumerate(PORTFOLIO_CATEGORIES, start=1):
            db.add(
                PortfolioCategory(
                    name=name,
                    slug=_slugify(name),
                    display_order=idx,
                    is_active=True,
                )
            )

    for key, value in OFFICIAL_SETTINGS.items():
        if not db.query(SiteSetting).filter(SiteSetting.setting_key == key).first():
            db.add(SiteSetting(setting_key=key, setting_value=value, setting_type="text"))

    db.commit()
