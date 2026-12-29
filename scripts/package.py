"""Build the offline edition using only the Python standard library."""
from base64 import b64encode
from hashlib import sha256
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
VERSION = "1.0.0"
STEM = "MT-Team-Planner-v" + VERSION
SCRIPTS = ("reference", "model", "ui", "roster", "budget", "team", "app")


def read(name):
    file = ROOT / name
    if file.is_symlink() or ROOT not in file.resolve().parents:
        raise ValueError("Expected a regular file inside this project")
    return file.read_text(encoding="utf-8-sig").rstrip("\n") + "\n"


def digest(text):
    token = b64encode(sha256(text.encode("utf-8")).digest()).decode("ascii")
    return "'sha256-" + token + "'"


def render():
    page = read("index.html").replace("<head>", "<head>\n<!--\n" + read("LICENSE") + "-->", 1)
    css = read("src/style.css")
    css_link = '<link rel="stylesheet" href="src/style.css">'
    if page.count(css_link) != 1 or "</style" in css.lower():
        raise ValueError("Unexpected style declaration")
    page = page.replace(css_link, "<style>" + css + "</style>")
    hashes = []
    for name in SCRIPTS:
        source = read("src/" + name + ".js")
        tag = '<script src="src/' + name + '.js"></script>'
        if page.count(tag) != 1 or "</script" in source.lower():
            raise ValueError("Unexpected script declaration")
        page = page.replace(tag, "<script>" + source + "</script>")
        hashes.append(digest(source))
    page = page.replace("script-src 'self'", "script-src " + " ".join(hashes))
    page = page.replace("style-src 'self'", "style-src " + digest(css))
    if ("<script src=" in page or 'href="src/' in page or "'self'" in page
            or "connect-src 'none'" not in page or page.count("sha256-") != len(SCRIPTS) + 1):
        raise ValueError("Unexpected dependency")
    return page.encode("utf-8")


def main():
    out = ROOT / "dist"
    out.mkdir(exist_ok=True)
    if out.is_symlink() or out.resolve().parent != ROOT:
        raise ValueError("Unexpected output location")
    # Only these three entries are eligible for distribution. No directory walk.
    contents = {
        STEM + ".html": render(),
        "使用说明.txt": read("使用说明.md").replace("\n", "\r\n").encode("utf-8-sig"),
        "LICENSE.txt": read("LICENSE").encode("utf-8"),
    }
    (out / (STEM + ".html")).write_bytes(contents[STEM + ".html"])
    archive = out / (STEM + ".zip")
    with ZipFile(archive, "w") as z:
        for name, data in contents.items():
            info = ZipInfo(STEM + "/" + name, date_time=(2026, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            z.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(archive) as z:
        unpacked = {k: z.read(STEM + "/" + k) for k in contents}
        if unpacked != contents or len(z.infolist()) != len(contents):
            raise ValueError("Distribution contents changed")
    for suffix in (".zip", ".html"):
        name = STEM + suffix
        print(sha256((out / name).read_bytes()).hexdigest(), name)


if __name__ == "__main__":
    main()
