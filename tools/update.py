"""Turns the files in add-here into web-ready copies in resume/ and photos/."""
import re, shutil, subprocess, sys, tempfile
from pathlib import Path
try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("One helper is missing. Run this once in Terminal, then try again:\n  python3 -m pip install --user pillow")

root = Path(__file__).resolve().parent.parent
inbox, changed = root / "add-here", 0
HOBBIES = "capybara|baking|matcha|games|hardware"
tmp = Path(tempfile.mkdtemp())

def has_phone(pdf):
    if not shutil.which("pdftotext"):
        return None
    text = subprocess.run(["pdftotext", str(pdf), "-"], capture_output=True, text=True).stdout
    return bool(re.search(r"\(?\d{3}\)?[\s.\-\u00ad\u2010-\u2015]*\d{3}[\s.\-\u00ad\u2010-\u2015]*\d{4}(?!\d)", text))

def resume(pdf):
    phone = has_phone(pdf)
    if phone is not False:
        print("This resume shows a phone number." if phone else "I could not check this resume for a phone number.")
        if input("Anyone could see it on your site. Use this resume anyway? (y/n) ").strip().lower() != "y":
            print("  Resume skipped. The old one is still on your site.")
            return 0
    if shutil.which("pdftoppm"):
        subprocess.run(["pdftoppm", "-r", "170", "-png", "-singlefile", str(pdf), str(tmp / "page")], check=True)
        page = tmp / "page.png"
    else:
        subprocess.run(["qlmanage", "-t", "-s", "1900", "-o", str(tmp), str(pdf)], check=True, capture_output=True)
        page = tmp / (pdf.name + ".png")
    (root / "resume").mkdir(exist_ok=True)
    Image.open(page).convert("RGB").save(root / "resume" / "resume.png", optimize=True)
    print("  Resume updated from", pdf.name)
    return 1

def photo(src, name):
    use = src
    if src.suffix.lower() in (".heic", ".heif"):
        use = tmp / (name + ".jpg")
        subprocess.run(["sips", "-s", "format", "jpeg", str(src), "--out", str(use)], check=True, capture_output=True)
    im = ImageOps.exif_transpose(Image.open(use)).convert("RGB")
    im.thumbnail((1600, 1600))
    clean = Image.new("RGB", im.size)  # a fresh image carries no location or camera details
    clean.paste(im)
    (root / "photos").mkdir(exist_ok=True)
    clean.save(root / "photos" / (name + ".jpg"), quality=85)
    print("  Photo added:", name)
    return 1

pdfs = []
for f in sorted(inbox.iterdir()):
    if f.name == "README.txt" or f.name.startswith("."):
        continue
    m = re.fullmatch(rf"({HOBBIES})(?:[-_ ]?(\d+))?", f.stem.strip().lower())
    try:
        if f.suffix.lower() == ".pdf" and "resume" in f.stem.lower():
            pdfs.append(f)
        elif m and f.suffix.lower() in (".heic", ".heif", ".jpg", ".jpeg", ".png", ".webp"):
            changed += photo(f, m[1] + (f"-{m[2]}" if m[2] and m[2] != "1" else ""))
        else:
            print(f"  Skipped {f.name}: see add-here/README.txt for the names to use")
    except Exception as e:
        print(f"  Could not use {f.name}: {e}")
if pdfs:
    changed += resume(max(pdfs, key=lambda p: p.stat().st_mtime))
shutil.rmtree(tmp, ignore_errors=True)
print("Finished." if changed else "Nothing new was added.")
