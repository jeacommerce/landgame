import asyncio, json
from playwright.async_api import async_playwright

URL = "https://jeacommerce.github.io/landgame/pocket-city-god/"

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        errs, cons, reqfail = [], [], []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: cons.append((m.type, m.text)) if m.type in ("error", "warning") else None)
        pg.on("requestfailed", lambda r: reqfail.append((r.url, r.failure)))
        resp = await pg.goto(URL, wait_until="load")
        print("HTTP", resp.status if resp else None)
        await pg.wait_for_timeout(2000)

        info = await pg.evaluate("() => ({n: window.__pocketGod.count, cits: window.__pocketGod.citizens(), tool: window.__pocketGod.tool})")
        print("CITIZENS", info["n"], json.dumps(info["cits"][:3], ensure_ascii=False))

        # 손: 잡아 던지기
        c = info["cits"][3]
        x, y = c["x"], c["y"] - 44
        await pg.mouse.move(x, y)
        await pg.mouse.down()
        for i in range(1, 14):
            await pg.mouse.move(x + i * 4, y - i * 15)
            await pg.wait_for_timeout(16)
        held = await pg.evaluate("() => window.__pocketGod.citizens()[3]")
        print("HELD", held)
        await pg.mouse.move(x + 150, y - 140)
        await pg.wait_for_timeout(40)
        await pg.mouse.up()
        await pg.wait_for_timeout(140)
        thrown = await pg.evaluate("() => ({s: window.__pocketGod.stats, c: window.__pocketGod.citizens()[3]})")
        print("THROWN", json.dumps(thrown, ensure_ascii=False))
        await pg.wait_for_timeout(1400)

        # 번개 버튼 + 발동
        await pg.click('[data-tool="bolt"]')
        await pg.mouse.click(190, 700)
        await pg.wait_for_timeout(90)
        await pg.screenshot(path="downloads/pocket_city_god_bolt.png")
        st = await pg.evaluate("() => window.__pocketGod.stats")
        print("AFTER BOLT", st["lightning"])
        await pg.wait_for_timeout(1200)

        # 돈벼락
        await pg.click('[data-tool="money"]')
        await pg.wait_for_timeout(1000)
        await pg.screenshot(path="downloads/pocket_city_god_money.png")
        await pg.wait_for_timeout(500)

        # 회오리
        await pg.click('[data-tool="tornado"]')
        await pg.mouse.move(120, 700)
        await pg.mouse.down()
        for i in range(1, 12):
            await pg.mouse.move(120 + i * 12, 700)
            await pg.wait_for_timeout(22)
        await pg.wait_for_timeout(600)
        await pg.screenshot(path="downloads/pocket_city_god_tornado.png")
        await pg.mouse.up()
        await pg.wait_for_timeout(1000)

        # 밤
        await pg.click('[data-tool="sky"]')
        await pg.wait_for_timeout(1800)
        await pg.screenshot(path="downloads/pocket_city_god_night.png")
        await pg.click('[data-tool="sky"]')  # 다시 낮
        await pg.wait_for_timeout(1600)

        # 시민 추가 + 최종 스크린샷
        await pg.click('[data-tool="add"]')
        await pg.wait_for_timeout(400)
        await pg.click('[data-tool="hand"]')
        await pg.wait_for_timeout(300)
        await pg.evaluate("() => document.getElementById('hint').classList.remove('show')")
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path="downloads/pocket_city_god_mobile.png")

        final = await pg.evaluate("() => ({n: window.__pocketGod.count, stats: window.__pocketGod.stats, night: window.__pocketGod.night()})")
        print("FINAL", json.dumps(final, ensure_ascii=False))
        print("PAGEERRORS", json.dumps(errs, ensure_ascii=False))
        print("CONSOLE", json.dumps(cons, ensure_ascii=False))
        print("REQFAIL", json.dumps(reqfail, ensure_ascii=False))
        await b.close()

asyncio.run(main())
