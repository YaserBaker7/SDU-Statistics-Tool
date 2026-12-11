"""Standalone native desktop window entrypoint for SDU Statistics & Data Analysis Exam Tool.

Runs the 100% offline FastAPI calculation engine in a background thread inside the same
process and opens the React UI directly in a native Windows Edge WebView2 window —
no external browser tab and no CMD/console window.
"""

from __future__ import annotations

import ctypes
import os
import socket
import sys
import threading
import time
import urllib.request
from pathlib import Path

# Under pythonw.exe, sys.stdout and sys.stderr are None, which breaks libraries
# that call .isatty() or .write() (such as uvicorn). Redirect safely to devnull.
if sys.stdout is None:
    sys.stdout = open(os.devnull, "w", encoding="utf-8")
if sys.stderr is None:
    sys.stderr = open(os.devnull, "w", encoding="utf-8")

IS_FROZEN = getattr(sys, "frozen", False)
APP_DIR = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))
if str(APP_DIR) not in sys.path:
    sys.path.insert(0, str(APP_DIR))

import uvicorn  # noqa: E402
import webview  # noqa: E402
from backend.main import app as fastapi_app  # noqa: E402


APP_TITLE = "SDU Statistics & Data Analysis Exam Tool"
ICON_PATH = APP_DIR / "assets" / "app_icon.ico"
if IS_FROZEN:
    _local_app_data = Path(os.environ.get("LOCALAPPDATA", str(Path.home())))
    STORAGE_PATH = _local_app_data / "SDUStatisticsTool" / "webview_data"
else:
    STORAGE_PATH = APP_DIR / ".webview_data"


def pick_port(preferred: int = 8000) -> int:
    """Use preferred localhost port if available, otherwise pick any free ephemeral port."""
    for candidate in (preferred, 0):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            try:
                sock.bind(("127.0.0.1", candidate))
                return sock.getsockname()[1]
            except OSError:
                continue
    return preferred


def wait_for_health(port: int, timeout_sec: float = 15.0) -> bool:
    url = f"http://127.0.0.1:{port}/api/health"
    deadline = time.monotonic() + timeout_sec
    while time.monotonic() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=0.5) as resp:
                if resp.status == 200:
                    return True
        except Exception:
            pass
        time.sleep(0.05)
    return False


def set_windows_app_id() -> None:
    """Set explicit Windows AppUserModelID so taskbar displays our custom icon."""
    try:
        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID(
            "SDU.Statistics.ExamTool.Desktop.1"
        )
    except Exception:
        pass


def apply_window_icon(window: webview.Window) -> None:
    """Apply our custom .ico to the native WinForms window title bar & taskbar."""
    if not ICON_PATH.exists():
        return
    try:
        import System.Drawing  # type: ignore

        native = getattr(window, "native", None)
        if native is not None:
            icon_obj = System.Drawing.Icon(str(ICON_PATH))
            if native.InvokeRequired:
                import System  # type: ignore

                native.Invoke(System.Action(lambda: setattr(native, "Icon", icon_obj)))
            else:
                native.Icon = icon_obj
    except Exception:
        pass


def main() -> int:
    smoke_test = "--smoke-test" in sys.argv
    set_windows_app_id()
    STORAGE_PATH.mkdir(parents=True, exist_ok=True)

    port = pick_port(8000)
    config = uvicorn.Config(
        fastapi_app,
        host="127.0.0.1",
        port=port,
        log_config=None,
        access_log=False,
    )
    server = uvicorn.Server(config)

    server_thread = threading.Thread(target=server.run, daemon=True)
    server_thread.start()

    if not wait_for_health(port, timeout_sec=15.0):
        return 1

    index_file = APP_DIR / "frontend" / "dist" / "index.html"
    ver = int(index_file.stat().st_mtime) if index_file.exists() else int(time.time())
    url = f"http://127.0.0.1:{port}/?v={ver}"
    window = webview.create_window(
        title=APP_TITLE,
        url=url,
        width=1380,
        height=880,
        min_size=(1024, 680),
        background_color="#f8fafc",
        text_select=True,
    )

    def on_started(win: webview.Window) -> None:
        apply_window_icon(win)
        if smoke_test:
            time.sleep(2.5)
            try:
                title = win.evaluate_js("document.title")
                body_len = win.evaluate_js("document.body.innerText.length")
                marker_dir = STORAGE_PATH.parent if IS_FROZEN else APP_DIR
                marker = marker_dir / ".smoke_result.txt"
                marker.write_text(
                    f"OK port={port} title={title} body_len={body_len}\n",
                    encoding="utf-8",
                )
            except Exception as exc:
                marker_dir = STORAGE_PATH.parent if IS_FROZEN else APP_DIR
                marker = marker_dir / ".smoke_result.txt"
                marker.write_text(f"ERR {exc}\n", encoding="utf-8")
            win.destroy()

    try:
        webview.start(
            on_started,
            window,
            gui="edgechromium",
            private_mode=False,
            storage_path=str(STORAGE_PATH),
            icon=str(ICON_PATH) if ICON_PATH.exists() else None,
        )
    finally:
        server.should_exit = True
        server_thread.join(timeout=1.5)
        os._exit(0)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
