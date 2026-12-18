import asyncio
from playwright.sync_api import sync_playwright
import json
import os

SCRIPT_DIR = "C:/Users/LENOVO/OneDrive/Desktop/creative code hub/Creativecodehub"
SCREENSHOTS_DIR = f"{SCRIPT_DIR}/dist/screenshots"

SERVICE_PAGES = [
    {
        "name": "landing-page-design-lucknow",
        "url": "http://127.0.0.1:8888/landing-page-design-lucknow/"
    },
    {
        "name": "website-development-lucknow",
        "url": "http://127.0.0.1:8888/website-development-lucknow/"
    },
    {
        "name": "video-editing-services-lucknow",
        "url": "http://127.0.0.1:8888/video-editing-services-lucknow/"
    }
]

VIEWPORTS = [
    {"name": "desktop", "width": 1920, "height": 1080},
    {"name": "mobile", "width": 375, "height": 812},
    {"name": "tablet", "width": 768, "height": 1024}
]

def extract_page_info(page):
    """Extract structured page information."""
    try:
        result = page.evaluate("""() => {
            const getText = (sel) => {
                const el = document.querySelector(sel);
                return el ? el.innerText.trim() : '';
            };
            const getAttr = (sel, attr) => {
                const el = document.querySelector(sel);
                return el ? el.getAttribute(attr) : '';
            };
            return {
                h1: getText('h1'),
                h2: getText('h2'),
                title: document.title,
                meta_desc: getAttr('meta[name="description"]', 'content'),
                cta_buttons: document.querySelectorAll('button, a[role=button], input[type="submit"]').length,
                has_form: !!document.querySelector('form'),
                has_nav: !!document.querySelector('nav'),
                has_hero: !!document.querySelector('.hero, .header, .section-hero'),
                has_testimonials: !!document.querySelector('[class*="testimonial"], [class*="review"]'),
                has_contact: !!document.querySelector('[class*="contact"], [class*="get-in-touch"], [class*="get-contact"]'),
                scripts: document.querySelectorAll('script').length,
                link_count: document.querySelectorAll('link[rel="stylesheet"], link[rel="preload"], link[rel="preconnect"]').length
            };
        }""")
        return result
    except Exception as e:
        return {"error": str(e)}

def check_responsive_behavior(page, viewport_name):
    """Check responsive behavior metrics."""
    try:
        # Check if body has horizontal scrolling
        has_horizontal_scroll = page.evaluate("""() => {
            return document.body.scrollWidth > window.innerWidth;
        }""")

        # Check base font size
        font_size = page.evaluate("""() => {
            return window.getComputedStyle(document.body).fontSize;
        }""")

        # Check viewport meta
        viewport_meta = page.evaluate("""() => {
            const meta = document.querySelector('meta[name="viewport"]');
            return meta ? meta.getAttribute('content') : 'not found';
        }""")

        return {
            "has_horizontal_scroll": has_horizontal_scroll,
            "font_size": font_size,
            "viewport_meta": viewport_meta
        }
    except Exception as e:
        return {"error": str(e)}

def run_analysis():
    all_results = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)

        for service in SERVICE_PAGES:
            service_name = service["name"]
            service_url = service["url"]
            service_results = []

            for viewport in VIEWPORTS:
                viewport_name = viewport["name"]
                viewport_width = viewport["width"]
                viewport_height = viewport["height"]

                context = browser.new_context(viewport={"width": viewport_width, "height": viewport_height})
                page = context.new_page()

                try:
                    page.goto(service_url, wait_until="networkidle")
                    page.wait_for_load_state("networkidle")

                    # Take full-page screenshot
                    screenshot_path = f"{SCREENSHOTS_DIR}/{service_name}_{viewport_name}.png"
                    page.screenshot(path=screenshot_path, full_page=True)

                    # Collect console messages
                    console_messages = []
                    page.on("console", lambda msg: console_messages.append({
                        "type": msg.type,
                        "text": msg.text
                    }))

                    page.on("pageerror", lambda err: console_messages.append({
                        "type": "pageerror",
                        "text": str(err)
                    }))

                    # Extract page info
                    page_info = extract_page_info(page)

                    # Check responsive behavior
                    responsive = check_responsive_behavior(page, viewport_name)

                    viewport_result = {
                        "viewport": viewport_name,
                        "viewport_width": viewport_width,
                        "viewport_height": viewport_height,
                        "screenshot": screenshot_path,
                        "title": page.title(),
                        "url": service_url,
                        "page_info": page_info,
                        "console_messages": console_messages,
                        "responsive": responsive
                    }
                    service_results.append(viewport_result)

                    print(f"Captured: {service_name} - {viewport_name}")
                    print(f"  Title: {page.title()}")
                    print(f"  H1: {page_info.get('h1', '')[:50]}...")
                    print(f"  Console messages: {len(console_messages)}")

                except Exception as e:
                    print(f"Error capturing {service_name} - {viewport_name}: {e}")
                    viewport_result = {
                        "viewport": viewport_name,
                        "viewport_width": viewport_width,
                        "viewport_height": viewport_height,
                        "screenshot": None,
                        "title": None,
                        "url": service_url,
                        "page_info": {"error": str(e)},
                        "console_messages": [],
                        "responsive": {"error": str(e)}
                    }
                    service_results.append(viewport_result)

                finally:
                    context.close()

            all_results.append({
                "service": service_name,
                "url": service_url,
                "viewports": service_results
            })

        browser.close()

    # Save results to JSON
    output_path = f"{SCRIPT_DIR}/dist/visual_analysis_results.json"
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(all_results, f, indent=2, ensure_ascii=False)

    print(f"\n\nAnalysis complete. Results saved to: {output_path}")

if __name__ == "__main__":
    run_analysis()