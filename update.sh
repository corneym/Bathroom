
#!/bin/bash

set -e

cd "$(dirname "$0")"

echo "Generating photograph index..."
python processing/generate_index.py

echo "Staging website changes..."
git add website/

if git diff --cached --quiet; then
    echo "No changes to deploy."
    exit 0
fi

echo "Committing changes..."
git commit -m "Update renovation photographs - $(date '+%Y-%m-%d %H:%M')"

echo "Pushing to GitHub..."
git push

echo ""
echo "Push successful."
echo "GitHub Actions will now deploy the website."
echo "https://decanoic.net/bathroom/"
