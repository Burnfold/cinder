import asyncio
import decky
import glob
import html
import json
import mimetypes
import os
import re
import secrets
import shutil
import ssl
import struct
import subprocess
import time
import urllib.parse
import urllib.request

SETTINGS_FILE = os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, "settings.json")
STORE_CACHE_DIR = os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, "store_cache")
STORE_CACHE_TTL_SEC = 86400
STORE_CACHE_MAX_FILES = 200

BLADES_FOCUS_STYLES = ("blend", "contrast", "backglow")
BLADES_PAD_STYLES = ("auto", "xbox", "ps", "nintendo", "dots")
BLADES_SOUND_PACKS = ("ember", "nocturne", "theater", "hearth", "horizon", "off")
BLADES_DISPLAY_SCALES = ("auto", "tv", "handheld")
BLADES_TRANSITIONS = ("glide", "sweep")
BLADES_LAVA_SPEEDS = ("calm", "flow", "lively")
BLADES_TILE_MODES = ("square", "tall")
BLADES_HOME_TILE_MODES = ("wide", "square", "tall")
BLADES_WIDE_SIZES = ("compact", "balanced", "large")
BLADES_LIB_SIZES = ("cozy", "balanced", "compact")
BLADES_LIB_SCOPES = ("installed", "all", "favorites", "finish", "emulators")
BLADES_LIB_SORTS = ("recent", "alpha", "hours", "size")
BLADES_SELECT_MODES = ("control", "customize")

DEFAULT_SETTINGS = {
    "schemaVersion": 2,
    "enabled": True,
    "hideSteamFooter": True,
    "customVideoPath": "",
    "finishAppIds": [],
    "bladesFocusStyle": "blend",
    "bladesPadStyle": "auto",
    "bladesDisplayScale": "auto",
    "bladesSoundPack": "ember",
    "bladesSfxVolume": 0.55,
    "bladesAmbienceId": "weightless_drift",
    "bladesAmbienceVolume": 0.10,
    "bladesThemeSideMenus": True,
    "bladesLowBatteryToast": True,
    "bladesTransition": "glide",
    "bladesBgId": "adaptive-lava",
    "bladesLavaSpeed": "flow",
    "bladesHomeTileMode": "square",
    "bladesHomeWideSize": "balanced",
    "bladesLibTileMode": "tall",
    "bladesLibSize": "balanced",
    "bladesLibScope": "installed",
    "bladesLibSort": "recent",
    "bladesSelectMode": "control",
    "bladesPinnedIds": [],
    "bladesDismissedIds": [],
    "bladesSeenArrivalIds": [],
    "bladesBaselineInitialized": False,
    "bladesBaselineNonSteamIds": [],
}

UTILITY_KEYWORDS = (
    "mod manager",
    "emudeck",
    "protonup",
    "installer",
    "setup",
    "redistributable",
    "windowsdesktop-runtime",
    "vcredist",
    "dxsetup",
)

MEDIA_EXT_MIME = {
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".mov": "video/quicktime",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".m4a": "audio/mp4",
    ".mp3": "audio/mpeg",
    ".ogg": "audio/ogg",
    ".wav": "audio/wav",
}


def _normalize_id_list(value, max_len: int = 500) -> list[int]:
    if not isinstance(value, list):
        return []
    cleaned: list[int] = []
    seen: set[int] = set()
    for raw_id in value:
        if isinstance(raw_id, (int, float)) and not isinstance(raw_id, bool):
            aid = int(raw_id)
            if aid > 0 and aid not in seen:
                seen.add(aid)
                cleaned.append(aid)
        if len(cleaned) >= max_len:
            break
    return cleaned


def _normalize_enum(value, allowed: tuple[str, ...], default: str) -> str:
    norm = str(value or "").strip().lower()
    for option in allowed:
        if norm == option.lower():
            return option
    return default


def _deck_user_home() -> str:
    candidate = str(getattr(decky, "DECKY_USER_HOME", "") or "").strip()
    if candidate and candidate != "/root" and os.path.isdir(candidate):
        return candidate
    return os.path.expanduser("~")


def _chown_to_user_sync(path: str) -> None:
    try:
        if os.geteuid() != 0:
            return
        user_home = _deck_user_home()
        home_stat = os.stat(user_home)
        if os.path.exists(path):
            os.chown(path, home_stat.st_uid, home_stat.st_gid)
    except Exception:
        pass


def _extract_shortcut_file_mtime(entry: dict) -> int:
    now_ts = int(time.time())
    best = 0
    raw_candidates = [
        str(entry.get("Exe") or entry.get("exe") or ""),
        str(entry.get("LaunchOptions") or entry.get("launchoptions") or ""),
    ]
    path_re = re.compile(r'("([^"]+/[^"]+)"|\'([^\']+/[^\']+)\'|(/[^\s"\']+))')
    checked: set[str] = set()
    for raw in raw_candidates:
        if not raw:
            continue
        for match in path_re.finditer(raw):
            candidate = (match.group(2) or match.group(3) or match.group(4) or "").strip()
            if not candidate or candidate in checked:
                continue
            checked.add(candidate)
            lower = candidate.lower()
            if any(skip in lower for skip in ("/usr/bin/", "/bin/", "flatpak", "steam", "emulator")):
                continue
            if os.path.isfile(candidate):
                try:
                    mt = int(os.path.getmtime(candidate))
                    if 946684800 < mt <= now_ts + 86400 and mt > best:
                        best = mt
                except OSError:
                    continue
    return best


def _extract_exe_hint(entry: dict) -> str:
    exe_path = str(entry.get("Exe") or entry.get("exe") or "").strip().strip('"').strip("'")
    if not exe_path:
        return ""
    return os.path.basename(exe_path)[:64]


def _read_cstring(data: bytes, offset: int) -> tuple[str, int]:
    end = data.find(b"\x00", offset)
    if end == -1:
        return "", len(data)
    text = data[offset:end].decode("utf-8", errors="replace")
    return text, end + 1


def _parse_vdf_map(data: bytes, offset: int) -> tuple[dict, int]:
    result = {}
    length = len(data)
    while offset < length:
        kind = data[offset]
        offset += 1
        if kind == 0x08:
            break
        key, offset = _read_cstring(data, offset)
        if kind == 0x00:
            nested, offset = _parse_vdf_map(data, offset)
            result[key] = nested
        elif kind == 0x01:
            val, offset = _read_cstring(data, offset)
            result[key] = val
        elif kind == 0x02:
            if offset + 4 > length:
                break
            val = struct.unpack_from("<I", data, offset)[0]
            offset += 4
            result[key] = val
        elif kind == 0x03:
            if offset + 4 > length:
                break
            val = struct.unpack_from("<f", data, offset)[0]
            offset += 4
            result[key] = val
        elif kind == 0x07:
            if offset + 8 > length:
                break
            val = struct.unpack_from("<Q", data, offset)[0]
            offset += 8
            result[key] = val
        else:
            break
    return result, offset


def _classify_shortcut(entry: dict) -> dict:
    app_name = str(entry.get("AppName") or entry.get("appname") or "").strip()
    exe_path = str(entry.get("Exe") or entry.get("exe") or "")
    launch_opts = str(entry.get("LaunchOptions") or entry.get("launchoptions") or "")
    start_dir = str(entry.get("StartDir") or entry.get("startdir") or "")
    raw_tags = entry.get("tags")
    tags_str = ""
    if isinstance(raw_tags, dict):
        tags_str = " ".join(str(v) for v in raw_tags.values())
    elif isinstance(raw_tags, (list, tuple)):
        tags_str = " ".join(str(v) for v in raw_tags)

    combined = f"{app_name} {exe_path} {launch_opts} {start_dir} {tags_str}".lower()

    platform = "Linux App"
    runtime = "Native App"
    is_emulator = False

    # Ordered from most-specific to least-specific so multi-generation names match cleanly.
    if any(tok in combined for tok in ("ryujinx", "yuzu", "eden", "suyu", "citron", "roms/switch", "nintendo switch")):
        platform, runtime, is_emulator = "Switch", "Switch Emulator", True
    elif any(tok in combined for tok in ("cemu", "roms/wiiu", "wii u")):
        platform, runtime, is_emulator = "Wii U", "Cemu", True
    elif any(tok in combined for tok in ("roms/gc", "roms/gamecube", "gamecube")):
        platform, runtime, is_emulator = "GameCube", "Dolphin", True
    elif any(tok in combined for tok in ("dolphin", "roms/wii/", "roms/wii ", "nintendo wii")):
        platform, runtime, is_emulator = "Wii", "Dolphin", True
    elif any(tok in combined for tok in ("azahar", "citra", "lime3ds", "roms/n3ds", "roms/3ds", "nintendo 3ds")):
        platform, runtime, is_emulator = "3DS", "3DS Emulator", True
    elif any(tok in combined for tok in ("melonds", "desmume", "roms/nds", "roms/dsi", "nintendo ds")):
        platform, runtime, is_emulator = "DS", "DS Emulator", True
    elif any(tok in combined for tok in ("mupen64", "parallel_n64", "rmg", "roms/n64", "nintendo 64")):
        platform, runtime, is_emulator = "N64", "N64 Emulator", True
    elif any(tok in combined for tok in ("snes9x", "bsnes", "roms/snes", "super nintendo", "sfc")):
        platform, runtime, is_emulator = "SNES", "SNES Emulator", True
    elif any(tok in combined for tok in ("mesen", "fceux", "roms/nes", "roms/famicom", "nintendo entertainment")):
        platform, runtime, is_emulator = "NES", "NES Emulator", True
    elif any(tok in combined for tok in ("mgba", "vba", "roms/gba", "game boy advance")):
        platform, runtime, is_emulator = "GBA", "mGBA", True
    elif any(tok in combined for tok in ("sameboy", "gambatte", "roms/gbc", "roms/gb/", "roms/gb ", "game boy")):
        platform, runtime, is_emulator = "GB / GBC", "Game Boy Emulator", True
    elif any(tok in combined for tok in ("rpcs3", "roms/ps3", "playstation 3")):
        platform, runtime, is_emulator = "PS3", "RPCS3", True
    elif any(tok in combined for tok in ("pcsx2", "roms/ps2", "playstation 2")):
        platform, runtime, is_emulator = "PS2", "PCSX2", True
    elif any(tok in combined for tok in ("vita3k", "roms/psvita", "ps vita", "playstation vita")):
        platform, runtime, is_emulator = "PS Vita", "Vita3K", True
    elif any(tok in combined for tok in ("ppsspp", "roms/psp", "playstation portable")):
        platform, runtime, is_emulator = "PSP", "PPSSPP", True
    elif any(tok in combined for tok in ("duckstation", "swanstation", "roms/psx", "roms/ps1", "playstation 1")):
        platform, runtime, is_emulator = "PS1", "DuckStation", True
    elif any(tok in combined for tok in ("flycast", "redream", "roms/dreamcast", "dreamcast")):
        platform, runtime, is_emulator = "Dreamcast", "Dreamcast Emulator", True
    elif any(tok in combined for tok in ("mednafen", "yabasanshiro", "kronos", "roms/saturn", "sega saturn")):
        platform, runtime, is_emulator = "Saturn", "Saturn Emulator", True
    elif any(tok in combined for tok in ("genesis", "megadrive", "picodrive", "roms/megadrive", "roms/genesis")):
        platform, runtime, is_emulator = "Genesis", "Genesis Plus GX", True
    elif any(tok in combined for tok in ("xenia", "roms/xbox360", "xbox 360")):
        platform, runtime, is_emulator = "Xbox 360", "Xenia", True
    elif any(tok in combined for tok in ("xemu", "roms/xbox", "original xbox")):
        platform, runtime, is_emulator = "Xbox", "xemu", True
    elif any(tok in combined for tok in ("mame", "fbneo", "finalburn", "roms/arcade", "roms/mame", "roms/fbneo")):
        platform, runtime, is_emulator = "Arcade", "Arcade Emulator", True
    elif any(tok in combined for tok in ("es-de", "emulationstation", "retroarch", "retrodeck", "pegasus-fe")):
        platform, runtime, is_emulator = "Emulators", "Emulator Frontend", True
    elif "heroic" in combined:
        platform, runtime = "Heroic", "Heroic Launcher"
    elif "lutris" in combined:
        platform, runtime = "Lutris", "Lutris"
    elif any(tok in combined for tok in ("epicgames", "epic games", "legendary", "com.epicgames")):
        platform, runtime = "Epic", "Epic Games"
    elif any(tok in combined for tok in ("gog galaxy", "goggalaxy", "gog://")):
        platform, runtime = "GOG", "GOG"
    elif any(tok in combined for tok in ("eadesktop", "ea app", "origin://")):
        platform, runtime = "EA", "EA App"
    elif any(tok in combined for tok in ("upc.exe", "uplay://", "ubisoft")):
        platform, runtime = "Ubisoft", "Ubisoft Connect"
    elif any(tok in combined for tok in ("battle.net", "battlenet", "bnet")):
        platform, runtime = "Battle.net", "Battle.net"
    elif any(tok in combined for tok in ("geforcenow", "chiaki", "moonlight", "xbplay", "greenlight")):
        platform, runtime = "Cloud", "Cloud / Remote Play"
    elif ".exe" in combined or "proton" in combined or "wine" in combined:
        platform, runtime = "PC", "Proton Shortcut"

    is_utility = (
        ".msi" in exe_path.lower()
        or any(kw in combined for kw in UTILITY_KEYWORDS)
    ) and "emulationstation" not in combined and "retroarch" not in combined

    return {
        "platform": platform,
        "runtime": runtime,
        "isEmulator": is_emulator,
        "isUtility": is_utility,
    }


def _humanize_bg_label(stem: str) -> str:
    cleaned = stem.lower().strip()
    for suffix in (" bg loop", " video loop", "-loop", "_loop"):
        if cleaned.endswith(suffix):
            cleaned = cleaned[: -len(suffix)].strip()
            break
    cleaned = " ".join(cleaned.replace("-", " ").replace("_", " ").split())
    return cleaned.title() if cleaned else stem


def _find_sidecar_poster(directory: str, stem: str) -> str:
    for suffix in (".jpg", ".webp", ".png", "-anchor.jpg"):
        candidate = os.path.join(directory, stem + suffix)
        if os.path.isfile(candidate):
            return candidate
    return ""


def _load_settings_sync() -> dict:
    merged = dict(DEFAULT_SETTINGS)
    try:
        if os.path.exists(SETTINGS_FILE):
            with open(SETTINGS_FILE, "r", encoding="utf-8") as fh:
                saved = json.load(fh)
            if isinstance(saved, dict):
                merged.update(saved)
    except Exception as exc:
        decky.logger.warning(f"[Cinder] Failed reading settings: {exc}")
    merged["finishAppIds"] = _normalize_id_list(merged.get("finishAppIds"))
    merged["bladesPinnedIds"] = _normalize_id_list(merged.get("bladesPinnedIds"))
    merged["bladesDismissedIds"] = _normalize_id_list(merged.get("bladesDismissedIds"))
    merged["bladesSeenArrivalIds"] = _normalize_id_list(merged.get("bladesSeenArrivalIds"))
    merged["bladesBaselineNonSteamIds"] = _normalize_id_list(merged.get("bladesBaselineNonSteamIds"), 2000)
    merged["hideSteamFooter"] = merged.get("hideSteamFooter", True) is not False
    return merged


def _save_settings_sync(data: dict) -> None:
    settings_dir = os.path.dirname(SETTINGS_FILE)
    os.makedirs(settings_dir, exist_ok=True)
    _chown_to_user_sync(settings_dir)
    tmp_path = SETTINGS_FILE + ".tmp"
    with open(tmp_path, "w", encoding="utf-8") as fh:
        json.dump(data, fh, indent=2)
    _chown_to_user_sync(tmp_path)
    os.replace(tmp_path, SETTINGS_FILE)
    _chown_to_user_sync(SETTINGS_FILE)


class Plugin:
    MEDIA_SERVER = None
    MEDIA_PORT = 0
    MEDIA_TOKEN = ""
    MEDIA_WRITERS = set()

    @classmethod
    async def _send_http_error(cls, writer: asyncio.StreamWriter, status: int, reason: str) -> None:
        body = reason.encode("utf-8")
        headers = (
            f"HTTP/1.1 {status} {reason}\r\n"
            "Content-Type: text/plain; charset=utf-8\r\n"
            f"Content-Length: {len(body)}\r\n"
            "Access-Control-Allow-Origin: *\r\n"
            "Connection: close\r\n\r\n"
        ).encode("ascii")
        writer.write(headers + body)
        await writer.drain()

    @classmethod
    async def _handle_media_http(cls, reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        cls.MEDIA_WRITERS.add(writer)
        try:
            try:
                raw_head = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), timeout=5.0)
            except Exception:
                return

            head_text = raw_head.decode("latin-1", errors="replace")
            lines = head_text.split("\r\n")
            if not lines or len(lines[0].split()) < 2:
                await cls._send_http_error(writer, 400, "Bad Request")
                return

            method, raw_target = lines[0].split()[:2]
            if method not in ("GET", "HEAD"):
                await cls._send_http_error(writer, 405, "Method Not Allowed")
                return

            headers_map = {}
            for line in lines[1:]:
                if ":" in line:
                    k, v = line.split(":", 1)
                    headers_map[k.strip().lower()] = v.strip()

            parsed = urllib.parse.urlparse(raw_target)
            if parsed.path != "/media":
                await cls._send_http_error(writer, 404, "Not Found")
                return

            params = urllib.parse.parse_qs(parsed.query)
            token = (params.get("token") or [""])[0]
            if not token or token != cls.MEDIA_TOKEN:
                await cls._send_http_error(writer, 403, "Forbidden")
                return

            raw_path = (params.get("path") or [""])[0]
            real_path = os.path.realpath(urllib.parse.unquote(raw_path))
            plugin_real = os.path.realpath(decky.DECKY_PLUGIN_DIR)
            user_home_real = os.path.realpath(_deck_user_home())
            allowed_prefixes = (user_home_real + os.sep, "/run/media/", plugin_real + os.sep)
            if not any(real_path.startswith(p) for p in allowed_prefixes):
                await cls._send_http_error(writer, 403, "Forbidden")
                return

            ext = os.path.splitext(real_path)[1].lower()
            if ext not in MEDIA_EXT_MIME or not os.path.isfile(real_path):
                await cls._send_http_error(writer, 404, "Not Found")
                return

            file_size = os.path.getsize(real_path)
            content_type = MEDIA_EXT_MIME.get(ext) or mimetypes.guess_type(real_path)[0] or "application/octet-stream"
            range_hdr = headers_map.get("range", "")

            start = 0
            end = max(0, file_size - 1)
            is_partial = False

            if range_hdr.startswith("bytes=") and file_size > 0:
                spec = range_hdr[6:].split(",", 1)[0].strip()
                if "-" in spec:
                    s_part, e_part = spec.split("-", 1)
                    if s_part == "" and e_part:
                        suffix = int(e_part)
                        start = max(0, file_size - suffix)
                        end = file_size - 1
                        is_partial = True
                    elif s_part:
                        start = max(0, int(s_part))
                        end = min(file_size - 1, int(e_part)) if e_part else file_size - 1
                        if start >= file_size or end < start:
                            await cls._send_http_error(writer, 416, "Range Not Satisfiable")
                            return
                        is_partial = True

            content_length = (end - start + 1) if file_size > 0 else 0
            status_line = "HTTP/1.1 206 Partial Content\r\n" if is_partial else "HTTP/1.1 200 OK\r\n"
            cache_hdr = (
                "Cache-Control: private, max-age=86400\r\n"
                if ext in (".png", ".jpg", ".jpeg", ".webp", ".m4a", ".mp3", ".ogg", ".wav")
                else "Cache-Control: no-store\r\n"
            )
            resp_headers = [
                status_line,
                f"Content-Type: {content_type}\r\n",
                "Accept-Ranges: bytes\r\n",
                f"Content-Length: {content_length}\r\n",
                cache_hdr,
                "Access-Control-Allow-Origin: *\r\n",
                "Connection: close\r\n",
            ]
            if is_partial:
                resp_headers.insert(3, f"Content-Range: bytes {start}-{end}/{file_size}\r\n")
            resp_headers.append("\r\n")

            writer.write("".join(resp_headers).encode("ascii"))
            await writer.drain()

            if method == "HEAD" or content_length == 0:
                return

            with open(real_path, "rb") as fh:
                fh.seek(start)
                remaining = content_length
                while remaining > 0:
                    chunk = fh.read(min(65536, remaining))
                    if not chunk:
                        break
                    writer.write(chunk)
                    await writer.drain()
                    remaining -= len(chunk)
        except Exception as exc:
            decky.logger.warning(f"[Cinder] Media HTTP error: {exc}")
        finally:
            cls.MEDIA_WRITERS.discard(writer)
            try:
                writer.close()
            except Exception:
                pass

    async def _main(self):
        Plugin.MEDIA_TOKEN = secrets.token_urlsafe(24)
        Plugin.MEDIA_SERVER = await asyncio.start_server(Plugin._handle_media_http, "127.0.0.1", 0)
        Plugin.MEDIA_PORT = Plugin.MEDIA_SERVER.sockets[0].getsockname()[1]
        decky.logger.info(f"[Cinder] Backend initialized on media port {Plugin.MEDIA_PORT}")

    async def _unload(self):
        server = Plugin.MEDIA_SERVER
        Plugin.MEDIA_SERVER = None
        if server is not None:
            try:
                server.close()
            except Exception:
                pass
            for w in list(Plugin.MEDIA_WRITERS):
                try:
                    w.close()
                except Exception:
                    pass
                try:
                    if w.transport is not None:
                        w.transport.abort()
                except Exception:
                    pass
            Plugin.MEDIA_WRITERS.clear()
            if hasattr(server, "abort_clients"):
                try:
                    server.abort_clients()
                except Exception:
                    pass
        decky.logger.info("[Cinder] Backend unloaded")

    async def get_plugin_env(self) -> dict:
        has_backlight = False
        try:
            bl_dir = "/sys/class/backlight"
            has_backlight = os.path.isdir(bl_dir) and bool(os.listdir(bl_dir))
        except OSError:
            has_backlight = False
        return {
            "settings": _load_settings_sync(),
            "pluginDir": decky.DECKY_PLUGIN_DIR,
            "mediaPort": Plugin.MEDIA_PORT,
            "mediaToken": Plugin.MEDIA_TOKEN,
            "hasBacklight": has_backlight,
        }

    async def switch_to_desktop(self) -> dict:
        try:
            tool = shutil.which("steamos-session-select")
            if not tool:
                return {"ok": False, "error": "steamos-session-select not found"}
            subprocess.Popen(
                [tool, "plasma"],
                stdin=subprocess.DEVNULL,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                start_new_session=True,
            )
            return {"ok": True}
        except Exception as exc:
            decky.logger.warning(f"[Cinder] switch_to_desktop failed: {exc}")
            return {"ok": False, "error": str(exc)}

    async def save_plugin_settings(self, patch: dict) -> dict:
        current = _load_settings_sync()
        if isinstance(patch, dict):
            for key, value in patch.items():
                if key not in DEFAULT_SETTINGS:
                    continue
                if key in ("finishAppIds", "bladesPinnedIds", "bladesDismissedIds", "bladesSeenArrivalIds"):
                    if isinstance(value, list):
                        current[key] = _normalize_id_list(value, 500)
                elif key == "bladesBaselineNonSteamIds":
                    if isinstance(value, list):
                        current[key] = _normalize_id_list(value, 2000)
                elif key == "bladesFocusStyle":
                    current[key] = _normalize_enum(value, BLADES_FOCUS_STYLES, "blend")
                elif key == "bladesPadStyle":
                    current[key] = _normalize_enum(value, BLADES_PAD_STYLES, "auto")
                elif key == "bladesDisplayScale":
                    current[key] = _normalize_enum(value, BLADES_DISPLAY_SCALES, "auto")
                elif key == "bladesSoundPack":
                    current[key] = _normalize_enum(value, BLADES_SOUND_PACKS, "ember")
                elif key in ("bladesSfxVolume", "bladesAmbienceVolume"):
                    try:
                        vol = float(value)
                        current[key] = max(0.0, min(1.0, vol))
                    except (TypeError, ValueError):
                        current[key] = 0.55 if key == "bladesSfxVolume" else 0.10
                elif key == "bladesAmbienceId":
                    current[key] = str(value or "weightless_drift").strip()[:512] or "weightless_drift"
                elif key == "bladesTransition":
                    current[key] = _normalize_enum(value, BLADES_TRANSITIONS, "glide")
                elif key == "bladesLavaSpeed":
                    current[key] = _normalize_enum(value, BLADES_LAVA_SPEEDS, "flow")
                elif key == "bladesHomeTileMode":
                    current[key] = _normalize_enum(value, BLADES_HOME_TILE_MODES, "square")
                elif key == "bladesHomeWideSize":
                    current[key] = _normalize_enum(value, BLADES_WIDE_SIZES, "balanced")
                elif key == "bladesLibTileMode":
                    current[key] = _normalize_enum(value, BLADES_TILE_MODES, "tall")
                elif key == "bladesLibSize":
                    current[key] = _normalize_enum(value, BLADES_LIB_SIZES, "balanced")
                elif key == "bladesLibScope":
                    current[key] = _normalize_enum(value, BLADES_LIB_SCOPES, "installed")
                elif key == "bladesLibSort":
                    current[key] = _normalize_enum(value, BLADES_LIB_SORTS, "recent")
                elif key == "bladesSelectMode":
                    current[key] = _normalize_enum(value, BLADES_SELECT_MODES, "control")
                elif key in (
                    "enabled",
                    "hideSteamFooter",
                    "bladesBaselineInitialized",
                    "bladesThemeSideMenus",
                    "bladesLowBatteryToast",
                ):
                    current[key] = bool(value)
                elif key == "bladesBgId":
                    current[key] = str(value or "adaptive-lava").strip()[:64] or "adaptive-lava"
                elif key == "customVideoPath":
                    current[key] = str(value or "").strip()[:512]
                else:
                    current[key] = value
        try:
            _save_settings_sync(current)
        except Exception as exc:
            decky.logger.warning(f"[Cinder] Failed writing settings: {exc}")
        return current

    async def get_shortcuts_metadata(self) -> dict:
        meta = {}
        try:
            user_home = _deck_user_home()
            grid_dirs = sorted(glob.glob(os.path.join(user_home, ".local/share/Steam/userdata/*/config/grid")))
            pattern = os.path.join(user_home, ".local/share/Steam/userdata/*/config/shortcuts.vdf")
            for vdf_path in sorted(glob.glob(pattern)):
                with open(vdf_path, "rb") as fh:
                    raw = fh.read()
                parsed, _ = _parse_vdf_map(raw, 0)
                shortcuts_node = parsed.get("shortcuts", {})
                if not isinstance(shortcuts_node, dict):
                    continue
                for entry in shortcuts_node.values():
                    if not isinstance(entry, dict):
                        continue
                    appid = entry.get("appid")
                    if isinstance(appid, int):
                        normalized_id = str(appid & 0xFFFFFFFF)
                        info = _classify_shortcut(entry)
                        info["exeHint"] = _extract_exe_hint(entry)
                        added_ts = _extract_shortcut_file_mtime(entry)
                        for gdir in grid_dirs:
                            for gpath in glob.glob(os.path.join(gdir, f"{normalized_id}*")):
                                if os.path.isfile(gpath):
                                    try:
                                        mt = int(os.path.getmtime(gpath))
                                        if mt > added_ts:
                                            added_ts = mt
                                    except OSError:
                                        pass
                        info["addedTs"] = added_ts
                        meta[normalized_id] = info
        except Exception as exc:
            decky.logger.warning(f"[Cinder] Failed parsing shortcuts.vdf: {exc}")
        return meta

    async def get_system_telemetry(self) -> dict:
        def _read_sync() -> dict:
            controllers: list[dict] = []

            try:
                ps_root = "/sys/class/power_supply"
                if os.path.isdir(ps_root):
                    for name in sorted(os.listdir(ps_root)):
                        lower_name = name.lower()
                        if any(skip in lower_name for skip in ("ac", "acad", "ucsi", "usb")):
                            continue
                        cap_path = os.path.join(ps_root, name, "capacity")
                        if not os.path.isfile(cap_path):
                            continue
                        scope_path = os.path.join(ps_root, name, "scope")
                        scope_val = ""
                        if os.path.isfile(scope_path):
                            with open(scope_path, "r", encoding="utf-8", errors="ignore") as sf:
                                scope_val = sf.read().strip().lower()
                        if scope_val and scope_val != "device":
                            continue
                        with open(cap_path, "r", encoding="utf-8", errors="ignore") as cf:
                            raw_cap = cf.read().strip()
                        val = int(raw_cap)
                        if 0 <= val <= 100:
                            model_name = name
                            model_path = os.path.join(ps_root, name, "model_name")
                            if os.path.isfile(model_path):
                                with open(model_path, "r", encoding="utf-8", errors="ignore") as mf:
                                    model_name = mf.read().strip() or name
                            charging = False
                            status_path = os.path.join(ps_root, name, "status")
                            if os.path.isfile(status_path):
                                with open(status_path, "r", encoding="utf-8", errors="ignore") as stf:
                                    charging = stf.read().strip().lower() == "charging"
                            controllers.append({
                                "model": model_name,
                                "pct": val,
                                "charging": charging,
                                "source": name,
                            })
            except Exception as exc:
                decky.logger.warning(f"[Cinder] sysfs power_supply read failed: {exc}")

            if not controllers:
                try:
                    proc = subprocess.run(
                        ["upower", "-d"],
                        capture_output=True,
                        text=True,
                        timeout=2,
                    )
                    if proc.returncode == 0:
                        cur_dev = ""
                        cur_model = ""
                        cur_charging = False
                        for line in proc.stdout.splitlines():
                            sline = line.strip()
                            if sline.startswith("Device:"):
                                cur_dev = sline.split(":", 1)[1].strip()
                                cur_model = ""
                                cur_charging = False
                            elif sline.startswith("model:"):
                                cur_model = sline.split(":", 1)[1].strip()
                            elif sline.startswith("state:"):
                                cur_charging = sline.split(":", 1)[1].strip().lower() == "charging"
                            elif sline.startswith("percentage:") and "DisplayDevice" not in cur_dev:
                                pct_str = sline.split(":", 1)[1].strip().rstrip("%")
                                val = int(round(float(pct_str)))
                                if 0 <= val <= 100:
                                    controllers.append({
                                        "model": cur_model or os.path.basename(cur_dev) or "Controller",
                                        "pct": val,
                                        "charging": cur_charging,
                                        "source": cur_dev,
                                    })
                except Exception as exc:
                    decky.logger.warning(f"[Cinder] upower read failed: {exc}")

            battery_pct = controllers[0]["pct"] if controllers else None
            battery_model = controllers[0]["model"] if controllers else ""

            ssd2_free_gb = None
            internal_free_gb = None
            try:
                st = os.statvfs("/")
                internal_free_gb = round((st.f_bavail * st.f_frsize) / (1024 ** 3), 1)
            except Exception as exc:
                decky.logger.warning(f"[Cinder] internal statvfs failed: {exc}")

            try:
                for mount_path in sorted(glob.glob("/run/media/*/*")):
                    if os.path.ismount(mount_path):
                        st2 = os.statvfs(mount_path)
                        ssd2_free_gb = round((st2.f_bavail * st2.f_frsize) / (1024 ** 3), 1)
                        break
            except Exception as exc:
                decky.logger.warning(f"[Cinder] external drive statvfs failed: {exc}")

            return {
                "batteryPct": battery_pct,
                "batteryModel": battery_model,
                "controllers": controllers,
                "ssd2FreeGb": ssd2_free_gb,
                "internalFreeGb": internal_free_gb,
            }

        return await asyncio.to_thread(_read_sync)

    async def list_ambience_tracks(self) -> list:
        tracks = []
        audio_dir = os.path.join(decky.DECKY_PLUGIN_DIR, "assets", "audio")
        builtins = (
            ("weightless_drift", "Weightless Drift", "weightless_drift.m4a"),
            ("midnight", "Midnight Room", "cinder_midnight.m4a"),
            ("hearth", "Warm Hearth", "cinder_hearth.m4a"),
            ("glass", "Airy Glass", "cinder_glass.m4a"),
            ("distant_tide", "Distant Tide", "distant_tide.m4a"),
            ("rainy_window", "Rainy Window", "rainy_window.m4a"),
            ("analog_drift", "Analog Drift", "analog_drift.m4a"),
            ("deep_horizon", "Deep Horizon", "deep_horizon.m4a"),
            ("silent_ring", "Silent Ring", "silent_ring.m4a"),
        )
        for tid, label, fname in builtins:
            full_path = os.path.join(audio_dir, fname)
            if os.path.isfile(full_path):
                tracks.append({
                    "id": tid,
                    "label": label,
                    "path": full_path,
                    "isCustom": False,
                })

        user_home = _deck_user_home()
        scan_dirs = [os.path.join(user_home, "Music", "Cinder")]
        for media_dir in sorted(glob.glob("/run/media/*/*/Music/Cinder")):
            if media_dir not in scan_dirs:
                scan_dirs.append(media_dir)
        audio_exts = (".m4a", ".mp3", ".ogg", ".wav")
        seen = set()
        try:
            for folder in scan_dirs:
                if not os.path.isdir(folder):
                    continue
                for fname in sorted(os.listdir(folder)):
                    if fname.startswith("."):
                        continue
                    stem, ext = os.path.splitext(fname)
                    if ext.lower() not in audio_exts:
                        continue
                    full_path = os.path.realpath(os.path.join(folder, fname))
                    if not os.path.isfile(full_path) or full_path in seen:
                        continue
                    seen.add(full_path)
                    tracks.append({
                        "id": full_path,
                        "label": _humanize_bg_label(stem),
                        "path": full_path,
                        "isCustom": True,
                    })
                    if len(tracks) >= 24:
                        return tracks
        except Exception as exc:
            decky.logger.warning(f"[Cinder] Failed listing custom ambience tracks: {exc}")

        return tracks

    async def list_video_backgrounds(self) -> list:
        user_home = _deck_user_home()
        scan_dirs = [os.path.join(user_home, "Videos", "Cinder")]
        for media_dir in sorted(glob.glob("/run/media/*/*/Videos/Cinder")):
            if media_dir not in scan_dirs:
                scan_dirs.append(media_dir)
        video_exts = (".mp4", ".webm", ".mov")
        discovered = []
        seen_paths = set()

        try:
            for folder in scan_dirs:
                if not os.path.isdir(folder):
                    continue
                for fname in sorted(os.listdir(folder)):
                    if fname.startswith("."):
                        continue
                    stem, ext = os.path.splitext(fname)
                    if ext.lower() not in video_exts:
                        continue
                    full_path = os.path.realpath(os.path.join(folder, fname))
                    if not os.path.isfile(full_path) or full_path in seen_paths:
                        continue
                    seen_paths.add(full_path)
                    discovered.append({
                        "id": stem,
                        "label": _humanize_bg_label(stem),
                        "videoPath": full_path,
                        "posterPath": _find_sidecar_poster(folder, stem),
                    })
            discovered.sort(key=lambda item: item["label"].lower())
        except Exception as exc:
            decky.logger.warning(f"[Cinder] Failed listing video backgrounds: {exc}")

        return discovered

    async def get_local_library_art(self, appids: list) -> dict:
        def _scan_sync(req_ids: list) -> dict:
            art_map = {}
            try:
                user_home = _deck_user_home()
                grid_dirs = sorted(glob.glob(os.path.join(user_home, ".local/share/Steam/userdata/*/config/grid")))
                cache_root = os.path.join(user_home, ".local/share/Steam/appcache/librarycache")
                if not isinstance(req_ids, list):
                    return art_map

                grid_exts = (".jpg", ".jpeg", ".png", ".webp")
                hero_names = {"library_hero.jpg", "library_hero.png"}
                logo_names = {"logo.png"}
                poster_names = {
                    "library_600x900.jpg",
                    "library_600x900.png",
                    "library_capsule.jpg",
                    "library_capsule.png",
                }
                header_names = {
                    "library_header.jpg",
                    "library_header.png",
                    "header.jpg",
                    "header.png",
                }

                def _scan_grid(aid_str: str, found: dict) -> None:
                    slot_specs = (
                        ("hero", f"{aid_str}_hero"),
                        ("logo", f"{aid_str}_logo"),
                        ("poster", f"{aid_str}p"),
                        ("header", aid_str),
                    )
                    for slot, stem in slot_specs:
                        best_path = ""
                        best_mtime = -1.0
                        for gdir in grid_dirs:
                            for ext in grid_exts:
                                candidate = os.path.join(gdir, stem + ext)
                                if os.path.isfile(candidate):
                                    try:
                                        mt = os.path.getmtime(candidate)
                                    except OSError:
                                        mt = 0.0
                                    if mt >= best_mtime:
                                        best_mtime = mt
                                        best_path = candidate
                        if best_path:
                            found[slot] = best_path

                for raw_id in req_ids[:500]:
                    try:
                        unsigned_id = int(raw_id) & 0xFFFFFFFF
                    except (TypeError, ValueError):
                        continue
                    if unsigned_id <= 0:
                        continue
                    aid_str = str(unsigned_id)
                    found: dict = {}

                    if grid_dirs:
                        _scan_grid(aid_str, found)

                    if os.path.isdir(cache_root) and len(found) < 4:
                        app_dir = os.path.join(cache_root, aid_str)
                        if os.path.isdir(app_dir):
                            try:
                                with os.scandir(app_dir) as top_it:
                                    for entry in top_it:
                                        if entry.is_file():
                                            lname = entry.name.lower()
                                            if lname in hero_names and "hero" not in found:
                                                found["hero"] = entry.path
                                            elif lname in logo_names and "logo" not in found:
                                                found["logo"] = entry.path
                                            elif lname in poster_names and "poster" not in found:
                                                found["poster"] = entry.path
                                            elif lname in header_names and "header" not in found:
                                                found["header"] = entry.path
                                        elif entry.is_dir():
                                            try:
                                                with os.scandir(entry.path) as sub_it:
                                                    for sub_entry in sub_it:
                                                        if not sub_entry.is_file():
                                                            continue
                                                        lname = sub_entry.name.lower()
                                                        if lname in hero_names and "hero" not in found:
                                                            found["hero"] = sub_entry.path
                                                        elif lname in logo_names and "logo" not in found:
                                                            found["logo"] = sub_entry.path
                                                        elif lname in poster_names and "poster" not in found:
                                                            found["poster"] = sub_entry.path
                                                        elif lname in header_names and "header" not in found:
                                                            found["header"] = sub_entry.path
                                            except Exception:
                                                pass
                            except Exception:
                                pass
                    if found:
                        max_mtime = 0
                        for p in found.values():
                            try:
                                mt = int(os.path.getmtime(p))
                                if mt > max_mtime:
                                    max_mtime = mt
                            except OSError:
                                pass
                        if max_mtime > 0:
                            found["v"] = max_mtime
                        art_map[aid_str] = found
            except Exception as exc:
                decky.logger.warning(f"[Cinder] Failed reading local library art: {exc}")

            return art_map

        return await asyncio.to_thread(_scan_sync, appids)

    async def get_store_details(self, appid: int) -> dict:
        try:
            aid = int(appid)
        except (TypeError, ValueError):
            return {"ok": False, "offline": False}
        if aid <= 0 or aid >= 0x80000000:
            return {"ok": False, "isShortcut": True}

        def _build_ssl_context() -> ssl.SSLContext:
            for ca_path in (
                "/etc/ssl/certs/ca-certificates.crt",
                "/etc/ca-certificates/extracted/tls-ca-bundle.pem",
                "/etc/pki/tls/certs/ca-bundle.crt",
                "/etc/ssl/cert.pem",
            ):
                if os.path.isfile(ca_path):
                    return ssl.create_default_context(cafile=ca_path)
            try:
                import certifi  # type: ignore

                return ssl.create_default_context(cafile=certifi.where())
            except Exception as cert_exc:
                decky.logger.warning(f"[Cinder] certifi fallback unavailable: {cert_exc}")
            return ssl.create_default_context()

        def _to_https(raw_url: str) -> str:
            u = str(raw_url or "").strip()
            if u.startswith("http://"):
                return "https://" + u[7:]
            return u

        def _fetch_sync() -> dict:
            os.makedirs(STORE_CACHE_DIR, exist_ok=True)
            _chown_to_user_sync(STORE_CACHE_DIR)
            cache_path = os.path.join(STORE_CACHE_DIR, f"{aid}.json")
            now_ts = time.time()
            if os.path.isfile(cache_path):
                try:
                    with open(cache_path, "r", encoding="utf-8") as fh:
                        cached = json.load(fh)
                    if (
                        isinstance(cached, dict)
                        and cached.get("v") == 3
                        and now_ts - float(cached.get("fetchedAt", 0)) < STORE_CACHE_TTL_SEC
                    ):
                        return cached
                except Exception as exc:
                    decky.logger.warning(f"[Cinder] Corrupt store cache for {aid}: {exc}")

            ssl_ctx = _build_ssl_context()
            headers = {"User-Agent": "Mozilla/5.0 (compatible; Cinder/1.0)"}
            app_url = f"https://store.steampowered.com/api/appdetails?appids={aid}&l=english"
            req = urllib.request.Request(app_url, headers=headers)
            with urllib.request.urlopen(req, timeout=5.0, context=ssl_ctx) as resp:
                payload = json.loads(resp.read().decode("utf-8", errors="replace"))
            entry = payload.get(str(aid)) if isinstance(payload, dict) else None
            if not isinstance(entry, dict) or not entry.get("success") or not isinstance(entry.get("data"), dict):
                return {"ok": False, "notFound": True}

            data = entry["data"]
            raw_desc = str(data.get("short_description") or "")
            clean_desc = html.unescape(re.sub(r"<[^>]+>", " ", raw_desc))
            clean_desc = " ".join(clean_desc.split())

            release_date = str((data.get("release_date") or {}).get("date") or "")
            year_match = re.search(r"\b(19|20)\d{2}\b", release_date)
            release_year = year_match.group(0) if year_match else release_date[:12]

            genres = [str(g.get("description") or "").strip() for g in (data.get("genres") or []) if isinstance(g, dict)]
            genres = [g for g in genres if g][:4]

            cats = [str(c.get("description") or "").strip() for c in (data.get("categories") or []) if isinstance(c, dict)]
            controller_support = (
                "Partial Controller"
                if "Partial Controller Support" in cats
                else ("Full Controller" if "Full controller support" in cats else "")
            )
            if any("Co-op" in c for c in cats):
                players = "Single & Co-op"
            elif any("Multi-player" in c for c in cats):
                players = "Multiplayer"
            else:
                players = "Single-player"

            screenshots = []
            for idx, shot in enumerate((data.get("screenshots") or [])[:6]):
                if not isinstance(shot, dict):
                    continue
                full_url = _to_https(shot.get("path_full") or "")
                thumb_url = _to_https(shot.get("path_thumbnail") or full_url)
                if full_url:
                    screenshots.append({
                        "label": f"Shot {idx + 1}",
                        "thumbnail": thumb_url,
                        "full": full_url,
                    })

            trailers = []
            raw_movies = [m for m in (data.get("movies") or []) if isinstance(m, dict)]
            raw_movies.sort(key=lambda m: (0 if m.get("highlight") else 1))
            for idx, movie in enumerate(raw_movies):
                if len(trailers) >= 2:
                    break
                mp4_obj = movie.get("mp4") if isinstance(movie.get("mp4"), dict) else {}
                webm_obj = movie.get("webm") if isinstance(movie.get("webm"), dict) else {}
                mp4_url = _to_https(mp4_obj.get("max") or mp4_obj.get("480") or "")
                webm_url = _to_https(webm_obj.get("max") or webm_obj.get("480") or "")
                hls_url = _to_https(movie.get("hls_h264") or "")
                if not (hls_url or mp4_url or webm_url):
                    continue
                trailers.append({
                    "id": int(movie.get("id") or 0),
                    "name": str(movie.get("name") or f"Trailer {idx + 1}").strip(),
                    "thumbnail": _to_https(movie.get("thumbnail") or ""),
                    "hls": hls_url,
                    "mp4": mp4_url,
                    "webm": webm_url,
                })

            review_label = ""
            review_pct = None
            try:
                rev_url = f"https://store.steampowered.com/appreviews/{aid}?json=1&language=all&purchase_type=all&num_per_page=0"
                rev_req = urllib.request.Request(rev_url, headers=headers)
                with urllib.request.urlopen(rev_req, timeout=3.0, context=ssl_ctx) as rev_resp:
                    rev_payload = json.loads(rev_resp.read().decode("utf-8", errors="replace"))
                summary = rev_payload.get("query_summary") if isinstance(rev_payload, dict) else None
                if isinstance(summary, dict):
                    total = int(summary.get("total_reviews") or 0)
                    pos = int(summary.get("total_positive") or 0)
                    if total > 0:
                        review_pct = int(round((pos / total) * 100))
                        review_label = str(summary.get("review_score_desc") or "").strip()
            except Exception as rev_exc:
                decky.logger.warning(f"[Cinder] Store review lookup skipped for {aid}: {rev_exc}")

            proton_tier = ""
            try:
                pdb_url = f"https://www.protondb.com/api/v1/reports/summaries/{aid}.json"
                pdb_req = urllib.request.Request(pdb_url, headers=headers)
                with urllib.request.urlopen(pdb_req, timeout=4.0, context=ssl_ctx) as pdb_resp:
                    pdb_payload = json.loads(pdb_resp.read().decode("utf-8", errors="replace"))
                if isinstance(pdb_payload, dict):
                    raw_tier = str(pdb_payload.get("tier") or pdb_payload.get("bestReportedTier") or "").strip().lower()
                    if raw_tier in ("platinum", "gold", "silver", "bronze", "borked", "native"):
                        proton_tier = raw_tier
            except Exception as pdb_exc:
                decky.logger.warning(f"[Cinder] ProtonDB lookup skipped for {aid}: {pdb_exc}")

            result = {
                "ok": True,
                "v": 3,
                "appid": aid,
                "name": str(data.get("name") or ""),
                "shortDescription": clean_desc,
                "releaseYear": release_year,
                "developers": [str(d) for d in (data.get("developers") or [])[:2]],
                "publishers": [str(p) for p in (data.get("publishers") or [])[:2]],
                "genres": genres,
                "players": players,
                "controllerSupport": controller_support,
                "reviewLabel": review_label,
                "reviewPct": review_pct,
                "protonTier": proton_tier,
                "screenshots": screenshots,
                "trailers": trailers,
                "trailer": trailers[0] if trailers else None,
                "fetchedAt": int(now_ts),
            }

            try:
                tmp_path = cache_path + ".tmp"
                with open(tmp_path, "w", encoding="utf-8") as fh:
                    json.dump(result, fh)
                _chown_to_user_sync(tmp_path)
                os.replace(tmp_path, cache_path)
                _chown_to_user_sync(cache_path)

                files = [
                    (os.path.getmtime(os.path.join(STORE_CACHE_DIR, f)), os.path.join(STORE_CACHE_DIR, f))
                    for f in os.listdir(STORE_CACHE_DIR)
                    if f.endswith(".json")
                ]
                if len(files) > STORE_CACHE_MAX_FILES:
                    files.sort()
                    for _, old_path in files[: len(files) - STORE_CACHE_MAX_FILES]:
                        try:
                            os.remove(old_path)
                        except OSError:
                            pass
            except Exception as save_exc:
                decky.logger.warning(f"[Cinder] Failed caching store details for {aid}: {save_exc}")

            return result

        try:
            return await asyncio.to_thread(_fetch_sync)
        except Exception as exc:
            decky.logger.warning(f"[Cinder] Store details lookup failed for {aid}: {exc}")
            return {"ok": False, "offline": True}
