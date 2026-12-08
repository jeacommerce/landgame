/* ============================================================================
   우주 기운 충전소 — 스토리 퍼널 & 2026·2027 우주 기운·행운 흐름 리포트 (v18)
   - 첫 방문 7단계 퍼널 · 월별 재물 흐름 · 2027 미리보기 · 황금 라인 타로
   - index.html 의 전역(STRINGS, t, state, renderSajuResult …)을 그대로 사용합니다.
   ========================================================================== */
(function () {
    'use strict';

    /* ------------------------------------------------------------------
       1. 추가 문자열 (4개국어) — 기존 STRINGS 에 병합
       ------------------------------------------------------------------ */
    const FUNNEL_STRINGS = {
        ko: {
            'funnel.back': `이전`,
            'funnel.next': `다음`,
            'funnel.report': `2026·2027 우주 기운 &amp; 행운 흐름 리포트`,

            'funnel.s1.role': `우주 기운 안내자 · 아스트라`,
            'funnel.s1.title': `당신의 우주 기운,<br>함께 펼쳐 볼까요`,
            'funnel.s1.body': `태어난 날과 시간이 만든 여덟 글자 위에 별자리의 흐름을 겹쳐, 운이 트이는 달과 조심할 달을 짚어 드려요. 1분이면 충분해요.`,
            'funnel.s1.cta': `내 기운 읽기`,
            'funnel.s1.skip': `먼저 둘러보기`,
            'funnel.s1.p1': `무료 오행 진단`,
            'funnel.s1.p2': `1분이면 완료`,
            'funnel.s1.p3': `4개국어 지원`,

            'funnel.s2.role': `첫 번째 · 이름`,
            'funnel.s2.title': `뭐라고 불러 드릴까요?`,
            'funnel.s2.body': `리포트 첫 장에 이 이름으로 적어 드릴게요.`,
            'funnel.s2.nameLabel': `이름 (또는 닉네임)`,
            'funnel.s2.namePh': `예: 은하`,

            'funnel.s3.role': `두 번째 · 태어난 때`,
            'funnel.s3.title': `태어난 날과 시간을 알려 주세요`,
            'funnel.s3.body': `여덟 글자(사주)가 여기서 나옵니다. 시간을 모르시면 '모름'으로 두셔도 괜찮아요.`,

            'funnel.s4.role': `세 번째 · 지금의 마음`,
            'funnel.s4.title': `지금 가장 궁금한 건 무엇인가요?`,
            'funnel.s4.body': `고르신 고민에 맞춰 오늘의 기운을 먼저 읽어 드릴게요.`,
            'funnel.s4.wealth': `재물 · 돈`,
            'funnel.s4.work': `일 · 사업`,
            'funnel.s4.love': `인연 · 애정`,
            'funnel.s4.health': `건강 · 멘탈`,
            'funnel.s4.career': `진로 · 이직`,
            'funnel.s4.cta': `기운 읽기 시작`,

            'funnel.s5.role': `기운을 읽는 중`,
            'funnel.s5.title': `사주를 펼쳐 보는 중...`,
            'funnel.s5.l1': `생년월일시를 여덟 글자로 풀어내는 중`,
            'funnel.s5.l2': `오행 다섯 기운의 분포를 재는 중`,
            'funnel.s5.l3': `2026·2027 행운의 달을 계산하는 중`,
            'funnel.s5.cta': `결과 보기`,

            'funnel.s6.role': `무료 진단`,
            'funnel.s6.title': `{name}님의 기운, 여기까지 읽었어요`,
            'funnel.s6.body': `오늘의 기운과 부족한 오행을 먼저 짚어 드릴게요.`,
            'funnel.s6.score': `오늘의 우주 행운 지수`,
            'funnel.s6.lack': `지금 가장 부족한 기운은 <b>{el}</b>이에요. 이 기운을 채우면 재물과 대인운이 함께 트입니다.`,
            'funnel.s6.cta': `우주 기운 리포트 보기`,
            'funnel.s6.more': `오늘의 운세 · 개운법 전체 보기`,

            'funnel.s7.role': `유료 리포트`,
            'funnel.s7.title': `여기서부터가 진짜예요`,
            'funnel.s7.body': `13개월의 운 흐름과 오늘 바로 쓰는 개운 처방을 한 장에 담았습니다.`,
            'funnel.s7.badge': `REPORT`,
            'funnel.s7.pname': `<span>2026·2027</span> 우주 기운 &amp; 행운 흐름 리포트`,
            'funnel.s7.f1': `월별 재물 흐름 (13개월)`,
            'funnel.s7.f1s': `운이 트이는 달과 조심할 달을 한눈에`,
            'funnel.s7.f2': `오늘 바로 쓰는 맞춤 처방 3가지`,
            'funnel.s7.f2s': `지갑·책상 배치 / 피할 말·행동 / 황금 시간대`,
            'funnel.s7.f3': `나만의 맞춤 개운 부적`,
            'funnel.s7.f3s': `부족한 오행을 채우는 배경화면 (PNG 저장)`,
            'funnel.s7.priceLabel': `오늘 하루 열람`,
            'funnel.s7.open': `리포트 열기`,
            'funnel.s7.ctaFmt': `{price}으로 리포트 열기`,
            'funnel.s7.later': `무료로 계속 둘러보기`,
            'funnel.s7.note': `포트원(PortOne) 이지페이(KICC) 테스트 결제창이 열립니다 · 실제 청구는 이루어지지 않습니다.`,
            'funnel.s7.unlocked': `오늘 리포트가 이미 열려 있어요`,
            'funnel.s7.openCta': `열린 리포트 보기`,

            'nav.game': `기운게임`,
            'nav.wish': `부적·확언`,
            'qa.title': `바로 가기`,
            'qa.saju': `오늘의 운세`,
            'qa.match': `궁합`,
            'qa.tarot': `타로`,
            'qa.game': `기운 게임`,
            'qa.wish': `부적·확언`,
            'qa.report': `우주 기운 리포트`,

            'pay.freeTag': `무료 진단`,
            'pay.diagSub': `무료 풀이는 여기까지입니다. 아래 리포트에서 2026·2027 행운의 달과 오늘의 처방을 확인하세요.`,
            'pay.lockTitle': `2026·2027 우주 기운 &amp; 행운 흐름 리포트`,
            'pay.lockSub': `13개월 운 흐름 · 맞춤 처방 · 부적이 함께 열립니다`,
            'pay.card1Title': `1. 오늘 바로 쓰는 맞춤 처방 3가지`,
            'pay.calTitle': `2. 이번 달 대박일 · 조심할 날`,
            'pay.talismanTitle': `5. 나만의 맞춤 개운 부적`,
            'pay.cta': `✨ ₩990으로 2026·2027 우주 기운 리포트 열기`,
            'pay.orderName': `2026·2027 우주 기운 & 행운 흐름 리포트`,
            'pay.unlockedTitle': `✨ 2026·2027 우주 기운 리포트가 열렸습니다`,
            'pay.unlockedSub': `자정까지 열람할 수 있어요 · 내일 다시 열 수 있습니다`,
            'pay.successBanner': `결제가 확인되어 2026·2027 우주 기운 리포트가 열렸습니다.`,
            'pay.unlockedToast': `결제 확인! 우주 기운 리포트가 열렸습니다`,
            'pay.product': `2026·2027 우주 기운 & 행운 흐름 리포트`,
            'pay.mfTitle': `3. 월별 재물 흐름 (2026.12 ~ 2027.12)`,
            'pay.mfSub': `막대가 길수록 돈이 크게 들어오는 달이에요.`,
            'pay.mfBest': `돈이 들어오는 달`,
            'pay.mfWorst': `조심할 달`,
            'pay.ny27Title': `4. 2027 정미년 미리보기`,
            'pay.ny27Sub': `붉은 양의 해 · 정미년`,
            'pay.ny27.wealth': `재물`,
            'pay.ny27.work': `일 · 사업`,
            'pay.ny27.love': `인연`
        },
        en: {
            'funnel.back': `Back`,
            'funnel.next': `Next`,
            'funnel.report': `2026·2027 Cosmic Energy & Luck Flow`,

            'funnel.s1.role': `Astra · your cosmic energy guide`,
            'funnel.s1.title': `Shall we unfold<br>your cosmic energy?`,
            'funnel.s1.body': `Over the eight characters of your birth, I lay the star flow of thirteen months — the months luck opens and the months to tread lightly. A minute is enough.`,
            'funnel.s1.cta': `Read my energy`,
            'funnel.s1.skip': `Look around first`,
            'funnel.s1.p1': `Free element reading`,
            'funnel.s1.p2': `One minute`,
            'funnel.s1.p3': `4 languages`,

            'funnel.s2.role': `Step 1 · Your name`,
            'funnel.s2.title': `What should I call you?`,
            'funnel.s2.body': `I'll write this name on the first page of your report.`,
            'funnel.s2.nameLabel': `Name (or nickname)`,
            'funnel.s2.namePh': `e.g. Luna`,

            'funnel.s3.role': `Step 2 · Your birth time`,
            'funnel.s3.title': `Tell me when you were born`,
            'funnel.s3.body': `Your eight characters come from here. If you don't know the hour, leave it as "unknown".`,

            'funnel.s4.role': `Step 3 · What is on your mind`,
            'funnel.s4.title': `What do you want to know most right now?`,
            'funnel.s4.body': `I'll read today's energy along the worry you pick.`,
            'funnel.s4.wealth': `Money · wealth`,
            'funnel.s4.work': `Work · business`,
            'funnel.s4.love': `Love · relationships`,
            'funnel.s4.health': `Health · mind`,
            'funnel.s4.career': `Path · career change`,
            'funnel.s4.cta': `Start reading`,

            'funnel.s5.role': `Reading your energy`,
            'funnel.s5.title': `Unfolding your chart...`,
            'funnel.s5.l1': `Turning your birth date into eight characters`,
            'funnel.s5.l2': `Weighing the five elements`,
            'funnel.s5.l3': `Calculating your luck months for 2026–2027`,
            'funnel.s5.cta': `See the result`,

            'funnel.s6.role': `Free reading`,
            'funnel.s6.title': `{name}, here is what your energy says`,
            'funnel.s6.body': `First, today's energy and the element you are short of.`,
            'funnel.s6.score': `Today's cosmic luck index`,
            'funnel.s6.lack': `Your weakest element now is <b>{el}</b>. Fill it and both money and people open up.`,
            'funnel.s6.cta': `See the cosmic energy report`,
            'funnel.s6.more': `See today's full fortune`,

            'funnel.s7.role': `Paid report`,
            'funnel.s7.title': `This is where it gets real`,
            'funnel.s7.body': `Thirteen months of luck flow and today's cosmic fixes, in one report.`,
            'funnel.s7.badge': `REPORT`,
            'funnel.s7.pname': `<span>2026·2027</span> Cosmic Energy &amp; Luck Flow Report`,
            'funnel.s7.f1': `Monthly money flow (13 months)`,
            'funnel.s7.f1s': `The months luck opens — and the ones to tread lightly`,
            'funnel.s7.f2': `Three personalised fixes for today`,
            'funnel.s7.f2s': `Wallet & desk setup / words to avoid / golden hour`,
            'funnel.s7.f3': `Your own lucky charm`,
            'funnel.s7.f3s': `A wallpaper that fills your weakest element (PNG)`,
            'funnel.s7.priceLabel': `One day of access`,
            'funnel.s7.open': `Open the report`,
            'funnel.s7.ctaFmt': `{price} · Open the report`,
            'funnel.s7.later': `Keep looking around for free`,
            'funnel.s7.note': `The PortOne EasyPay (KICC) test checkout opens · no real charge is made.`,
            'funnel.s7.unlocked': `Your report is already open today`,
            'funnel.s7.openCta': `Open my report`,

            'qa.title': `Shortcuts`,
            'qa.saju': `Today`,
            'qa.match': `Match`,
            'qa.tarot': `Tarot`,
            'qa.game': `Energy game`,
            'qa.wish': `Charms`,
            'qa.report': `Cosmic report`,

            'pay.freeTag': `FREE READING`,
            'pay.diagSub': `That's the free reading. The report below holds your 2026–2027 luck months and today's fixes.`,
            'pay.lockTitle': `2026·2027 Cosmic Energy Report`,
            'pay.lockSub': `13 months of luck flow, personalised fixes and your charm open together`,
            'pay.card1Title': `1. Three fixes you can use today`,
            'pay.calTitle': `2. This month's big-luck and careful days`,
            'pay.talismanTitle': `5. Your personal lucky charm`,
            'pay.cta': `✨ Open the 2026·2027 cosmic report for $0.99`,
            'pay.orderName': `2026-2027 Cosmic Energy Report`,
            'pay.unlockedTitle': `✨ Your 2026·2027 cosmic report is open`,
            'pay.unlockedSub': `Open until midnight · you can open it again tomorrow`,
            'pay.successBanner': `Payment confirmed — your 2026·2027 cosmic energy report is open.`,
            'pay.unlockedToast': `Payment confirmed! Your cosmic report is open`,
            'pay.product': `2026-2027 Cosmic Energy Report`,
            'pay.mfTitle': `3. Monthly money flow (Dec 2026 – Dec 2027)`,
            'pay.mfSub': `The longer the bar, the more money comes in that month.`,
            'pay.mfBest': `Money-in months`,
            'pay.mfWorst': `Careful months`,
            'pay.ny27Title': `4. A look at 2027, the year of the Red Sheep`,
            'pay.ny27Sub': `Jeongmi year · fire sheep`,
            'pay.ny27.wealth': `Wealth`,
            'pay.ny27.work': `Work`,
            'pay.ny27.love': `Love`
        },
        ja: {
            'funnel.back': `戻る`,
            'funnel.next': `次へ`,
            'funnel.report': `2026・2027 宇宙の気 & 幸運の流れ`,

            'funnel.s1.role': `宇宙の気の案内人 · アストラ`,
            'funnel.s1.title': `あなたの宇宙の気を<br>一緒に開いてみませんか`,
            'funnel.s1.body': `生まれた日と時刻から生まれる八字に、13か月の星の流れを重ねて、運が開く月と気をつける月をお伝えします。1分で足ります。`,
            'funnel.s1.cta': `気を読んでもらう`,
            'funnel.s1.skip': `先に見てみる`,
            'funnel.s1.p1': `無料の五行診断`,
            'funnel.s1.p2': `1分で完了`,
            'funnel.s1.p3': `4言語対応`,

            'funnel.s2.role': `第一歩 · お名前`,
            'funnel.s2.title': `何とお呼びすればいいですか？`,
            'funnel.s2.body': `レポートの最初のページにこの名前を書きます。`,
            'funnel.s2.nameLabel': `お名前（ニックネーム可）`,
            'funnel.s2.namePh': `例：星奈`,

            'funnel.s3.role': `第二歩 · 生まれた時`,
            'funnel.s3.title': `生まれた日と時刻を教えてください`,
            'funnel.s3.body': `八字（四柱）はここから出ます。時刻が分からなければ「不明」のままで大丈夫です。`,

            'funnel.s4.role': `第三歩 · いまの心`,
            'funnel.s4.title': `いま一番知りたいことは？`,
            'funnel.s4.body': `選んだ悩みに合わせて、今日の気を先に読みます。`,
            'funnel.s4.wealth': `金運 · お金`,
            'funnel.s4.work': `仕事 · 事業`,
            'funnel.s4.love': `縁 · 恋愛`,
            'funnel.s4.health': `健康 · メンタル`,
            'funnel.s4.career': `進路 · 転職`,
            'funnel.s4.cta': `気を読み始める`,

            'funnel.s5.role': `気を読んでいます`,
            'funnel.s5.title': `命式を広げています…`,
            'funnel.s5.l1': `生年月日時を八字に解いています`,
            'funnel.s5.l2': `五行の配分を測っています`,
            'funnel.s5.l3': `2026・2027の幸運の月を計算しています`,
            'funnel.s5.cta': `結果を見る`,

            'funnel.s6.role': `無料診断`,
            'funnel.s6.title': `{name}さんの気、ここまで読みました`,
            'funnel.s6.body': `今日の気と不足している五行を先にお伝えします。`,
            'funnel.s6.score': `今日の宇宙運気指数`,
            'funnel.s6.lack': `いま最も足りない気は<b>{el}</b>です。ここを満たすと金運と人運が開きます。`,
            'funnel.s6.cta': `宇宙の気レポートを見る`,
            'funnel.s6.more': `今日の運勢・開運法をすべて見る`,

            'funnel.s7.role': `有料レポート`,
            'funnel.s7.title': `ここからが本番です`,
            'funnel.s7.body': `13か月の運の流れと、今日すぐ使える開運の処方を一冊にまとめました。`,
            'funnel.s7.badge': `REPORT`,
            'funnel.s7.pname': `<span>2026・2027</span> 宇宙の気 &amp; 幸運の流れレポート`,
            'funnel.s7.f1': `月別の財の流れ（13か月）`,
            'funnel.s7.f1s': `運が開く月と気をつける月がひと目で`,
            'funnel.s7.f2': `今日すぐ使える処方3つ`,
            'funnel.s7.f2s': `財布・机の配置／避ける言葉と行動／黄金の時間帯`,
            'funnel.s7.f3': `あなただけの開運お守り`,
            'funnel.s7.f3s': `不足した五行を満たす壁紙（PNG保存）`,
            'funnel.s7.priceLabel': `当日の閲覧`,
            'funnel.s7.open': `レポートを開く`,
            'funnel.s7.ctaFmt': `{price}でレポートを開く`,
            'funnel.s7.later': `無料で続きを見る`,
            'funnel.s7.note': `PortOne（KICC）テスト決済画面が開きます · 実際の請求はありません。`,
            'funnel.s7.unlocked': `今日のレポートはすでに開いています`,
            'funnel.s7.openCta': `開いたレポートを見る`,

            'qa.title': `ショートカット`,
            'qa.saju': `今日の運勢`,
            'qa.match': `相性`,
            'qa.tarot': `タロット`,
            'qa.game': `気のゲーム`,
            'qa.wish': `お守り`,
            'qa.report': `宇宙の気レポート`,

            'pay.freeTag': `無料診断`,
            'pay.diagSub': `無料の鑑定はここまでです。下のレポートで2026・2027の幸運の月と今日の処方を確認してください。`,
            'pay.lockTitle': `2026・2027 宇宙の気 &amp; 幸運の流れレポート`,
            'pay.lockSub': `13か月の運の流れ・処方・お守りが一緒に開きます`,
            'pay.card1Title': `1. 今日すぐ使える処方3つ`,
            'pay.calTitle': `2. 今月の大当たり日・気をつける日`,
            'pay.talismanTitle': `5. あなただけの開運お守り`,
            'pay.cta': `✨ ¥150で2026・2027 宇宙の気レポートを開く`,
            'pay.orderName': `2026・2027 宇宙の気 & 幸運の流れレポート`,
            'pay.unlockedTitle': `✨ 2026・2027 宇宙の気レポートが開きました`,
            'pay.unlockedSub': `深夜0時まで閲覧できます · 明日また開けます`,
            'pay.successBanner': `決済が確認され、2026・2027 宇宙の気レポートが開きました。`,
            'pay.unlockedToast': `決済確認！宇宙の気レポートが開きました`,
            'pay.product': `2026・2027 宇宙の気レポート`,
            'pay.mfTitle': `3. 月別の財の流れ（2026.12 ~ 2027.12）`,
            'pay.mfSub': `バーが長いほど、その月に入るお金が大きいです。`,
            'pay.mfBest': `お金が入る月`,
            'pay.mfWorst': `気をつける月`,
            'pay.ny27Title': `4. 2027 丁未年 先読み`,
            'pay.ny27Sub': `赤い羊の年 · 丁未`,
            'pay.ny27.wealth': `財`,
            'pay.ny27.work': `仕事`,
            'pay.ny27.love': `縁`
        },
        zh: {
            'funnel.back': `返回`,
            'funnel.next': `下一步`,
            'funnel.report': `2026·2027 宇宙能量 & 幸运流向`,

            'funnel.s1.role': `宇宙能量引导者 · 阿斯特拉`,
            'funnel.s1.title': `要不要一起展开<br>你的宇宙能量？`,
            'funnel.s1.body': `在出生年月日时组成的八个字上叠上13个月的星象流向，告诉你运气打开的月份和需要小心的月份。一分钟就够。`,
            'funnel.s1.cta': `为我读气`,
            'funnel.s1.skip': `先随便看看`,
            'funnel.s1.p1': `免费五行诊断`,
            'funnel.s1.p2': `1分钟完成`,
            'funnel.s1.p3': `4种语言`,

            'funnel.s2.role': `第一步 · 名字`,
            'funnel.s2.title': `我该怎么称呼你？`,
            'funnel.s2.body': `我会把这个名字写在报告的第一页。`,
            'funnel.s2.nameLabel': `姓名（或昵称）`,
            'funnel.s2.namePh': `例：星儿`,

            'funnel.s3.role': `第二步 · 出生的时刻`,
            'funnel.s3.title': `请告诉我出生的日期和时间`,
            'funnel.s3.body': `八字就从这里来。不知道时辰的话，选「不详」也没关系。`,

            'funnel.s4.role': `第三步 · 此刻的心`,
            'funnel.s4.title': `现在最想知道的是什么？`,
            'funnel.s4.body': `我会按你选的烦恼，先读今天的气。`,
            'funnel.s4.wealth': `财富 · 金钱`,
            'funnel.s4.work': `工作 · 事业`,
            'funnel.s4.love': `缘分 · 感情`,
            'funnel.s4.health': `健康 · 心情`,
            'funnel.s4.career': `方向 · 跳槽`,
            'funnel.s4.cta': `开始读气`,

            'funnel.s5.role': `正在读气`,
            'funnel.s5.title': `正在展开你的命盘……`,
            'funnel.s5.l1': `把出生时间解析成八字`,
            'funnel.s5.l2': `衡量五行五气的分布`,
            'funnel.s5.l3': `计算 2026·2027 的幸运月份`,
            'funnel.s5.cta': `查看结果`,

            'funnel.s6.role': `免费诊断`,
            'funnel.s6.title': `{name}的气，我读到这里了`,
            'funnel.s6.body': `先告诉你今天的气和最缺的五行。`,
            'funnel.s6.score': `今日宇宙幸运指数`,
            'funnel.s6.lack': `现在最缺的是<b>{el}</b>之气。补上它，财运与人缘会一起打开。`,
            'funnel.s6.cta': `查看宇宙能量报告`,
            'funnel.s6.more': `查看今日运势与开运法`,

            'funnel.s7.role': `付费报告`,
            'funnel.s7.title': `从这里才是真正的开始`,
            'funnel.s7.body': `13个月的运气流向和今天就能用的开运处方，都放在一份报告里。`,
            'funnel.s7.badge': `REPORT`,
            'funnel.s7.pname': `<span>2026·2027</span> 宇宙能量 &amp; 幸运流向报告`,
            'funnel.s7.f1': `每月财富流向（13个月）`,
            'funnel.s7.f1s': `一眼看出运气打开的月份与需要小心的月份`,
            'funnel.s7.f2': `今天就能用的3个处方`,
            'funnel.s7.f2s': `钱包·桌面摆放／要避开的话与行动／黄金时段`,
            'funnel.s7.f3': `专属于你的开运护符`,
            'funnel.s7.f3s': `补足最缺五行的壁纸（保存 PNG）`,
            'funnel.s7.priceLabel': `当日查看`,
            'funnel.s7.open': `打开报告`,
            'funnel.s7.ctaFmt': `用 {price} 打开报告`,
            'funnel.s7.later': `免费继续看看`,
            'funnel.s7.note': `将打开 PortOne 易支付（KICC）测试结算窗 · 不会真正扣款。`,
            'funnel.s7.unlocked': `今天的报告已经打开了`,
            'funnel.s7.openCta': `查看已打开的报告`,

            'qa.title': `快捷入口`,
            'qa.saju': `今日运势`,
            'qa.match': `合盘`,
            'qa.tarot': `塔罗`,
            'qa.game': `运气游戏`,
            'qa.wish': `护符`,
            'qa.report': `宇宙能量报告`,

            'pay.freeTag': `免费诊断`,
            'pay.diagSub': `免费的部分就到这里。下面的报告会给出 2026·2027 的幸运月份和今天的处方。`,
            'pay.lockTitle': `2026·2027 宇宙能量 &amp; 幸运流向报告`,
            'pay.lockSub': `13个月的运气流向、处方与护符会一起打开`,
            'pay.card1Title': `1. 今天就能用的3个处方`,
            'pay.calTitle': `2. 本月大吉日 · 需要小心的日子`,
            'pay.talismanTitle': `5. 专属于你的开运护符`,
            'pay.cta': `✨ 用 ¥7 打开 2026·2027 宇宙能量报告`,
            'pay.orderName': `2026·2027 宇宙能量 & 幸运流向报告`,
            'pay.unlockedTitle': `✨ 2026·2027 宇宙能量报告已打开`,
            'pay.unlockedSub': `可查看到午夜 · 明天可以再次打开`,
            'pay.successBanner': `付款已确认，2026·2027 宇宙能量报告已打开。`,
            'pay.unlockedToast': `付款确认！宇宙能量报告已打开`,
            'pay.product': `2026·2027 宇宙能量报告`,
            'pay.mfTitle': `3. 每月财富流向（2026.12 ~ 2027.12）`,
            'pay.mfSub': `条形越长，那个月进来的钱越多。`,
            'pay.mfBest': `进财的月份`,
            'pay.mfWorst': `需要小心的月份`,
            'pay.ny27Title': `4. 2027 丁未年 预读`,
            'pay.ny27Sub': `红羊之年 · 丁未`,
            'pay.ny27.wealth': `财富`,
            'pay.ny27.work': `工作`,
            'pay.ny27.love': `缘分`
        }
    };

    /* 월별 재물 흐름 키워드 — 달의 기운(좋음/보통/주의)에 맞는 문구만 사용 */
    const MF_KEYWORDS = {
        ko: {
            good: ['큰돈이 모이는 달', '들어오는 돈이 많아요', '계약·결제에 좋아요', '사람을 통해 돈이 와요'],
            mid: ['무난하게 흘러가는 달', '작은 돈이 차곡차곡', '새 일을 준비하기 좋아요', '한 달을 정리하기 좋은 때'],
            care: ['지출이 커지는 달', '예상 밖 지출을 조심', '큰 결정은 조금 미루세요', '계약서를 꼼꼼히 보세요']
        },
        en: {
            good: ['Big money gathers', 'Money flows in', 'Good for contracts', 'Money comes through people'],
            mid: ['A steady month', 'Small sums add up', 'Good for preparing something new', 'A good month to tidy up'],
            care: ['Spending grows', 'Watch surprise costs', 'Hold the big decisions a little', 'Read the contract twice']
        },
        ja: {
            good: ['大きなお金が集まる月', '入ってくるお金が多い', '契約・支払いに良い', '人づてにお金が来る'],
            mid: ['穏やかに流れる月', '小さなお金が貯まる', '新しいことの準備に良い', '一か月を整理するのに良い'],
            care: ['出費が増える月', '思わぬ出費に注意', '大きな決断は少し待って', '契約書をよく確認して']
        },
        zh: {
            good: ['大钱汇聚的月份', '进账较多的月份', '适合签约与付款', '因人而得财'],
            mid: ['平稳流过的月份', '小钱慢慢积累', '适合准备新事情', '适合整理这个月'],
            care: ['支出变大的月份', '小心意外支出', '大决定先缓一缓', '合同要看得仔细']
        }
    };

    /* 2027 정미년 미리보기 (항목별 3가지 중 하나) */
    const NY27 = {
        ko: {
            wealth: [
                '들어오는 돈이 굵어지지만 나가는 손도 큽니다. 통장을 둘로 나눠 두세요.',
                '작게 시작한 일이 여름 이후 돈으로 바뀝니다. 미루지 마세요.',
                '한 번에 크게 벌기보다 매달 쌓이는 구조를 만들면 이기는 해예요.'
            ],
            work: [
                '새로 제안받는 일은 봄에 결정하면 좋습니다. 혼자보다 둘이 나을 때예요.',
                '익숙한 일에서 성과가 나옵니다. 새 일은 가을까지 지켜보세요.',
                '미뤄 둔 정산과 서류를 정리하면 일이 가벼워지는 해입니다.'
            ],
            love: [
                '귀인은 오래된 인연에서 옵니다. 먼저 연락해 보세요.',
                '관계를 정리할 때와 넓힐 때가 나뉘는 해입니다.',
                '가족과의 약속을 지키면 운이 따라옵니다.'
            ]
        },
        en: {
            wealth: [
                'More comes in, but more goes out. Split your account in two.',
                'Something you started small turns into money after summer. Do not delay it.',
                'A year to build monthly accumulation rather than one big win.'
            ],
            work: [
                'New offers are best decided in spring. Two is better than one.',
                'Results come from what you already do well. Watch new things until autumn.',
                'Clear the settlements and paperwork you postponed and work gets lighter.'
            ],
            love: [
                'Your helper comes from an old connection. Reach out first.',
                'This year separates closing ties from widening them.',
                'Keeping promises to family brings luck along.'
            ]
        },
        ja: {
            wealth: [
                '入るお金は太くなりますが、出ていくお金も大きい年。口座を二つに分けて。',
                '小さく始めたことが夏以降お金に変わります。後回しにしないで。',
                '一度に大きく稼ぐより、毎月積み上がる仕組みを作ると勝てる年。'
            ],
            work: [
                '新しい話は春に決めると良い。一人より二人が良い時です。',
                '慣れた仕事で成果が出ます。新しいことは秋まで様子を見て。',
                '先延ばしにした精算と書類を片付けると仕事が軽くなります。'
            ],
            love: [
                '貴人は古い縁から来ます。先に連絡してみて。',
                '関係を閉じる時と広げる時が分かれる年です。',
                '家族との約束を守ると運がついてきます。'
            ]
        },
        zh: {
            wealth: [
                '进的钱更粗，出的也多。把账户分成两个。',
                '小规模开始的事，夏天之后会变成钱。别拖。',
                '与其一次赚大钱，不如做出每月累积的结构。'
            ],
            work: [
                '新的邀约在春天决定最好。两个人比一个人更好。',
                '成果来自熟悉的事。新事到秋天再观察。',
                '把拖延的结算和文件整理好，工作会轻一些。'
            ],
            love: [
                '贵人来自旧的缘分。先联系看看。',
                '这一年会分开“该结束的关系”和“该扩大的关系”。',
                '守住与家人的约定，运气会跟上来。'
            ]
        }
    };

    /* 기존 사전에 병합 */
    Object.keys(FUNNEL_STRINGS).forEach(function (lang) {
        if (STRINGS[lang]) Object.assign(STRINGS[lang], FUNNEL_STRINGS[lang]);
    });

    /* ------------------------------------------------------------------
       2. 상태
       ------------------------------------------------------------------ */
    const F = {
        step: 1,
        name: '',
        gender: 'female',
        cal: 'solar',
        y: 1995,
        m: 1,
        d: 1,
        time: 'unknown',
        concern: 'wealth',
        token: 0,
        analyzed: false
    };

    /* 앱이 공유/결제 파라미터를 정리(history.replaceState)하기 전의 원래 주소를 기억합니다. */
    const INITIAL_SEARCH = location.search;

    const $f = function (id) { return document.getElementById(id); };
    const funnelEl = function () { return $f('funnel'); };

    function unlockedToday() {
        try { return localStorage.getItem('cosmicSajuUnlock') === todayKey(); } catch (e) { return false; }
    }

    /* ------------------------------------------------------------------
       3. 셀렉트 채우기 (언어 반영)
       ------------------------------------------------------------------ */
    function yearLabel(y) { return LANG === 'ko' ? y + '년' : (LANG === 'en' ? String(y) : y + '年'); }
    function monthLabel(m) { return LANG === 'ko' ? m + '월' : (LANG === 'en' ? MONTHS_EN[m - 1] : m + '月'); }
    function dayLabel(d) { return LANG === 'ko' ? d + '일' : (LANG === 'en' ? String(d) : d + '日'); }

    function buildFunnelSelects() {
        const ySel = $f('fYear'), mSel = $f('fMonth'), dSel = $f('fDay'), tSel = $f('fTime');
        if (!ySel || !mSel || !dSel || !tSel) return;

        let yh = '';
        for (let y = 2012; y >= 1940; y--) yh += '<option value="' + y + '">' + yearLabel(y) + '</option>';
        ySel.innerHTML = yh;

        let mh = '';
        for (let m = 1; m <= 12; m++) mh += '<option value="' + m + '">' + monthLabel(m) + '</option>';
        mSel.innerHTML = mh;

        let dh = '';
        const days = new Date(F.y, F.m, 0).getDate();
        for (let d = 1; d <= days; d++) dh += '<option value="' + d + '">' + dayLabel(d) + '</option>';
        dSel.innerHTML = dh;

        let th = '<option value="unknown">' + t('form.timeUnknown') + '</option>';
        (C().hours || []).forEach(function (h, i) { th += '<option value="' + i + '">' + h + '</option>'; });
        tSel.innerHTML = th;

        ySel.value = String(F.y);
        mSel.value = String(F.m);
        dSel.value = String(Math.min(F.d, days));
        tSel.value = String(F.time);
    }

    /* ------------------------------------------------------------------
       4. 퍼널 열기 / 닫기 / 이동
       ------------------------------------------------------------------ */
    function prefillFromSaved() {
        let d = null;
        try { d = JSON.parse(localStorage.getItem('cosmicSajuUser') || 'null'); } catch (e) { d = null; }
        if (!d || !d.name) return;
        F.name = d.name || '';
        F.gender = d.gender === 'male' ? 'male' : 'female';
        F.cal = d.calendarType === 'lunar' ? 'lunar' : 'solar';
        F.y = parseInt(d.year, 10) || 1995;
        F.m = parseInt(d.month, 10) || 1;
        F.d = parseInt(d.day, 10) || 1;
        F.time = (d.time === undefined || d.time === null || d.time === '') ? 'unknown' : String(d.time);
        if ($f('fName')) $f('fName').value = F.name;
        syncSeg('fgender', F.gender);
        syncSeg('fcal', F.cal);
    }

    function syncSeg(attr, val) {
        document.querySelectorAll('#funnel [data-' + attr + ']').forEach(function (b) {
            b.classList.toggle('is-on', b.dataset[attr] === val);
        });
    }

    function openFunnel(step) {
        const el = funnelEl();
        if (!el) return;
        prefillFromSaved();
        buildFunnelSelects();
        el.classList.remove('hidden', 'funnel-out');
        document.body.style.overflow = 'hidden';
        go(Math.max(1, Math.min(7, step || 1)));
    }

    function closeFunnel(tab) {
        const el = funnelEl();
        if (!el || el.classList.contains('hidden')) { if (tab) switchTab(tab); return; }
        el.classList.add('funnel-out');
        document.body.style.overflow = '';
        setTimeout(function () { el.classList.add('hidden'); }, 320);
        if (tab) switchTab(tab);
    }

    function go(n) {
        F.step = n;
        F.token += 1;
        const token = F.token;

        document.querySelectorAll('#funnel .funnel-step').forEach(function (s) {
            s.classList.toggle('hidden', parseInt(s.dataset.fstep, 10) !== n);
        });
        const no = $f('funnelStepNo');
        if (no) no.textContent = String(n);
        const bar = $f('funnelProgressBar');
        if (bar) bar.style.width = Math.round((n / 7) * 100) + '%';
        const back = $f('funnelBackBtn');
        if (back) back.classList.toggle('invisible', n <= 1);
        const hero = $f('funnelHero');
        if (hero) {
            hero.style.height = (n >= 6 ? '18vh' : n === 5 ? '38vh' : '46vh');
            hero.style.minHeight = (n >= 6 ? '0px' : n === 5 ? '220px' : '250px');
            hero.style.maxHeight = (n >= 6 ? '170px' : '430px');
        }
        const body = $f('funnelBody');
        if (body) body.scrollTop = 0;

        if (n === 5) startAnalysis(token);
        if (n === 6) buildVerdict();
        if (n === 7) buildReport();
    }

    /* ------------------------------------------------------------------
       5. 5단계: 분석 애니메이션 → 실제 사주 계산
       ------------------------------------------------------------------ */
    function applyProfile() {
        const name = (F.name || '').trim() || t('form.defaultName');
        const userData = {
            name: name,
            gender: F.gender,
            calendarType: F.cal,
            year: F.y,
            month: F.m,
            day: F.d,
            time: F.time,
            savedAt: new Date().toISOString()
        };
        F.name = name === t('form.defaultName') ? '' : name;
        try { localStorage.setItem('cosmicSajuUser', JSON.stringify(userData)); } catch (e) {}
        state.user = userData;
        try { syncMatchMeFromSaju(); } catch (e) {}
        renderSajuResult(userData);
    }

    function startAnalysis(token) {
        const pctEl = $f('fPct');
        const next = $f('fS5Next');
        const logs = [$f('fLog1'), $f('fLog2'), $f('fLog3')];
        if (next) next.style.visibility = 'hidden';
        logs.forEach(function (l) { if (l) l.classList.remove('on'); });
        if (pctEl) pctEl.textContent = '0%';

        if (!F.analyzed) {
            applyProfile();
            F.analyzed = true;
        }

        const DURATION = 3000;
        const started = performance.now();

        function frame(now) {
            if (token !== F.token) return;
            const p = Math.min(1, (now - started) / DURATION);
            const eased = 1 - Math.pow(1 - p, 2.2);
            const val = Math.round(eased * 100);
            if (pctEl) pctEl.textContent = val + '%';
            if (logs[0] && val >= 8) logs[0].classList.add('on');
            if (logs[1] && val >= 42) logs[1].classList.add('on');
            if (logs[2] && val >= 76) logs[2].classList.add('on');
            if (p < 1) {
                requestAnimationFrame(frame);
            } else {
                if (next) next.style.visibility = 'visible';
                try { cosmicAudio.playSparkle(); } catch (e) {}
            }
        }
        requestAnimationFrame(frame);
    }

    /* ------------------------------------------------------------------
       6. 6단계: 무료 진단 요약
       ------------------------------------------------------------------ */
    function buildVerdict() {
        if (!state.user) applyProfile();
        const user = state.user || {};
        const name = user.name || '';
        const title = $f('fSumTitle');
        if (title) title.innerHTML = t('funnel.s6.title', { name: name });

        const score = state.fortuneScore || 90;
        const arc = $f('fScoreArc');
        const num = $f('fScoreNum');
        if (num) num.textContent = String(score);
        if (arc) {
            const C0 = 2 * Math.PI * 34;
            arc.setAttribute('stroke-dasharray', C0.toFixed(1));
            arc.setAttribute('stroke-dashoffset', C0.toFixed(1));
            setTimeout(function () {
                arc.setAttribute('stroke-dashoffset', (C0 * (1 - score / 100)).toFixed(1));
            }, 60);
        }

        const kw = $f('fKeyword');
        if (kw) kw.textContent = ($f('fortuneKeyword') && $f('fortuneKeyword').textContent) || '';

        /* 오행 막대 */
        const box = $f('fElems');
        if (box && state.elements && state.minElem) {
            box.innerHTML = state.elements.map(function (el) {
                const pct = 22 + el.count * 24;
                const isLack = el.key === state.minElem.key;
                return '<div class="felem' + (isLack ? ' lack' : '') + '">' +
                    '<div class="felem-bar"><div class="felem-fill" style="height:' + pct + '%;background:' + el.hex + '"></div></div>' +
                    '<div class="felem-name">' + C().elements[el.key].short + '</div>' +
                    '</div>';
            }).join('');
        }

        const lack = $f('fLack');
        if (lack && state.minElem) {
            lack.innerHTML = '<i class="fa-solid fa-circle-exclamation text-[11px] mt-0.5 text-amber-300"></i><span>' +
                t('funnel.s6.lack', { el: C().elements[state.minElem.key].name }) + '</span>';
        }

        const map = { wealth: 'fortuneWealth', work: 'fortuneWealth', love: 'fortuneLove', health: 'fortuneHealth', career: 'fortuneOverall' };
        const src = $f(map[F.concern] || 'fortuneOverall');
        const out = $f('fConcernText');
        if (out) {
            const label = t('funnel.s4.' + F.concern);
            out.innerHTML = '<b class="text-amber-300/90 font-bold mr-1">' + label + '</b>' + (src ? src.textContent : '');
        }
    }

    /* ------------------------------------------------------------------
       7. 7단계: 리포트 패키지
       ------------------------------------------------------------------ */
    function buildReport() {
        const price = (typeof PRICES !== 'undefined' && PRICES[LANG]) ? PRICES[LANG] : '₩990';
        const pv = $f('fPrice');
        if (pv) pv.textContent = price;

        const pay = $f('fS7Pay');
        const opened = unlockedToday();
        if (pay) {
            const label = opened ? t('funnel.s7.openCta') : t('funnel.s7.ctaFmt', { price: price });
            pay.innerHTML = '<span>' + label + '</span>';
            pay.dataset.mode = opened ? 'open' : 'pay';
        }
        const later = $f('fS7Later');
        if (later) later.style.display = opened ? 'none' : '';
    }

    /* ------------------------------------------------------------------
       8. 결제
       ------------------------------------------------------------------ */
    async function payFromFunnel() {
        if (unlockedToday()) { closeFunnel('saju'); return; }
        const btn = $f('fS7Pay');
        if (btn) { btn.disabled = true; btn.classList.add('opacity-70'); }
        try {
            if (typeof startPortonePayment === 'function') {
                await startPortonePayment();
            } else {
                openFunnelPayFallback();
            }
        } catch (e) {
            try { showPayResultBanner('fail', t('pay.openFail')); } catch (e2) {}
        } finally {
            if (btn) { btn.disabled = false; btn.classList.remove('opacity-70'); }
            buildReport();
        }
    }

    function openFunnelPayFallback() {
        closeFunnel('saju');
        const b = $('openPayBtn');
        if (b) b.click();
    }

    /* ------------------------------------------------------------------
       9. 월별 재물 흐름 · 2027 미리보기 (유료 리포트)
       ------------------------------------------------------------------ */
    function seedFor(y, m, salt) {
        const base = (state.personalSeed || 12345);
        return seedHash(base * 31 + y * 100 + m, salt || 71);
    }

    function renderMonthFlow() {
        const host = $('monthFlowCard');
        if (!host) return;
        const titleEl = host.querySelector('[data-mf-title]');
        const subEl = host.querySelector('[data-mf-sub]');
        if (titleEl) titleEl.textContent = t('pay.mfTitle');
        if (subEl) subEl.textContent = t('pay.mfSub');

        if (!state.personalSeed) return;

        const packs = MF_KEYWORDS[LANG] || MF_KEYWORDS.ko;
        const now = new Date();
        const rows = [];
        let lastKw = '';
        for (let i = 0; i < 13; i++) {
            const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
            const y = d.getFullYear();
            const m = d.getMonth() + 1;
            const s = seedFor(y, m, 71);
            const score = s % 100;
            /* 문구는 그 달의 기운 등급에 맞는 것만 고릅니다. */
            const tierKey = (s % 100) >= 70 ? 'good' : ((s % 100) <= 36 ? 'care' : 'mid');
            const pool = packs[tierKey] || packs.mid;
            let kwIdx = seedHash(s * 7 + y * 100 + m, 73) % pool.length;
            let kw = pool[kwIdx];
            /* 바로 앞 달과 같은 문구가 겹치면 한 칸 옮깁니다. */
            if (kw === lastKw && pool.length > 1) {
                kwIdx = (kwIdx + 1) % pool.length;
                kw = pool[kwIdx];
            }
            lastKw = kw;
            rows.push({
                y: y, m: m, score: score, kw: kw,
                tier: score >= 70 ? 'good' : (score <= 36 ? 'care' : 'mid'),
                label: y + '.' + pad2(m)
            });
        }

        const sorted = rows.slice().sort(function (a, b) { return b.score - a.score; });
        const best = sorted.slice(0, 2).sort(function (a, b) { return a.label < b.label ? -1 : 1; });
        const worst = sorted.slice(-2).sort(function (a, b) { return a.label < b.label ? -1 : 1; });

        const list = rows.map(function (r) {
            const w = 18 + r.score * 0.82;
            return '<div class="mf-row">' +
                '<span class="mf-month">' + r.label + '</span>' +
                '<span class="mf-track"><span class="mf-fill ' + r.tier + '" style="width:' + w.toFixed(1) + '%"></span></span>' +
                '<span class="mf-tag ' + r.tier + '">' + escapeHtml(r.kw) + '</span>' +
                '</div>';
        }).join('');

        const summary = '<div class="mf-summary">' +
            '<div class="good"><b><i class="fa-solid fa-coins"></i> ' + t('pay.mfBest') + '</b><span>' + best.map(function (r) { return r.label; }).join(' · ') + '</span></div>' +
            '<div class="care"><b><i class="fa-solid fa-triangle-exclamation"></i> ' + t('pay.mfWorst') + '</b><span>' + worst.map(function (r) { return r.label; }).join(' · ') + '</span></div>' +
            '</div>';

        const legend = '<div class="mf-legend">' +
            '<span><i style="background:#35c98a"></i>' + t('pay.mfBest') + '</span>' +
            '<span><i style="background:#8c7bf0"></i>' + (LANG === 'ko' ? '보통 달' : LANG === 'ja' ? 'ふつうの月' : LANG === 'zh' ? '普通月份' : 'Steady months') + '</span>' +
            '<span><i style="background:#e85c5c"></i>' + t('pay.mfWorst') + '</span>' +
            '</div>';

        const body = host.querySelector('[data-mf-body]');
        if (body) body.innerHTML = summary + legend + '<div class="mf-list">' + list + '</div>';
    }

    function renderNy27() {
        const host = $('ny27Card');
        if (!host) return;
        const title = host.querySelector('[data-ny-title]');
        const sub = host.querySelector('[data-ny-sub]');
        if (title) title.textContent = t('pay.ny27Title');
        if (sub) sub.textContent = t('pay.ny27Sub');

        if (!state.personalSeed) return;
        const pack = NY27[LANG] || NY27.ko;
        const keys = [
            { k: 'wealth', ic: 'fa-coins', cls: 'text-amber-400' },
            { k: 'work', ic: 'fa-briefcase', cls: 'text-emerald-400' },
            { k: 'love', ic: 'fa-heart', cls: 'text-pink-400' }
        ];
        const body = host.querySelector('[data-ny-body]');
        if (!body) return;
        body.innerHTML = keys.map(function (item, i) {
            const arr = pack[item.k] || [];
            const line = arr[seedHash(state.personalSeed, 91 + i) % Math.max(1, arr.length)] || '';
            return '<div class="ny27-row">' +
                '<span class="ny27-ic"><i class="fa-solid ' + item.ic + '"></i></span>' +
                '<p class="ny27-tx"><b>' + t('pay.ny27.' + item.k) + '</b> · ' + escapeHtml(line) + '</p>' +
                '</div>';
        }).join('');
    }

    /* ------------------------------------------------------------------
       10. 타로 — 황금 라인 아트워크
       ------------------------------------------------------------------ */
    const GLYPH = [
        /* 0 Fool — 바람과 별 */
        '<path d="M28 92c10-14 26-14 36-2s26 8 34-4"/><path d="M30 78c9-11 22-11 30-1"/><path d="M50 34l2.6 6.6L59 43l-6.4 2.4L50 52l-2.6-6.6L41 43l6.4-2.4z"/>',
        /* I Magician — 무한대와 지팡이 */
        '<circle cx="38" cy="66" r="11"/><circle cx="62" cy="66" r="11"/><path d="M50 55v-25"/><path d="M50 30l3 5-3 2-3-2z"/><path d="M26 92h48"/>',
        /* II High Priestess — 두 기둥과 달 */
        '<path d="M30 34v60"/><path d="M70 34v60"/><path d="M50 40a16 16 0 1 0 0 32 12 12 0 1 1 0-32z"/><path d="M26 30h48"/>',
        /* III Empress — 연꽃 */
        '<path d="M50 92V58"/><path d="M50 58c-12 0-20-8-20-18 10 0 18 6 20 18z"/><path d="M50 58c12 0 20-8 20-18-10 0-18 6-20 18z"/><path d="M50 44c-6-6-6-14 0-20 6 6 6 14 0 20z"/><path d="M30 92h40"/>',
        /* IV Emperor — 왕관과 사각 */
        '<path d="M32 40l6 12 12-16 12 16 6-12v-8H32z"/><path d="M38 66h24v22H38z"/><path d="M38 74h24"/>',
        /* V Hierophant — 삼중 십자 */
        '<path d="M50 30v62"/><path d="M34 46h32"/><path d="M38 62h24"/><path d="M30 88h40"/>',
        /* VI Lovers — 두 원과 하트 */
        '<circle cx="39" cy="58" r="13"/><circle cx="61" cy="58" r="13"/><path d="M50 84c-7-6-11-10-11-15a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 5-4 9-11 15z" transform="translate(0,-6)"/>',
        /* VII Chariot — 바퀴와 별 */
        '<circle cx="50" cy="70" r="18"/><path d="M50 52v36"/><path d="M32 70h36"/><path d="M37 57l26 26"/><path d="M63 57L37 83"/><path d="M50 26l2.4 6.2L58 34l-5.6 2.2L50 42l-2.4-5.8L42 34l5.6-1.8z"/>',
        /* VIII Strength — 무한대와 삼각형 */
        '<path d="M32 62c0-6 5-10 11-10s7 10 7 10 1-10 7-10 11 4 11 10-5 10-11 10-7-10-7-10-1 10-7 10-11-4-11-10z"/><path d="M50 86l-9-14h18z"/>',
        /* IX Hermit — 후드 쓴 은둔자와 등불 */
        '<path d="M34 94V64a16 16 0 0 1 32 0v30"/><path d="M50 58l2.2 5.2 5.6.6-4.2 3.8 1.2 5.4-4.8-2.8-4.8 2.8 1.2-5.4-4.2-3.8 5.6-.6z"/><path d="M62 40l8-10"/><path d="M30 94h40"/>',
        /* X Wheel — 수레바퀴 */
        '<circle cx="50" cy="66" r="24"/><circle cx="50" cy="66" r="15"/><path d="M50 42v48"/><path d="M26 66h48"/><path d="M33 49l34 34"/><path d="M67 49L33 83"/>',
        /* XI Justice — 천칭 */
        '<path d="M50 30v58"/><path d="M26 44h48"/><path d="M26 44l-6 12h12z"/><path d="M74 44l-6 12h12z"/><path d="M36 88h28"/>',
        /* XII Hanged Man — 매달린 삼각 */
        '<path d="M50 24v14"/><path d="M28 44h44l-22 38z"/><circle cx="50" cy="70" r="4"/>',
        /* XIII Death — 깃털과 지는 달 */
        '<path d="M34 40c14 0 26 10 30 24"/><path d="M34 40c10 8 16 20 16 34"/><path d="M64 64l6 22"/><path d="M58 38a14 14 0 1 0 8 24"/>',
        /* XIV Temperance — 두 잔과 흐름 */
        '<path d="M28 40h16l-2 12c0 6-12 6-12 0z"/><path d="M56 40h16l-2 12c0 6-12 6-12 0z"/><path d="M44 50c6-6 10 8 14 4"/><path d="M30 88h40"/><path d="M36 74c6-4 22-4 28 0"/>',
        /* XV Devil — 사슬과 뿔 */
        '<path d="M50 34c-10 0-16 8-16 16v20h32V50c0-8-6-16-16-16z"/><path d="M34 40l-6-8"/><path d="M66 40l6-8"/><circle cx="43" cy="56" r="2"/><circle cx="57" cy="56" r="2"/><path d="M44 68h12"/>',
        /* XVI Tower — 탑과 번개 */
        '<path d="M36 86V46h28v40z"/><path d="M32 46l18-12 18 12"/><path d="M56 30l-8 16h8l-8 16"/>',
        /* XVII Star — 팔각 별과 물결 */
        '<path d="M50 26l4 14 14 4-14 4-4 14-4-14-14-4 14-4z"/><path d="M26 76c8-5 14 5 22 0s14 5 22 0"/><path d="M26 86c8-5 14 5 22 0s14 5 22 0"/><path d="M26 36l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/><path d="M74 36l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/>',
        /* XVIII Moon — 달과 물길 */
        '<path d="M58 34a16 16 0 1 0 0 32 20 20 0 1 1 0-32z"/><path d="M26 78c8-5 14 5 22 0s14 5 22 0"/><path d="M26 88c8-5 14 5 22 0s14 5 22 0"/><path d="M34 62l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/>',
        /* XIX Sun — 해와 지평선 */
        '<circle cx="50" cy="58" r="15"/><path d="M50 34V24"/><path d="M50 82v10"/><path d="M26 58H16"/><path d="M84 58H74"/><path d="M33 41l-7-7"/><path d="M67 41l7-7"/><path d="M33 75l-7 7"/><path d="M67 75l7 7"/><path d="M28 92h44"/>',
        /* XX Judgement — 나팔과 빛 */
        '<path d="M30 66l28-16v32z"/><path d="M58 50c10 2 16 8 16 16"/><path d="M50 40l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M34 88h32"/>',
        /* XXI World — 월계관과 별 */
        '<ellipse cx="50" cy="64" rx="18" ry="26"/><ellipse cx="50" cy="64" rx="11" ry="18"/><path d="M50 44l2.4 6 6 2.4-6 2.4-2.4 6-2.4-6-6-2.4 6-2.4z"/>'
    ].map(function (inner) {
        return '<svg viewBox="0 0 100 140" fill="none" stroke="#f5d061" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<g opacity=".95">' + inner + '</g>' +
            '<circle cx="50" cy="66" r="34" stroke="rgba(245,208,97,.16)" stroke-width=".7" fill="none"/>' +
            '</svg>';
    });

    window.tarotBackHtml = function () {
        return '<div class="tarot-face tarot-back">' +
            '<div class="tarot-back-veil"></div>' +
            '</div>';
    };

    window.tarotFaceHtml = function (idx, big) {
        const card = TAROT_CARDS[idx] || TAROT_CARDS[0];
        const txt = tarotText(idx);
        const glyph = GLYPH[idx] || GLYPH[0];
        return '<div class="tarot-face tarot-front tarot-front-lite">' +
            '<div class="frame-a"></div><div class="frame-b"></div>' +
            '<span class="corner tl"></span><span class="corner tr"></span>' +
            '<span class="corner bl"></span><span class="corner br"></span>' +
            '<div class="tarot-num">' + card.num + '</div>' +
            '<div class="tarot-glyph">' + glyph + '</div>' +
            '<div class="tarot-name">' + escapeHtml(txt.name) + '</div>' +
            '</div>';
    };

    /* ------------------------------------------------------------------
       11. 이벤트 연결
       ------------------------------------------------------------------ */
    function bind() {
        const root = funnelEl();
        if (!root) return;

        root.addEventListener('click', function (e) {
            const nextBtn = e.target.closest('[data-fnext]');
            if (nextBtn) {
                const to = parseInt(nextBtn.dataset.fnext, 10);
                collectBefore(to);
                go(to);
                return;
            }
            const g = e.target.closest('[data-fgender]');
            if (g) { F.gender = g.dataset.fgender; syncSeg('fgender', F.gender); return; }
            const c = e.target.closest('[data-fcal]');
            if (c) { F.cal = c.dataset.fcal; syncSeg('fcal', F.cal); return; }
            const q = e.target.closest('[data-fconcern]');
            if (q) {
                F.concern = q.dataset.fconcern;
                document.querySelectorAll('#funnel [data-fconcern]').forEach(function (b) {
                    b.classList.toggle('is-on', b.dataset.fconcern === F.concern);
                });
                return;
            }
        });

        const nameInput = $f('fName');
        if (nameInput) nameInput.addEventListener('input', function () { F.name = nameInput.value; });

        const ySel = $f('fYear'), mSel = $f('fMonth'), dSel = $f('fDay'), tSel = $f('fTime');
        if (ySel) ySel.addEventListener('change', function () { F.y = parseInt(ySel.value, 10) || 1995; buildFunnelSelects(); });
        if (mSel) mSel.addEventListener('change', function () { F.m = parseInt(mSel.value, 10) || 1; buildFunnelSelects(); });
        if (dSel) dSel.addEventListener('change', function () { F.d = parseInt(dSel.value, 10) || 1; });
        if (tSel) tSel.addEventListener('change', function () { F.time = tSel.value || 'unknown'; });

        const back = $f('funnelBackBtn');
        if (back) back.addEventListener('click', function () { if (F.step > 1) go(F.step - 1); });

        const skip = $f('fSkipBtn');
        if (skip) skip.addEventListener('click', function () { closeFunnel('charge'); });

        const s6free = $f('fS6Free');
        if (s6free) s6free.addEventListener('click', function () { closeFunnel('saju'); });

        const s7later = $f('fS7Later');
        if (s7later) s7later.addEventListener('click', function () { closeFunnel('saju'); });

        const pay = $f('fS7Pay');
        if (pay) pay.addEventListener('click', payFromFunnel);

        /* 퍼널 안에서도 언어를 바꿀 수 있게 */
        const langBtn = $f('funnelLangBtn');
        const langMenu = $f('funnelLangMenu');
        if (langBtn && langMenu) {
            langBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                langMenu.classList.toggle('hidden');
            });
            langMenu.querySelectorAll('[data-flang]').forEach(function (btn) {
                btn.addEventListener('click', function () {
                    try { setLanguage(btn.dataset.flang); } catch (err) {}
                    langMenu.classList.add('hidden');
                });
            });
            document.addEventListener('click', function (e) {
                if (langMenu.classList.contains('hidden')) return;
                if (!langMenu.contains(e.target) && !langBtn.contains(e.target)) langMenu.classList.add('hidden');
            });
        }

        const qa = $f('qaReportBtn');
        if (qa) qa.addEventListener('click', function () {
            const has = state.user || (function () {
                try { return !!JSON.parse(localStorage.getItem('cosmicSajuUser') || 'null'); } catch (e) { return false; }
            })();
            openFunnel(has ? 6 : 1);
        });

        window.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && !root.classList.contains('hidden')) {
                if (F.step > 1) go(F.step - 1); else closeFunnel('charge');
            }
        });
    }

    function collectBefore(to) {
        if (to > 2) {
            const n = $f('fName');
            if (n) F.name = n.value;
        }
        if (to > 3) {
            const y = $f('fYear'), m = $f('fMonth'), d = $f('fDay'), tm = $f('fTime');
            if (y) F.y = parseInt(y.value, 10) || F.y;
            if (m) F.m = parseInt(m.value, 10) || F.m;
            if (d) F.d = parseInt(d.value, 10) || F.d;
            if (tm) F.time = tm.value || 'unknown';
        }
        if (to >= 5) {
            /* 프로필이 바뀌었으면 다시 계산하도록 */
            const cur = state.user || {};
            if (String(cur.year) !== String(F.y) || String(cur.month) !== String(F.m) ||
                String(cur.day) !== String(F.d) || String(cur.name) !== (F.name || '')) {
                F.analyzed = false;
            }
        }
    }

    /* 언어가 바뀌면 퍼널의 동적 문구·셀렉트도 다시 그림 */
    window.funnelOnLangChange = function () {
        if (!funnelEl()) return;
        const code = $f('funnelLangCode');
        if (code && typeof LANG_META !== 'undefined' && LANG_META[LANG]) code.textContent = LANG_META[LANG].code;
        document.querySelectorAll('#funnelLangMenu [data-flang]').forEach(function (b) {
            b.classList.toggle('is-on', b.dataset.flang === LANG);
        });
        buildFunnelSelects();
        if (F.step >= 6 && state.user) buildVerdict();
        if (F.step === 7) buildReport();
        renderMonthFlow();
        renderNy27();
    };

    /* 첫 방문 여부 판단 */
    function shouldShowFunnel() {
        let params = new URLSearchParams(INITIAL_SEARCH);
        if (params.get('funnel') === '1') return true;
        if (params.has('ref') || params.has('share') || params.has('portoneReturn')) return false;
        let saved = null;
        try { saved = JSON.parse(localStorage.getItem('cosmicSajuUser') || 'null'); } catch (e) { saved = null; }
        return !(saved && saved.name);
    }

    document.addEventListener('DOMContentLoaded', function () {
        bind();
        renderMonthFlow();
        renderNy27();
        if (shouldShowFunnel()) {
            setTimeout(function () { openFunnel(1); }, 380);
        }
    });

    /* 다른 스크립트/버튼에서 호출할 수 있게 노출 */
    window.openFunnel = openFunnel;
    window.closeFunnel = closeFunnel;
    window.renderMonthFlow = renderMonthFlow;
    window.renderNy27 = renderNy27;
})();
