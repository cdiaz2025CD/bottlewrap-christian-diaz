"""Optional browser regression check. Requires Python and Playwright Chromium."""
import json
import os
from pathlib import Path
import subprocess
import time
from urllib.request import urlopen
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
server = subprocess.Popen(["node", "server.mjs"], cwd=ROOT, stdout=subprocess.DEVNULL)
try:
    for attempt in range(30):
        try:
            urlopen("http://127.0.0.1:5173", timeout=1).close()
            break
        except OSError:
            time.sleep(0.1)
    with sync_playwright() as playwright:
        launch = {"headless": True}
        executable = os.environ.get("CHROMIUM_EXECUTABLE")
        if executable:
            launch["executable_path"] = executable
            launch["args"] = ["--no-sandbox", "--disable-dev-shm-usage", "--single-process", "--no-zygote"]
        browser = playwright.chromium.launch(**launch)
        page = browser.new_page(viewport={"width": 1280, "height": 1000})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto("http://127.0.0.1:5173")
        page.locator("#ai-prepare").click()
        page.locator("#ai-apply").wait_for(state="visible")
        page.wait_for_function("!document.querySelector('#ai-apply').disabled")
        trace = json.loads(page.locator("#ai-trace").text_content())
        assert trace["status"] == "completed"
        assert page.locator("#bottom").input_value() == "10"
        assert page.locator("#download-svg").is_disabled()
        page.locator("#ai-apply").click()
        assert page.locator("#bottom").input_value() == "8"
        assert page.locator("input#bleed").input_value() == "0.125"
        assert not page.locator("#review").is_checked()
        assert page.locator("#download-svg").is_disabled()
        page.locator("#review").check()
        with page.expect_download() as event:
            page.locator("#download-summary").click()
        record = json.loads(Path(event.value.path()).read_text())
        assert record["aiUsed"] is True
        assert record["aiAssistance"]["classification"]["intent"] == "create_template"
        print("PASS: model proposal -> human apply -> review -> AI-tagged record download")

        page.locator("#height").fill("5")
        assert not page.locator("#review").is_checked()
        assert page.locator("#download-svg").is_disabled()
        page.locator("#review").check()
        with page.expect_download() as event:
            page.locator("#download-summary").click()
        assert json.loads(Path(event.value.path()).read_text())["aiUsed"] is False
        print("PASS: manual edits invalidate review and clear current AI provenance")

        page.locator("#ai-request").fill("Create a label top 8 bottom 10 height -1 inches.")
        page.locator("#ai-prepare").click()
        page.wait_for_function("document.querySelector('#ai-trace').textContent.includes('needs_input')")
        assert page.locator("#ai-apply").is_disabled()
        assert page.locator("#height").input_value() == "5"
        print("PASS: negative AI measurement blocked with no silent form change")

        page.locator("input#bleed").fill("-1")
        assert page.locator("#preview svg").count() == 0
        page.locator("input#bleed").fill("0.125")
        assert page.locator("#preview-bleed").count() == 1
        assert page.locator("#preview-cut").count() == 1
        print("PASS: bleed validation and cut/bleed preview groups remain functional")

        fallback = browser.new_page()
        fallback.on("pageerror", lambda error: errors.append(str(error)))
        fallback.route("**/models/intent-model.json", lambda route: route.fulfill(status=404, body="Unavailable"))
        fallback.goto("http://127.0.0.1:5173")
        fallback.locator("#ai-prepare").click()
        fallback.wait_for_function("document.querySelector('#ai-message').textContent.includes('unavailable')")
        fallback.locator("#height").fill("6")
        assert fallback.locator("#preview svg").count() == 1
        fallback.locator("#review").check()
        assert fallback.locator("#download-svg").is_enabled()
        print("PASS: missing model leaves manual calculator and review/export usable")
        page.set_viewport_size({"width": 390, "height": 844})
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
        print("PASS: mobile viewport has no horizontal overflow")
        assert errors == [], errors
        print("Browser JavaScript errors: 0")
        browser.close()
finally:
    server.terminate()
    server.wait()
