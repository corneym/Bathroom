
import json
import re
from pathlib import Path
from datetime import datetime

PROJECT_DIR = Path(__file__).resolve().parent.parent
WEBSITE_DIR = PROJECT_DIR / "website"
PHOTOS_DIR = WEBSITE_DIR / "photos"
INDEX_FILE = WEBSITE_DIR / "photos.json"

FILENAME_PATTERN = re.compile(
    r"(\d{8})_(\d{6})\.jpe?g",
    re.IGNORECASE
)

DATE_OVERRIDES = {
    "20261126_062348": "2026-11-25",
    "20261126_062400": "2026-11-25",
    "20261126_062412": "2026-11-25",
    "20261126_062427": "2026-11-25"
}

photos = []

for wall in range(1, 5):

    wall_dir = PHOTOS_DIR / f"wall{wall}"

    for file in sorted(wall_dir.iterdir()):

        if not file.is_file():
            continue

        match = FILENAME_PATTERN.fullmatch(file.name)

        if not match:
            continue

        try:
            timestamp = datetime.strptime(
                match.group(1) + match.group(2),
                "%Y%m%d%H%M%S"
            )
        except ValueError:
            print(f"Invalid timestamp: {file.name}")
            continue

        capture_date = timestamp.strftime("%Y-%m-%d")

        progress_date = DATE_OVERRIDES.get(
            file.stem, capture_date
        )

        photos.append({
            "wall": wall,
            "date": progress_date,
            "capture_date": capture_date,
            "time": timestamp.strftime("%H:%M:%S"),
            "src": file.relative_to(WEBSITE_DIR).as_posix()
        })

photos.sort(
    key=lambda photo: (
        photo["date"],
        photo["wall"],
        photo["time"]
    )
)

# Retain only the latest photograph for each wall
# on each renovation progress date.

daily_photos = {}

for photo in photos:

    key = (photo["date"], photo["wall"])

    daily_photos[key] = photo

photos = list(daily_photos.values())

with INDEX_FILE.open("w", encoding="utf-8") as output:
    json.dump({"photos": photos}, output, indent=4)

print(f"Indexed {len(photos)} photographs.")

for wall in range(1, 5):
    count = sum(photo["wall"] == wall for photo in photos)
    print(f"Wall {wall}: {count} photographs")
