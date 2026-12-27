"""Package shareable Decky Loader ZIP archive for Cinder."""
import json
import os
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLUGIN_FOLDER = "cinder"
JUNK_NAMES = {".DS_Store", "__MACOSX", "Thumbs.db", "desktop.ini"}
SKIP_EXTS = (".pyc", ".pyo")


def _add_file(zf: zipfile.ZipFile, src_path: str, arc_rel: str) -> None:
    arc_path = f"{PLUGIN_FOLDER}/{arc_rel}".replace("\\", "/")
    zf.write(src_path, arc_path)


def _add_dir(zf: zipfile.ZipFile, dir_path: str, rel_prefix: str) -> None:
    if not os.path.isdir(dir_path):
        return
    for cur_root, dirs, files in os.walk(dir_path):
        dirs[:] = sorted(d for d in dirs if d not in JUNK_NAMES and d != "__pycache__")
        for fname in sorted(files):
            if fname in JUNK_NAMES or fname.endswith(SKIP_EXTS):
                continue
            full = os.path.join(cur_root, fname)
            rel = os.path.relpath(full, dir_path).replace("\\", "/")
            _add_file(zf, full, f"{rel_prefix}/{rel}")


def build_zip(out_name: str, include_assets: bool, shareable: bool) -> str:
    out_path = os.path.join(ROOT, out_name)
    plugin_json_path = os.path.join(ROOT, "plugin.json")
    with open(plugin_json_path, "r", encoding="utf-8") as fh:
        plugin_meta = json.load(fh)

    if shareable:
        plugin_meta["flags"] = []

    with zipfile.ZipFile(out_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        zf.writestr(
            f"{PLUGIN_FOLDER}/plugin.json",
            json.dumps(plugin_meta, indent=2) + "\n",
        )
        for fname in ("main.py", "package.json", "LICENSE", "README.md"):
            fpath = os.path.join(ROOT, fname)
            if os.path.isfile(fpath):
                _add_file(zf, fpath, fname)
        _add_dir(zf, os.path.join(ROOT, "dist"), "dist")
        if include_assets:
            _add_dir(zf, os.path.join(ROOT, "assets", "audio"), "assets/audio")

    return out_path


def main() -> None:
    dist_entry = os.path.join(ROOT, "dist", "index.js")
    if not os.path.isfile(dist_entry):
        raise SystemExit("Missing dist/index.js. Run npm run build first.")

    cinder_zip = build_zip("cinder.zip", include_assets=True, shareable=True)
    size_mb = os.path.getsize(cinder_zip) / (1024 * 1024)
    print(f"Created {os.path.basename(cinder_zip)} ({size_mb:.2f} MB)")


if __name__ == "__main__":
    main()
