#!/usr/bin/env python3
"""
Solar System Astrology Ephemeris & 2.5D Interactive Time-Travel Astrolabe (v5).
Zero external dependencies (pure Python standard library).
Features:
- Real geocentric ecliptic longitudes (Sun-Pluto) + retrograde detection
- Multi-day Time-Travel Timeline & Energy Recovery Curve (--days, default 28 days)
- Auto-detected milestone jump buttons (Today, First Recovery, Peak Flow)
- Live explanation of why small planetary movements trigger big fortune shifts (Angle-Lock Resonance)
- Refined obsidian & champagne-gold 2.5D astrolabe with mobile pinch-zoom & inertial drag
"""

import argparse
import datetime
import json
import math
import os

SIGNS = [
    {"id": 1, "name": "白羊座", "short": "白羊", "en": "Aries", "symbol": "♈", "element": "火", "house": "第一宮・命宮", "short_domain": "自我行動", "domain": "自我行動、新開始、衝勁、個人決定"},
    {"id": 2, "name": "金牛座", "short": "金牛", "en": "Taurus", "symbol": "♉", "element": "土", "house": "第二宮・財帛宮", "short_domain": "正財資源", "domain": "財運、正財收入、資源累積、物質安全感"},
    {"id": 3, "name": "雙子座", "short": "雙子", "en": "Gemini", "symbol": "♊", "element": "風", "house": "第三宮・溝通宮", "short_domain": "溝通學習", "domain": "溝通傾談、合約資訊、學習考試、短途出行"},
    {"id": 4, "name": "巨蟹座", "short": "巨蟹", "en": "Cancer", "symbol": "♋", "element": "水", "house": "第四宮・田宅宮", "short_domain": "家庭情緒", "domain": "家庭關係、居住環境、內在情緒、根基安全"},
    {"id": 5, "name": "獅子座", "short": "獅子", "en": "Leo", "symbol": "♌", "element": "火", "house": "第五宮・創意宮", "short_domain": "戀愛創意", "domain": "戀愛桃花、創意表現、興趣投資、自信光芒"},
    {"id": 6, "name": "處女座", "short": "處女", "en": "Virgo", "symbol": "♍", "element": "土", "house": "第六宮・工作宮", "short_domain": "工作健康", "domain": "日常工作、執行細節、身心健康、習慣效率"},
    {"id": 7, "name": "天秤座", "short": "天秤", "en": "Libra", "symbol": "♎", "element": "風", "house": "第七宮・合作宮", "short_domain": "伴侶合作", "domain": "親密伴侶、商業合作、簽約談判、人際平衡"},
    {"id": 8, "name": "天蠍座", "short": "天蠍", "en": "Scorpio", "symbol": "♏", "element": "水", "house": "第八宮・轉化宮", "short_domain": "偏財轉化", "domain": "偏財投資、共同資源、深層心理、危機轉機"},
    {"id": 9, "name": "射手座", "short": "射手", "en": "Sagittarius", "symbol": "♐", "element": "火", "house": "第九宮・遠景宮", "short_domain": "遠景進修", "domain": "長遠願景、海外發展、高等教育、法律理念"},
    {"id": 10, "name": "摩羯座", "short": "摩羯", "en": "Capricorn", "symbol": "♑", "element": "土", "house": "第十宮・事業宮", "short_domain": "事業成就", "domain": "事業成就、升職轉工、社會地位、長期目標"},
    {"id": 11, "name": "水瓶座", "short": "水瓶", "en": "Aquarius", "symbol": "♒", "element": "風", "house": "第十一宮・人脈宮", "short_domain": "人脈願景", "domain": "人脈貴人、團隊社群、創新科技、未來理想"},
    {"id": 12, "name": "雙魚座", "short": "雙魚", "en": "Pisces", "symbol": "♓", "element": "水", "house": "第十二宮・靈性宮", "short_domain": "直覺休息", "domain": "潛意識直覺、休息沉澱、隱性阻礙、靈感療癒"},
]

WEEKDAYS = [
    {"zh": "星期一", "en": "Monday", "ruler": "Moon", "ruler_zh": "月亮", "theme": "情緒直覺、內在安全感與生活節奏"},
    {"zh": "星期二", "en": "Tuesday", "ruler": "Mars", "ruler_zh": "火星", "theme": "行動推進、果斷突破與執行力"},
    {"zh": "星期三", "en": "Wednesday", "ruler": "Mercury", "ruler_zh": "水星", "theme": "溝通協商、資訊整理與思考分析"},
    {"zh": "星期四", "en": "Thursday", "ruler": "Jupiter", "ruler_zh": "木星", "theme": "擴張機遇、貴人助力與長遠視野"},
    {"zh": "星期五", "en": "Friday", "ruler": "Venus", "ruler_zh": "金星", "theme": "人緣魅力、情感交流與財務美感"},
    {"zh": "星期六", "en": "Saturday", "ruler": "Saturn", "ruler_zh": "土星", "theme": "務實收斂、責任考驗與結構整理"},
    {"zh": "星期日", "en": "Sunday", "ruler": "Sun", "ruler_zh": "太陽", "theme": "核心意志、自我展現與生命活力"},
]

PLANET_META = {
    "Sun": {"zh": "太陽", "short": "日", "symbol": "☉", "color": "#EBC172", "size": 15, "orbit": 1, "role": "核心意志與人生主線", "transit_verb": "照亮並放大焦點", "natal_part": "你嘅核心自我同自信底氣"},
    "Moon": {"zh": "月亮", "short": "月", "symbol": "☽", "color": "#DCE3EE", "size": 12, "orbit": 2, "role": "即時情緒與直覺反應", "transit_verb": "牽動當日心情起伏", "natal_part": "你內在嘅安全感同情緒敏感點"},
    "Mercury": {"zh": "水星", "short": "水", "symbol": "☿", "color": "#7CC4E8", "size": 11, "orbit": 3, "role": "思維溝通、合約與決策", "transit_verb": "帶嚟訊息交流與思考波動", "natal_part": "你平時嘅思考習慣同溝通節奏"},
    "Venus": {"zh": "金星", "short": "金", "symbol": "♀", "color": "#E598B3", "size": 13, "orbit": 4, "role": "感情關係、人緣與正財", "transit_verb": "帶嚟柔和人緣與價值吸引", "natal_part": "你嘅感情模式同吸財偏好"},
    "Mars": {"zh": "火星", "short": "火", "symbol": "♂", "color": "#E07A74", "size": 13, "orbit": 5, "role": "行動衝勁、執行與張力", "transit_verb": "催谷行動力同急躁衝動", "natal_part": "你嘅行動方式同面對競爭嘅反應"},
    "Jupiter": {"zh": "木星", "short": "木", "symbol": "♃", "color": "#B39CE8", "size": 17, "orbit": 6, "role": "擴張幸運、機會與野心", "transit_verb": "放大野心、機會與擴張慾", "natal_part": "你天生嘅幸運領域同成長方向"},
    "Saturn": {"zh": "土星", "short": "土", "symbol": "♄", "color": "#D9B370", "size": 15, "orbit": 7, "role": "責任考驗、限制與落地", "transit_verb": "施加現實壓力與規則審視", "natal_part": "你本命嘅責任底線、耐力同壓力位"},
    "Uranus": {"zh": "天王星", "short": "天", "symbol": "♅", "color": "#6EC9C0", "size": 13, "orbit": 8, "role": "突發變數、革新與打破常規", "transit_verb": "製造突發變數同跳脫常規嘅衝擊", "natal_part": "你對自由、突破同創新嘅開關"},
    "Neptune": {"zh": "海王星", "short": "海", "symbol": "♆", "color": "#7FA6E0", "size": 13, "orbit": 9, "role": "靈感直覺、理想與模糊感", "transit_verb": "帶嚟靈感或者令界線變得模糊", "natal_part": "你嘅直覺想像力同理想寄託"},
    "Pluto": {"zh": "冥王星", "short": "冥", "symbol": "♇", "color": "#B68CC9", "size": 11, "orbit": 10, "role": "深層轉化、執念與重組", "transit_verb": "觸發深層重組與徹底汰舊換新", "natal_part": "你最深層嘅控制感、執著同轉化力"},
}

FOCUS_MAP = {
    "general": {"zh": "綜合運程", "planets": ["Sun", "Moon", "Jupiter", "Saturn"], "houses": [1, 10, 11]},
    "career": {"zh": "事業工作", "planets": ["Sun", "Saturn", "Mars", "Mercury", "Jupiter"], "houses": [6, 10, 1, 11]},
    "wealth": {"zh": "財運投資", "planets": ["Venus", "Jupiter", "Saturn", "Pluto"], "houses": [2, 8, 5]},
    "love": {"zh": "感情人際", "planets": ["Venus", "Moon", "Mars", "Sun"], "houses": [5, 7, 4, 8]},
    "decision": {"zh": "行動決策", "planets": ["Mercury", "Mars", "Sun", "Uranus", "Saturn"], "houses": [1, 3, 9, 10]},
    "study": {"zh": "學習進修", "planets": ["Mercury", "Jupiter", "Sun", "Saturn"], "houses": [3, 9, 6]},
    "health": {"zh": "身心狀態", "planets": ["Moon", "Sun", "Mars", "Saturn", "Neptune"], "houses": [6, 12, 1, 4]},
}

ASPECT_DEFS = [
    {"name": "合相", "en": "Conjunction", "angle": 0, "orb": 7.0, "nature": "focus", "badge": "強烈聚焦", "mech": "0° 重疊共振", "feeling": "兩股能量直接疊加喺同一點，感受最直接強烈，會成為當日最難忽視嘅主題。"},
    {"name": "六分相", "en": "Sextile", "angle": 60, "orb": 5.0, "nature": "harmonious", "badge": "順流機會", "mech": "60° 協作角度", "feeling": "能量互相配合，只要你主動踏出一步，好易搵到突破口或順手幫手。"},
    {"name": "四分相", "en": "Square", "angle": 90, "orb": 6.0, "nature": "tense", "badge": "阻力卡點", "mech": "90° 垂直摩擦", "feeling": "兩股力量互相頂住，容易覺得做極都唔順，其實係迫你停一停調整做法。"},
    {"name": "三分相", "en": "Trine", "angle": 120, "orb": 6.0, "nature": "harmonious", "badge": "順流助力", "mech": "120° 同頻順流", "feeling": "同屬相容頻率，事情推進自然流暢，係幫你減壓同穩住局面嘅保護網。"},
    {"name": "對沖相", "en": "Opposition", "angle": 180, "orb": 7.0, "nature": "tense", "badge": "拉扯對立", "mech": "180° 正反拔河", "feeling": "一邊想衝、另一邊拉住，外在環境同你內在節奏出現拉扯，需要搵平衡點而唔係硬撼。"},
]

JPL_ELEMENTS = {
    "Mercury": (0.38709927, 0.00000037, 0.20563593, 0.00001906, 7.00497902, -0.00594749, 252.25032350, 149472.67411175, 77.45779628, 0.16047689, 48.33076593, -0.12534081),
    "Venus":   (0.72333566, 0.00000390, 0.00677672, -0.00004107, 3.39467605, -0.00078890, 181.97909950, 58517.81538729, 131.60246718, 0.00268329, 76.67984255, -0.27769418),
    "Earth":   (1.00000261, 0.00000562, 0.01671123, -0.00004392, -0.00001531, -0.01294668, 100.46457166, 35999.37244981, 102.93768193, 0.32327364, 0.0, 0.0),
    "Mars":    (1.52371034, 0.00001847, 0.09339410, 0.00007882, 1.84969142, -0.00813131, -4.55343205, 19140.30268499, -23.94362959, 0.44441088, 49.55953891, -0.29257343),
    "Jupiter": (5.20288700, -0.00011607, 0.04838624, -0.00013253, 1.30439695, -0.00183714, 34.39644051, 3034.74612775, 14.72847983, 0.21252668, 100.47390909, 0.20469106),
    "Saturn":  (9.53667594, -0.00125060, 0.05386179, -0.00050991, 2.48599187, 0.00193609, 49.95424423, 1222.49362201, 92.59887831, -0.41897216, 113.66242448, -0.28867794),
    "Uranus":  (19.18916464, -0.00196176, 0.04725744, -0.00004397, 0.77263783, -0.00242939, 313.23810451, 428.48202785, 170.95427630, 0.40805281, 74.01692503, 0.04240589),
    "Neptune": (30.06992276, 0.00026291, 0.00859048, 0.00005105, 1.77004347, 0.00035372, -55.12002969, 218.45945325, 44.96476227, -0.32241464, 131.78422574, -0.00508664),
    "Pluto":   (39.48211675, -0.00031596, 0.24882730, 0.00005170, 17.14001206, 0.00004818, 238.92903833, 145.20780515, 224.06891629, -0.04062942, 110.30393684, -0.01183482),
}


def julian_day(year: int, month: int, day: int, hour_utc: float = 12.0) -> float:
    if month <= 2:
        year -= 1
        month += 12
    a = year // 100
    b = 2 - a + (a // 4)
    return math.floor(365.25 * (year + 4716)) + math.floor(30.6001 * (month + 1)) + day + hour_utc / 24.0 + b - 1524.5


def norm360(deg: float) -> float:
    return deg % 360.0


def solve_kepler(m_rad: float, e: float) -> float:
    E = m_rad + e * math.sin(m_rad) * (1.0 + e * math.cos(m_rad))
    for _ in range(12):
        dE = (E - e * math.sin(E) - m_rad) / (1.0 - e * math.cos(E))
        E -= dE
        if abs(dE) < 1e-9:
            break
    return E


def helio_xyz(planet: str, T: float):
    a0, da, e0, de, i0, di, L0, dL, lp0, dlp, ln0, dln = JPL_ELEMENTS[planet]
    a = a0 + da * T
    e = e0 + de * T
    I = math.radians(i0 + di * T)
    L = L0 + dL * T
    lp = lp0 + dlp * T
    ln = ln0 + dln * T
    w = math.radians(lp - ln)
    O = math.radians(ln)
    M = math.radians(norm360(L - lp))
    E = solve_kepler(M, e)
    xp = a * (math.cos(E) - e)
    yp = a * math.sqrt(1.0 - e * e) * math.sin(E)
    cw, sw = math.cos(w), math.sin(w)
    cO, sO = math.cos(O), math.sin(O)
    cI, sI = math.cos(I), math.sin(I)
    x = (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp
    y = (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp
    z = (sw * sI) * xp + (cw * sI) * yp
    return x, y, z


def moon_longitude(jd: float) -> float:
    T = (jd - 2451545.0) / 36525.0
    Lp = norm360(218.3164477 + 481267.88123421 * T - 0.0015786 * T * T)
    D = math.radians(norm360(297.8501921 + 445267.1114034 * T - 0.0018819 * T * T))
    M = math.radians(norm360(357.5291092 + 35999.0502909 * T - 0.0001536 * T * T))
    Mp = math.radians(norm360(134.9633964 + 477198.8675055 * T + 0.0087414 * T * T))
    F = math.radians(norm360(93.2720950 + 483202.0175233 * T - 0.0036539 * T * T))
    lon = (
        Lp
        + 6.288774 * math.sin(Mp)
        + 1.274027 * math.sin(2 * D - Mp)
        + 0.658314 * math.sin(2 * D)
        + 0.213618 * math.sin(2 * Mp)
        - 0.185116 * math.sin(M)
        - 0.114332 * math.sin(2 * F)
        + 0.058793 * math.sin(2 * D - 2 * Mp)
        + 0.057066 * math.sin(2 * D - M - Mp)
        + 0.053322 * math.sin(2 * D + Mp)
        + 0.045758 * math.sin(2 * D - M)
        - 0.040923 * math.sin(M - Mp)
        - 0.034720 * math.sin(D)
        - 0.030383 * math.sin(M + Mp)
    )
    return norm360(lon)


def compute_longitudes(jd: float) -> dict:
    T = (jd - 2451545.0) / 36525.0
    xe, ye, ze = helio_xyz("Earth", T)
    lons = {}
    lons["Sun"] = norm360(math.degrees(math.atan2(-ye, -xe)))
    lons["Moon"] = moon_longitude(jd)
    for p in ["Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"]:
        xp, yp, zp = helio_xyz(p, T)
        lons[p] = norm360(math.degrees(math.atan2(yp - ye, xp - xe)))
    return lons


def sign_info(lon: float) -> dict:
    idx = int(lon // 30) % 12
    deg_in_sign = lon - idx * 30.0
    s = SIGNS[idx]
    return {
        "sign_id": s["id"],
        "sign_zh": s["name"],
        "sign_short": s["short"],
        "sign_en": s["en"],
        "sign_symbol": s["symbol"],
        "element": s["element"],
        "house": s["house"],
        "short_domain": s["short_domain"],
        "domain": s["domain"],
        "degree": round(deg_in_sign, 2),
        "longitude": round(lon, 2),
    }


def build_chart(dt_str: str, hour_local: float = 12.0, tz_offset: float = 8.0) -> dict:
    dt = datetime.datetime.strptime(dt_str, "%Y-%m-%d")
    hour_utc = hour_local - tz_offset
    jd = julian_day(dt.year, dt.month, dt.day, hour_utc)
    lons = compute_longitudes(jd)
    lons_prev = compute_longitudes(jd - 0.5)
    lons_next = compute_longitudes(jd + 0.5)

    planets = []
    for name in ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"]:
        lon = lons[name]
        diff = (lons_next[name] - lons_prev[name] + 180.0) % 360.0 - 180.0
        retro = diff < 0 and name not in ("Sun", "Moon")
        si = sign_info(lon)
        meta = PLANET_META[name]
        planets.append({
            "planet": name,
            "planet_zh": meta["zh"],
            "short": meta["short"],
            "symbol": meta["symbol"],
            "color": meta["color"],
            "size": meta["size"],
            "orbit": meta["orbit"],
            "role": meta["role"],
            "transit_verb": meta["transit_verb"],
            "natal_part": meta["natal_part"],
            "retrograde": retro,
            **si,
        })

    wd = WEEKDAYS[dt.weekday()]
    return {
        "date": dt_str,
        "short_date": f"{dt.month}/{dt.day}",
        "year": dt.year,
        "month": dt.month,
        "day": dt.day,
        "weekday_zh": wd["zh"],
        "weekday_en": wd["en"],
        "weekday_ruler": wd["ruler"],
        "weekday_ruler_zh": wd["ruler_zh"],
        "weekday_theme": wd["theme"],
        "planets": planets,
    }


PLAIN_NATAL_AREA = {
    "Sun": "自信同個人方向",
    "Moon": "心情同安全感",
    "Mercury": "諗嘢同溝通表達",
    "Venus": "感情、人緣同洗錢意欲",
    "Mars": "行動力同脾氣耐性",
    "Jupiter": "好運氣同長遠機會",
    "Saturn": "現實壓力同責任感",
    "Uranus": "計劃穩定度同突發變數",
    "Neptune": "直覺靈感同心態清晰度",
    "Pluto": "內心執著同深層壓力",
}

PLAIN_TRANSIT_STYLE = {
    "Sun": "將焦點照落",
    "Moon": "牽動住你今日嘅",
    "Mercury": "令你特別在意",
    "Venus": "柔和咁影響緊你嘅",
    "Mars": "催急緊你嘅",
    "Jupiter": "放大緊你嘅",
    "Saturn": "考驗同壓住你嘅",
    "Uranus": "為你帶嚟突發變化，影響",
    "Neptune": "令你多咗靈感（或少少迷霧），影響",
    "Pluto": "深層翻動緊你嘅",
}

def plain_aspect_copy(tp: dict, np: dict, ad: dict, same_chart: bool):
    t_dom = tp["short_domain"]
    n_area = PLAIN_NATAL_AREA.get(np["planet"], np["natal_part"])
    t_style = PLAIN_TRANSIT_STYLE.get(tp["planet"], "影響緊")
    rx_tip = "（而且呢粒星逆行緊，容易反覆諗多兩次）" if tp["retrograde"] else ""

    if ad["nature"] == "harmonious":
        headline = f"{n_area}變順・易有好進展"
        if np["planet"] == "Mercury":
            headline = "個腦特別清・傾偈好順"
        elif np["planet"] == "Venus":
            headline = "人緣感情順・氣氛舒服"
        elif np["planet"] == "Moon":
            headline = "心情踏實・情緒易鬆"
        elif np["planet"] == "Mars":
            headline = "做事有衝勁・推進順手"
        elif np["planet"] == "Jupiter":
            headline = "貴人機會到・把握主動"
        elif np["planet"] == "Saturn":
            headline = "壓力鬆綁・事情易落地"
        why = (
            f"今日喺「{t_dom}」方面嘅節奏好配合你，{tp['planet_zh']}{t_style}{n_area}。"
            f"事情推起上嚟阻力細，主動少少好易見到好結果。"
        )
    elif ad["nature"] == "tense":
        headline = f"{n_area}易有拉扯・宜放慢"
        if tp["planet"] == "Mars" or np["planet"] == "Uranus":
            headline = "易遇臨時變動・唔好衝動"
        elif tp["planet"] == "Saturn" or np["planet"] == "Saturn":
            headline = "感覺有啲頂住・先唔好硬衝"
        elif np["planet"] == "Venus" or tp["planet"] == "Venus":
            headline = "小心手鬆／對人期望過高"
        elif np["planet"] == "Moon" or tp["planet"] == "Neptune":
            headline = "容易諗多咗・唔好自己估"
        elif np["planet"] == "Mercury":
            headline = "思維易打結・講嘢慢半拍"
        why = (
            f"今日「{t_dom}」嘅節奏同你平時嘅{n_area}有啲頂住{rx_tip}，"
            f"好易覺得心急、唔順手或者有啲煩躁。唔使硬碰，留多兩秒緩衝先決定會穩陣好多。"
        )
    else:
        headline = f"{n_area}成為今日主角"
        if np["planet"] == "Mercury":
            headline = "思緒聚焦・想法特別強烈"
        elif np["planet"] == "Venus":
            headline = "魅力聚焦・感情人緣搶眼"
        elif np["planet"] == "Moon":
            headline = "情緒感受放大・留意內心"
        why = (
            f"今日天上嘅{tp['planet_zh']}正正重疊喺你嘅{n_area}位（{t_dom}）{rx_tip}，"
            f"呢方面嘅感覺會比平時強烈好多，係今日最值得你留意同處理嘅重點。"
        )
    return headline, why


def compute_aspects(transit_planets: list, natal_planets: list, same_chart: bool = False) -> list:
    aspects = []
    for i, tp in enumerate(transit_planets):
        start_j = i + 1 if same_chart else 0
        for j in range(start_j, len(natal_planets)):
            np = natal_planets[j]
            diff = abs(tp["longitude"] - np["longitude"]) % 360.0
            if diff > 180.0:
                diff = 360.0 - diff
            for ad in ASPECT_DEFS:
                orb = abs(diff - ad["angle"])
                if orb <= ad["orb"]:
                    headline, why_text = plain_aspect_copy(tp, np, ad, same_chart)
                    aspects.append({
                        "id": f"{tp['planet']}-{np['planet']}-{ad['angle']}",
                        "transit_planet": tp["planet"],
                        "transit_zh": tp["planet_zh"],
                        "transit_short": tp["short"],
                        "transit_sign": tp["sign_zh"],
                        "transit_house": tp["house"],
                        "transit_domain": tp["short_domain"],
                        "transit_lon": tp["longitude"],
                        "natal_planet": np["planet"],
                        "natal_zh": np["planet_zh"],
                        "natal_short": np["short"],
                        "natal_sign": np["sign_zh"],
                        "natal_house": np["house"],
                        "natal_domain": np["short_domain"],
                        "natal_lon": np["longitude"],
                        "aspect_zh": ad["name"],
                        "mech": ad["mech"],
                        "badge": ad["badge"],
                        "headline": headline,
                        "angle": ad["angle"],
                        "orb": round(orb, 2),
                        "nature": ad["nature"],
                        "why": why_text,
                    })
                    break
    aspects.sort(key=lambda x: x["orb"])
    return aspects


def infer_focus(question: str, explicit_focus: str) -> str:
    if explicit_focus and explicit_focus in FOCUS_MAP:
        return explicit_focus
    q = question or ""
    if any(k in q for k in ["工", "事業", "升職", "轉工", "老細", "職場", "創業", "合作", "面試", "項目"]):
        return "career"
    if any(k in q for k in ["錢", "財", "投資", "股票", "人工", "加薪", "買樓", "生意", "收入"]):
        return "wealth"
    if any(k in q for k in ["愛", "感情", "拍拖", "桃花", "另一半", "結婚", "分手", "暗戀", "伴侶", "人緣"]):
        return "love"
    if any(k in q for k in ["學", "考", "讀書", "進修", "留學", "論文", "證書"]):
        return "study"
    if any(k in q for k in ["健康", "情緒", "壓力", "瞓", "身心", "焦慮", "攰"]):
        return "health"
    if any(k in q for k in ["適唔適合", "決定", "揀", "應該", "好唔好", "簽約", "出發"]):
        return "decision"
    return "general"


def build_timeline(start_date: str, days: int, hour_local: float, tz_offset: float, natal_chart):
    base_dt = datetime.datetime.strptime(start_date, "%Y-%m-%d").date()
    frames = []
    for d in range(max(1, days)):
        dt = base_dt + datetime.timedelta(days=d)
        dt_str = dt.strftime("%Y-%m-%d")
        c = build_chart(dt_str, hour_local if d == 0 else 12.0, tz_offset)
        asps = compute_aspects(c["planets"], natal_chart["planets"], same_chart=False) if natal_chart else compute_aspects(c["planets"], c["planets"], same_chart=True)
        harm = sum(1 for a in asps if a["nature"] == "harmonious" and a["orb"] <= 3.0)
        tense = sum(1 for a in asps if a["nature"] == "tense" and a["orb"] <= 3.0)
        conj = sum(1 for a in asps if a["nature"] == "focus" and a["orb"] <= 3.0)
        score = round(harm + 0.5 * conj - tense, 1)

        if score >= 3.0:
            tag = "明顯順流高峰"
        elif score >= 1.0:
            tag = "順流回暖"
        elif score >= -0.5:
            tag = "拉鋸過渡"
        else:
            tag = "阻力偏高"

        frames.append({
            **c,
            "harm": harm,
            "tense": tense,
            "conj": conj,
            "score": score,
            "phase_tag": tag,
            "aspects": asps[:10],
        })

    # Auto-pick up to 4 smart milestone jump points
    milestones = [{"idx": 0, "label": f"起點 {frames[0]['short_date']}", "color": "#E6C27A"}]
    if len(frames) > 3:
        # First clear positive turn after day 0
        first_up = next((i for i in range(1, len(frames)) if frames[i]["score"] >= frames[0]["score"] + 1.5 and frames[i]["score"] > 0), None)
        if first_up:
            milestones.append({"idx": first_up, "label": f"回暖 {frames[first_up]['short_date']}", "color": "#E6C27A"})
        # Mid peak & overall peak
        best_idx = max(range(1, len(frames)), key=lambda i: frames[i]["score"])
        if best_idx not in [m["idx"] for m in milestones]:
            milestones.append({"idx": best_idx, "label": f"高峰 {frames[best_idx]['short_date']}", "color": "#34D399"})
        # Worst dip if informative
        worst_idx = min(range(len(frames)), key=lambda i: frames[i]["score"])
        if worst_idx not in [m["idx"] for m in milestones] and frames[worst_idx]["score"] < 0:
            milestones.append({"idx": worst_idx, "label": f"低位 {frames[worst_idx]['short_date']}", "color": "#E87A82"})
    milestones.sort(key=lambda m: m["idx"])
    return frames, milestones


def render_html(payload: dict) -> str:
    data_json = json.dumps(payload, ensure_ascii=False).replace("<", "\\u003c")
    return f"""<!DOCTYPE html>
<html lang="zh-HK">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>2.5D 太陽系星座命理演變系統</title>
<style>
  :root {{
    --bg: #05070E;
    --bg-2: #0B1020;
    --card: rgba(16, 22, 38, 0.90);
    --line: rgba(226, 198, 137, 0.16);
    --line-hi: rgba(230, 194, 122, 0.55);
    --ivory: #F5F1E8;
    --text: #D6D3CB;
    --muted: #8F96A8;
    --gold: #E6C27A;
    --jade: #68C9A6;
    --coral: #E87A82;
  }}
  * {{ box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }}
  html, body {{
    background: var(--bg);
    color: var(--ivory);
    font-family: -apple-system, BlinkMacSystemFont, "PingFang HK", "Noto Sans TC", sans-serif;
    line-height: 1.55;
    min-height: 100%;
    overflow-x: hidden;
  }}
  .layout {{
    display: grid;
    grid-template-columns: minmax(0, 1.38fr) 400px;
    min-height: 100vh;
  }}
  @media (max-width: 960px) {{
    .layout {{ grid-template-columns: 1fr; min-height: auto; }}
  }}
  .stage-col {{
    display: flex;
    flex-direction: column;
    background: radial-gradient(circle at 50% 42%, #131B35 0%, #070B16 64%, #04060C 100%);
  }}
  @media (min-width: 961px) {{
    .stage-col {{ position: sticky; top: 0; height: 100vh; }}
  }}
  .header {{
    padding: 13px 18px;
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px;
    border-bottom: 1px solid var(--line);
    background: rgba(5, 7, 14, 0.82); backdrop-filter: blur(12px);
  }}
  .h-date {{ font-size: 19px; font-weight: 800; color: var(--ivory); }}
  .h-sub {{ font-size: 12.5px; color: var(--gold); margin-top: 2px; }}
  .status-pill {{
    font-size: 12px; font-weight: 700; padding: 5px 12px; border-radius: 999px;
    border: 1px solid var(--line-hi); background: rgba(230, 194, 122, 0.12); color: var(--gold);
  }}
  .viewport {{
    position: relative; flex: 1; width: 100%; min-height: 360px;
    touch-action: none; cursor: grab; overflow: hidden;
  }}
  .viewport:active {{ cursor: grabbing; }}
  @media (max-width: 960px) {{
    .viewport {{ height: 50vh; min-height: 330px; max-height: 460px; }}
  }}
  canvas {{ display: block; width: 100%; height: 100%; }}
  .mini-legend {{
    position: absolute; top: 10px; left: 12px;
    display: flex; gap: 10px; font-size: 11.5px; color: var(--muted);
    background: rgba(8, 12, 24, 0.68); backdrop-filter: blur(8px);
    border: 1px solid var(--line); border-radius: 999px; padding: 4px 11px;
    pointer-events: none;
  }}
  .mini-legend span {{ display: inline-flex; align-items: center; gap: 5px; }}
  .dot {{ width: 7px; height: 7px; border-radius: 50%; display: inline-block; }}
  .hud-dock {{
    position: absolute; bottom: 12px; right: 12px;
    display: flex; align-items: center; gap: 4px;
    background: rgba(8, 12, 24, 0.82); backdrop-filter: blur(10px);
    border: 1px solid var(--line); border-radius: 999px; padding: 4px 7px; z-index: 10;
  }}
  .hud-btn {{
    background: transparent; border: none; color: var(--text);
    font-size: 12px; font-weight: 600; padding: 5px 9px; border-radius: 999px; cursor: pointer;
  }}
  .hud-btn.active {{ background: rgba(230, 194, 122, 0.22); color: var(--gold); }}
  .hud-sep {{ width: 1px; height: 14px; background: var(--line); }}

  /* Timeline & Recovery Curve Dock */
  .timeline-dock {{
    background: rgba(8, 12, 24, 0.96);
    border-top: 1px solid var(--line);
    padding: 11px 16px 13px;
    display: flex; flex-direction: column; gap: 8px;
  }}
  .tl-top {{ display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }}
  .play-btn {{
    background: linear-gradient(135deg, #E6C27A, #C99A45);
    color: #090C16; border: none; border-radius: 999px;
    padding: 7px 15px; font-size: 12.5px; font-weight: 800; cursor: pointer;
  }}
  .play-btn.playing {{
    background: rgba(232, 122, 130, 0.22); color: #F4A5AB; border: 1px solid rgba(232, 122, 130, 0.5);
  }}
  .ms-group {{ display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; }}
  .ms-group::-webkit-scrollbar {{ display: none; }}
  .ms-btn {{
    flex-shrink: 0; background: var(--card); border: 1px solid var(--line); color: var(--text);
    border-radius: 999px; padding: 5px 11px; font-size: 12px; font-weight: 600; cursor: pointer;
    display: inline-flex; align-items: center; gap: 5px;
  }}
  .ms-btn.active {{ border-color: var(--gold); background: rgba(230,194,122,0.18); color: #FFF; }}
  .curve-wrap {{ position: relative; width: 100%; height: 68px; cursor: pointer; }}
  .curve-svg {{ width: 100%; height: 100%; display: block; }}
  .range-input {{ width: 100%; accent-color: #E6C27A; cursor: pointer; margin-top: -4px; }}

  /* Right Editorial Panel */
  .reading-col {{
    background: var(--bg-2); border-left: 1px solid var(--line);
    padding: 16px; display: flex; flex-direction: column; gap: 12px; overflow-y: auto;
  }}
  @media (max-width: 960px) {{ .reading-col {{ border-left: none; }} }}
  .q-card {{
    background: rgba(230, 194, 122, 0.07); border: 1px solid rgba(230, 194, 122, 0.25);
    border-radius: 13px; padding: 11px 14px; font-size: 13.5px; color: var(--ivory);
  }}
  .tabs {{
    display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px;
    background: rgba(5, 7, 14, 0.65); border: 1px solid var(--line); border-radius: 11px; padding: 4px;
  }}
  .tab-btn {{
    background: transparent; border: none; color: var(--muted);
    padding: 7px 3px; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer;
  }}
  .tab-btn.active {{ background: rgba(230, 194, 122, 0.16); color: var(--gold); }}
  .panel-list {{ display: flex; flex-direction: column; gap: 9px; }}
  .ecard {{
    background: var(--card); border: 1px solid var(--line); border-radius: 13px;
    padding: 12px 14px; cursor: pointer; transition: all 0.15s;
  }}
  .ecard:hover, .ecard.active {{ border-color: var(--gold); background: rgba(28,38,64,0.96); }}
  .ecard.tense {{ border-left: 3.5px solid var(--coral); }}
  .ecard.harmonious {{ border-left: 3.5px solid var(--jade); }}
  .ecard.focus {{ border-left: 3.5px solid var(--gold); }}
  .ec-head {{ display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-bottom: 4px; }}
  .ec-title {{ font-size: 14px; font-weight: 700; color: var(--ivory); }}
  .ec-badge {{ font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; white-space: nowrap; }}
  .ec-badge.tense {{ background: rgba(232,122,130,0.16); color: #F4A5AB; }}
  .ec-badge.harmonious {{ background: rgba(104,201,166,0.16); color: #96E2C6; }}
  .ec-badge.focus {{ background: rgba(230,194,122,0.18); color: #F2D79B; }}
  .ec-body {{ font-size: 13px; color: var(--text); line-height: 1.6; }}
  .ec-meta {{ font-size: 11.5px; color: var(--muted); margin-top: 5px; }}
  .logic-card {{
    background: linear-gradient(180deg, rgba(230,194,122,0.08), rgba(16,22,38,0.88));
    border: 1px solid rgba(230,194,122,0.28); border-radius: 13px; padding: 14px 15px;
  }}
  .logic-title {{ font-size: 14px; font-weight: 700; color: var(--gold); margin-bottom: 7px; }}
  .logic-step {{ font-size: 13px; color: var(--text); margin-bottom: 8px; line-height: 1.6; }}
  .logic-step:last-child {{ margin-bottom: 0; }}
  .logic-step strong {{ color: var(--ivory); }}
</style>
</head>
<body>
<div class="layout">
  <section class="stage-col">
    <header class="header">
      <div>
        <div class="h-date" id="hDate"></div>
        <div class="h-sub" id="hSub"></div>
      </div>
      <div class="status-pill" id="hStatus"></div>
    </header>

    <div class="viewport" id="viewport">
      <canvas id="canvas"></canvas>
      <div class="mini-legend">
        <span><i class="dot" style="background:#E6C27A"></i>行運</span>
        <span><i class="dot" style="border:1.5px solid #DCE3EE;background:transparent"></i>本命</span>
        <span><i class="dot" style="background:#68C9A6"></i>順流</span>
        <span><i class="dot" style="background:#E87A82"></i>阻力</span>
      </div>
      <div class="hud-dock">
        <button class="hud-btn active" id="btn25D">2.5D</button>
        <button class="hud-btn" id="btn2D">平面</button>
        <span class="hud-sep"></span>
        <button class="hud-btn active" id="btnNatal">本命</button>
        <span class="hud-sep"></span>
        <button class="hud-btn" id="btnOut">−</button>
        <button class="hud-btn" id="btnIn">＋</button>
        <button class="hud-btn" id="btnReset">全覽</button>
      </div>
    </div>

    <div class="timeline-dock" id="timelineDock">
      <div class="tl-top">
        <button class="play-btn" id="btnPlay">▶ 演示運程演變</button>
        <div class="ms-group" id="msGroup"></div>
      </div>
      <div class="curve-wrap" id="curveWrap">
        <svg class="curve-svg" id="curveSvg" viewBox="0 0 600 68" preserveAspectRatio="none"></svg>
      </div>
      <input type="range" class="range-input" id="daySlider" min="0" max="0" step="1" value="0">
    </div>
  </section>

  <aside class="reading-col">
    <div class="q-card" id="qCard"></div>
    <div class="tabs">
      <button class="tab-btn active" data-tab="why">點解影響你</button>
      <button class="tab-btn" data-tab="planets">行運×本命</button>
      <button class="tab-btn" data-tab="houses">十二星宮</button>
      <button class="tab-btn" data-tab="logic">點解差咁遠</button>
    </div>
    <div class="panel-list" id="panelList"></div>
  </aside>
</div>

<script>
const DATA = {data_json};
const natal = DATA.natal;
const signs = DATA.signs;
const focusInfo = DATA.focus;
const frames = DATA.frames;
const milestones = DATA.milestones;

let curIdx = 0;
let playing = false;
let playTimer = null;
let showNatal = !!natal;
let activeTab = "why";
let selectedAspectId = null;

if (!natal) document.getElementById("btnNatal").style.display = "none";
if (frames.length <= 1) document.getElementById("timelineDock").style.display = "none";
document.getElementById("daySlider").max = Math.max(0, frames.length - 1);
document.getElementById("qCard").innerHTML = `<div style="font-size:11px;color:#E6C27A;font-weight:700;margin-bottom:2px;">提問焦點 · ${{focusInfo.zh}}</div><div></div>`;
document.getElementById("qCard").lastElementChild.textContent = DATA.question || "當日及未來走勢總覽";

const msGroup = document.getElementById("msGroup");
milestones.forEach(m => {{
  const b = document.createElement("button");
  b.className = "ms-btn";
  b.dataset.idx = m.idx;
  b.innerHTML = `<i class="dot" style="background:${{m.color}}"></i>${{m.label}}`;
  b.onclick = () => {{ stopPlay(); setDay(m.idx); }};
  msGroup.appendChild(b);
}});

// 2.5D Camera
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const viewport = document.getElementById("viewport");
let W = 800, H = 500, DPR = Math.min(window.devicePixelRatio || 1, 2);
let cam = {{ x: 0, y: 0, zoom: 0.72, tilt: 0.58, tx: 0, ty: 0, tzoom: 0.72, ttilt: 0.58, vx: 0, vy: 0 }};

const CORE_R = 52;
function orbitR(idx) {{ return 98 + (idx - 1) * 36; }}
const RING_IN = 460, RING_OUT = 546;
const STARS = Array.from({{length: 90}}, () => ({{
  x: (Math.random() - 0.5) * 2200, y: (Math.random() - 0.5) * 1600,
  r: Math.random() * 1.2 + 0.35, a: Math.random() * 0.38 + 0.1
}}));

function fitZoom() {{ return Math.max(0.42, Math.min(0.92, Math.min(W, H) / 1150 * 1.04)); }}
function resize() {{
  const rect = viewport.getBoundingClientRect();
  W = rect.width; H = rect.height;
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  if (!window._ready) {{ cam.zoom = cam.tzoom = fitZoom(); window._ready = true; }}
}}
window.addEventListener("resize", resize);
resize();

function project(wx, wy, wz = 0) {{
  const cosT = cam.tilt;
  const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
  const persp = 1 / (1 - (wy * sinT) / 2800);
  return {{
    sx: W / 2 + (wx - cam.x) * cam.zoom * persp,
    sy: H / 2 + ((wy * cosT - wz * sinT) - cam.y * cosT) * cam.zoom * persp,
    scale: cam.zoom * persp, depth: wy
  }};
}}
function worldPos(r, lonDeg) {{
  const rad = (180 - lonDeg) * Math.PI / 180;
  return {{ x: r * Math.cos(rad), y: -r * Math.sin(rad) }};
}}

function renderCurve() {{
  if (frames.length <= 1) return;
  const svg = document.getElementById("curveSvg");
  const W_S = 600, H_S = 68, padX = 16, padY = 12;
  const scores = frames.map(f => f.score);
  const minS = Math.min(-2.5, ...scores) - 0.5;
  const maxS = Math.max(3.5, ...scores) + 0.6;
  const xOf = i => padX + (i / (frames.length - 1)) * (W_S - padX * 2);
  const yOf = s => H_S - padY - ((s - minS) / (maxS - minS)) * (H_S - padY * 2);
  const yZero = yOf(0);
  const pts = frames.map((f, i) => `${{xOf(i).toFixed(1)}},${{yOf(f.score).toFixed(1)}}`).join(" ");
  const area = `M ${{xOf(0)}} ${{yZero}} ` + frames.map((f, i) => `L ${{xOf(i).toFixed(1)}} ${{yOf(f.score).toFixed(1)}}`).join(" ") + ` L ${{xOf(frames.length - 1)}} ${{yZero}} Z`;
  const curX = xOf(curIdx), curY = yOf(frames[curIdx].score);
  const curCol = frames[curIdx].score >= 3 ? "#34D399" : (frames[curIdx].score >= 0.5 ? "#E6C27A" : "#E87A82");
  svg.innerHTML = `
    <defs>
      <linearGradient id="cg" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#E87A82"/>
        <stop offset="45%" stop-color="#E6C27A"/>
        <stop offset="100%" stop-color="#34D399"/>
      </linearGradient>
    </defs>
    <line x1="${{padX}}" y1="${{yZero}}" x2="${{W_S - padX}}" y2="${{yZero}}" stroke="rgba(148,163,184,0.28)" stroke-dasharray="4,4"/>
    <path d="${{area}}" fill="rgba(104,201,166,0.16)"/>
    <polyline points="${{pts}}" fill="none" stroke="url(#cg)" stroke-width="2.5" stroke-linecap="round"/>
    <line x1="${{curX}}" y1="4" x2="${{curX}}" y2="${{H_S - 4}}" stroke="${{curCol}}" stroke-width="1.4" stroke-dasharray="3,2"/>
    <circle cx="${{curX}}" cy="${{curY}}" r="6" fill="${{curCol}}" stroke="#FFF" stroke-width="2"/>
  `;
}}

document.getElementById("curveWrap").addEventListener("click", e => {{
  const rect = e.currentTarget.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  stopPlay();
  setDay(Math.round(ratio * (frames.length - 1)));
}});

function setDay(idx) {{
  curIdx = Math.max(0, Math.min(frames.length - 1, idx));
  selectedAspectId = null;
  document.getElementById("daySlider").value = curIdx;
  const f = frames[curIdx];
  document.getElementById("hDate").textContent = `${{f.year}} 年 ${{f.month}} 月 ${{f.day}} 日（${{f.weekday_zh}}）`;
  document.getElementById("hSub").textContent = `${{f.weekday_ruler_zh}}主宰日 ｜ ${{natal ? `本命 ${{natal.year}}.${{natal.month}}.${{natal.day}}` : "通用天象"}}`;
  const st = document.getElementById("hStatus");
  st.textContent = `${{f.phase_tag}} · 順${{f.harm}} / 阻${{f.tense}}`;
  if (f.score >= 3) {{ st.style.color = "#6EE7B7"; st.style.borderColor = "rgba(52,211,153,0.55)"; }}
  else if (f.score >= 0.5) {{ st.style.color = "#F2D79B"; st.style.borderColor = "rgba(230,194,122,0.5)"; }}
  else {{ st.style.color = "#F4A5AB"; st.style.borderColor = "rgba(232,122,130,0.5)"; }}
  document.querySelectorAll(".ms-btn").forEach(b => b.classList.toggle("active", Number(b.dataset.idx) === curIdx));
  renderCurve();
  renderPanel();
}}

function renderPanel() {{
  const f = frames[curIdx];
  const box = document.getElementById("panelList");
  box.innerHTML = "";

  if (activeTab === "why") {{
    f.aspects.slice(0, 8).forEach(a => {{
      const c = document.createElement("div");
      c.className = `ecard ${{a.nature}} ${{selectedAspectId === a.id ? 'active' : ''}}`;
      const title = a.headline || (natal ? `${{a.transit_zh}} ✕ 本命${{a.natal_zh}}` : `${{a.transit_zh}} ✕ ${{a.natal_zh}}`);
      const pairNote = natal ? `行運${{a.transit_zh}}（${{a.transit_domain}}）${{a.aspect_zh}} 本命${{a.natal_zh}} · 誤差 ${{a.orb}}°` : `${{a.transit_zh}} ${{a.aspect_zh}} ${{a.natal_zh}} · 誤差 ${{a.orb}}°`;
      c.innerHTML = `
        <div class="ec-head">
          <span class="ec-title">${{title}}</span>
          <span class="ec-badge ${{a.nature}}">${{a.badge}}</span>
        </div>
        <div class="ec-body">${{a.why}}</div>
        <div class="ec-meta">${{pairNote}}</div>
      `;
      c.onclick = () => {{
        selectedAspectId = selectedAspectId === a.id ? null : a.id;
        if (selectedAspectId) {{
          const tp = f.planets.find(p => p.planet === a.transit_planet);
          const np = (natal ? natal.planets : f.planets).find(p => p.planet === a.natal_planet);
          if (tp && np) {{
            const p1 = worldPos(orbitR(tp.orbit), tp.longitude);
            const p2 = worldPos(orbitR(np.orbit), np.longitude);
            cam.tx = (p1.x + p2.x) * 0.45; cam.ty = (p1.y + p2.y) * 0.45;
            cam.tzoom = Math.max(fitZoom() * 1.55, 1.05);
          }}
        }}
        renderPanel();
      }};
      box.appendChild(c);
    }});
  }} else if (activeTab === "planets") {{
    f.planets.forEach(p => {{
      const np = natal ? natal.planets.find(x => x.planet === p.planet) : null;
      const c = document.createElement("div");
      c.className = "ecard";
      c.innerHTML = `
        <div class="ec-title">${{p.planet_zh}}${{p.retrograde ? ' <span style="color:#F4A5AB;font-size:11px;">(逆行)</span>' : ''}}</div>
        <div class="ec-body">當日行運：${{p.sign_zh}} ${{p.degree}}°（${{p.short_domain}}）</div>
        ${{np ? `<div class="ec-meta">你嘅本命：${{np.sign_zh}} ${{np.degree}}°（${{np.short_domain}}）</div>` : ''}}
      `;
      box.appendChild(c);
    }});
  }} else if (activeTab === "houses") {{
    signs.forEach(s => {{
      const tIn = f.planets.filter(p => p.sign_id === s.id).map(p => `${{p.planet_zh}}${{p.retrograde ? '(逆)' : ''}}`);
      const c = document.createElement("div");
      c.className = `ecard ${{focusInfo.houses.includes(s.id) ? 'focus' : ''}}`;
      c.innerHTML = `
        <div class="ec-head"><span class="ec-title">${{s.id}}宮 · ${{s.name}}（${{s.short_domain}}）</span><span style="font-size:11.5px;color:#8F96A8;">${{s.element}}象</span></div>
        <div class="ec-body">${{s.domain}}</div>
        <div class="ec-meta" style="color:#E6C27A;">當日行運：${{tIn.length ? tIn.join("、") : "無"}}</div>
      `;
      box.appendChild(c);
    }});
  }} else {{
    const g = document.createElement("div");
    g.className = "logic-card";
    g.innerHTML = `
      <div class="logic-title">點解行星只係郁咗幾度，運程就差咁遠？</div>
      <div class="logic-step"><strong>1. 幾何鎖扣效應（角度開關）</strong><br>星體唔係「距離近就影響」，而係當佢行到同你本命星成<strong>精準幾何角度（0° / 60° / 90° / 120° / 180° ± 3–6° 內）</strong>時先會「撻著共振」——好似扭密碼鎖或者校收音機頻率，差幾度冇聲，一對啱角度就即刻強烈有感。</div>
      <div class="logic-step"><strong>2. 外行星慢＝背景氣候；內行星快＝每日開關</strong><br>木星、土星、冥王星郁得好慢，係成個月嘅底色；而太陽、水星、金星、火星、月亮每日行 1°–13°，佢哋離開 90° 阻力位就會即刻「斷電鬆綁」，一齊行入 60°/120° 就會同時撻著幾個順流開關！</div>
      <div class="logic-step"><strong>3. 十二星宮＝影響發生喺邊範</strong><br>外圈十二宮標明每粒星對應嘅人生範疇（例如 2 宮正財、7 宮合作、10 宮事業），所以你可以一眼睇明股能量落喺邊度。</div>
    `;
    box.appendChild(g);
  }}
}}

function stopPlay() {{
  playing = false;
  if (playTimer) clearInterval(playTimer);
  const btn = document.getElementById("btnPlay");
  btn.classList.remove("playing");
  btn.textContent = "▶ 演示運程演變";
}}
document.getElementById("btnPlay").onclick = () => {{
  if (playing) {{ stopPlay(); return; }}
  playing = true;
  if (curIdx >= frames.length - 1) setDay(0);
  const btn = document.getElementById("btnPlay");
  btn.classList.add("playing");
  btn.textContent = "⏸ 暫停演示";
  playTimer = setInterval(() => {{
    if (curIdx >= frames.length - 1) {{ stopPlay(); return; }}
    setDay(curIdx + 1);
  }}, 520);
}};
document.getElementById("daySlider").addEventListener("input", e => {{ stopPlay(); setDay(Number(e.target.value)); }});

let dispLons = frames[0].planets.map(p => p.longitude);
let tAnim = 0;
function lerpAngle(a, b, t) {{ return (a + (((b - a + 540) % 360) - 180) * t + 360) % 360; }}

function drawPlanet(sx, sy, rad, color, isNatal, p) {{
  if (isNatal) {{
    ctx.save(); ctx.beginPath(); ctx.arc(sx, sy, rad, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(7,11,22,0.88)"; ctx.fill();
    ctx.setLineDash([3, 3]); ctx.strokeStyle = color; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore();
    ctx.fillStyle = color; ctx.font = `600 ${{Math.max(9, Math.min(12.5, rad * 0.88))}}px sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(p.short, sx, sy + 0.5);
    return;
  }}
  const glow = ctx.createRadialGradient(sx, sy, rad * 0.3, sx, sy, rad * 2.3);
  glow.addColorStop(0, color + "55"); glow.addColorStop(1, color + "00");
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sx, sy, rad * 2.3, 0, Math.PI * 2); ctx.fill();
  const sph = ctx.createRadialGradient(sx - rad * 0.35, sy - rad * 0.35, rad * 0.1, sx, sy, rad);
  sph.addColorStop(0, "#FFFDF7"); sph.addColorStop(0.35, color); sph.addColorStop(1, "#070B16");
  ctx.fillStyle = sph; ctx.beginPath(); ctx.arc(sx, sy, rad, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#05070E"; ctx.font = `700 ${{Math.max(9.5, Math.min(13.5, rad * 0.88))}}px sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(p.short, sx, sy + 0.5);
}}

function renderFrame() {{
  tAnim += 0.015;
  const f = frames[curIdx];
  f.planets.forEach((p, i) => {{ dispLons[i] = lerpAngle(dispLons[i], p.longitude, 0.22); }});
  if (!dragging) {{ cam.tx += cam.vx; cam.ty += cam.vy; cam.vx *= 0.88; cam.vy *= 0.88; }}
  cam.tx = Math.max(-520, Math.min(520, cam.tx)); cam.ty = Math.max(-520, Math.min(520, cam.ty));
  cam.x += (cam.tx - cam.x) * 0.14; cam.y += (cam.ty - cam.y) * 0.14;
  cam.zoom += (cam.tzoom - cam.zoom) * 0.14; cam.tilt += (cam.ttilt - cam.tilt) * 0.12;

  ctx.save(); ctx.scale(DPR, DPR); ctx.clearRect(0, 0, W, H);
  STARS.forEach(s => {{
    const sx = W / 2 + (s.x - cam.x * 0.18) * (0.6 + cam.zoom * 0.16);
    const sy = H / 2 + (s.y - cam.y * 0.18) * (0.6 + cam.zoom * 0.16);
    ctx.fillStyle = `rgba(245,241,232,${{s.a}})`; ctx.beginPath(); ctx.arc(sx, sy, s.r, 0, Math.PI * 2); ctx.fill();
  }});

  signs.forEach((s, idx) => {{
    const a1 = idx * 30, a2 = (idx + 1) * 30;
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {{
      const wp = worldPos(RING_OUT, a1 + (a2 - a1) * (i / 10)); const p = project(wp.x, wp.y, 0);
      if (i === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
    }}
    for (let i = 10; i >= 0; i--) {{
      const wp = worldPos(RING_IN, a1 + (a2 - a1) * (i / 10)); const p = project(wp.x, wp.y, 0);
      ctx.lineTo(p.sx, p.sy);
    }}
    ctx.closePath();
    ctx.fillStyle = focusInfo.houses.includes(s.id) ? "rgba(230,194,122,0.08)" : "rgba(12,18,34,0.26)"; ctx.fill();
    ctx.strokeStyle = "rgba(226,198,137,0.16)"; ctx.lineWidth = 0.8; ctx.stroke();
    const midWp = worldPos((RING_IN + RING_OUT) * 0.5, a1 + 15); const midP = project(midWp.x, midWp.y, 5);
    const fs = Math.max(9.5, Math.min(13.5, 11 * Math.sqrt(cam.zoom / 0.72)));
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(214,211,203,0.84)"; ctx.font = `600 ${{fs}}px "PingFang HK", sans-serif`;
    ctx.fillText(`${{s.id}}宮 ${{s.short}}`, midP.sx, midP.sy - 6);
    ctx.fillStyle = "rgba(143,150,168,0.85)"; ctx.font = `400 ${{Math.max(8.5, fs - 1.5)}}px "PingFang HK", sans-serif`;
    ctx.fillText(s.short_domain, midP.sx, midP.sy + 7);
  }});

  f.planets.forEach(p => {{
    const r = orbitR(p.orbit); ctx.beginPath();
    for (let i = 0; i <= 84; i++) {{
      const wp = worldPos(r, (i / 84) * 360); const pr = project(wp.x, wp.y, 0);
      if (i === 0) ctx.moveTo(pr.sx, pr.sy); else ctx.lineTo(pr.sx, pr.sy);
    }}
    ctx.strokeStyle = "rgba(226,198,137,0.11)"; ctx.lineWidth = 0.75; ctx.stroke();
  }});

  const drawn = selectedAspectId ? f.aspects.filter(a => a.id === selectedAspectId) : f.aspects.slice(0, 6);
  drawn.forEach((a, idx) => {{
    const tIdx = f.planets.findIndex(p => p.planet === a.transit_planet);
    const np = (natal ? natal.planets : f.planets).find(p => p.planet === a.natal_planet);
    if (tIdx < 0 || !np) return;
    const tp = f.planets[tIdx];
    const w1 = worldPos(orbitR(tp.orbit), dispLons[tIdx]);
    const w2 = worldPos((natal && showNatal) ? orbitR(np.orbit) - 14 : orbitR(np.orbit), np.longitude);
    const p1 = project(w1.x, w1.y, 0), p2 = project(w2.x, w2.y, 0);
    const ctrl = project((w1.x + w2.x) * 0.5, (w1.y + w2.y) * 0.5, Math.min(190, 65 + Math.hypot(w1.x - w2.x, w1.y - w2.y) * 0.24));
    const col = a.nature === "harmonious" ? "#34D399" : (a.nature === "tense" ? "#E87A82" : "#E6C27A");
    ctx.save(); ctx.beginPath(); ctx.moveTo(p1.sx, p1.sy); ctx.quadraticCurveTo(ctrl.sx, ctrl.sy, p2.sx, p2.sy);
    ctx.strokeStyle = col; ctx.globalAlpha = selectedAspectId === a.id ? 0.95 : 0.62; ctx.lineWidth = selectedAspectId === a.id ? 2.6 : 1.5;
    if (a.nature === "tense") ctx.setLineDash([5, 4]); ctx.stroke();
    const u = (tAnim * 0.55 + idx * 0.23) % 1;
    const bx = (1-u)*(1-u)*p1.sx + 2*(1-u)*u*ctrl.sx + u*u*p2.sx;
    const by = (1-u)*(1-u)*p1.sy + 2*(1-u)*u*ctrl.sy + u*u*p2.sy;
    ctx.setLineDash([]); ctx.globalAlpha = 0.95; ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(bx, by, 2.8, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }});

  const objs = [];
  const cp = project(0, 0, 0);
  objs.push({{
    depth: 0,
    draw: () => {{
      const cr = Math.max(22, CORE_R * cp.scale * 0.9);
      const auraCol = f.score >= 3 ? "rgba(52,211,153," : (f.score >= 0.5 ? "rgba(230,194,122," : "rgba(232,122,130,");
      const corona = ctx.createRadialGradient(cp.sx, cp.sy, cr * 0.2, cp.sx, cp.sy, cr * 2.5);
      corona.addColorStop(0, "rgba(255,248,220,0.92)"); corona.addColorStop(0.4, auraCol + "0.42)"); corona.addColorStop(1, auraCol + "0)");
      ctx.fillStyle = corona; ctx.beginPath(); ctx.arc(cp.sx, cp.sy, cr * 2.5, 0, Math.PI * 2); ctx.fill();
      const core = ctx.createRadialGradient(cp.sx - cr*0.25, cp.sy - cr*0.25, cr*0.1, cp.sx, cp.sy, cr);
      core.addColorStop(0, "#FFFDF5"); core.addColorStop(0.55, "#E6C27A"); core.addColorStop(1, "#8A6526");
      ctx.fillStyle = core; ctx.beginPath(); ctx.arc(cp.sx, cp.sy, cr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#1A1408"; ctx.font = `800 ${{Math.max(10, Math.min(15, cr * 0.34))}}px "PingFang HK", sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(f.short_date, cp.sx, cp.sy);
    }}
  }});

  if (natal && showNatal) {{
    natal.planets.forEach(p => {{
      const wp = worldPos(orbitR(p.orbit) - 14, p.longitude); const pr = project(wp.x, wp.y, 0);
      const rad = Math.max(8, p.size * 0.75 * Math.min(1.5, pr.scale + 0.25));
      objs.push({{ depth: pr.depth, draw: () => drawPlanet(pr.sx, pr.sy, rad, p.color, true, p) }});
    }});
  }}
  f.planets.forEach((p, i) => {{
    const wp = worldPos(orbitR(p.orbit), dispLons[i]); const pr = project(wp.x, wp.y, 0);
    const rad = Math.max(10.5, p.size * Math.min(1.65, pr.scale + 0.25));
    objs.push({{ depth: pr.depth + 0.1, draw: () => drawPlanet(pr.sx, pr.sy, rad, p.color, false, p) }});
  }});
  objs.sort((a, b) => a.depth - b.depth); objs.forEach(o => o.draw());
  ctx.restore();
  requestAnimationFrame(renderFrame);
}}

let pointers = new Map(), dragging = false, lastMid = null, lastPinch = null;
viewport.addEventListener("pointerdown", e => {{
  if (e.target !== canvas) return;
  pointers.set(e.pointerId, {{ x: e.clientX, y: e.clientY }}); viewport.setPointerCapture(e.pointerId);
  dragging = true; cam.vx = 0; cam.vy = 0;
  if (pointers.size === 1) lastMid = {{ x: e.clientX, y: e.clientY }};
  else if (pointers.size === 2) {{
    const pts = Array.from(pointers.values());
    lastPinch = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }}
}});
viewport.addEventListener("pointermove", e => {{
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, {{ x: e.clientX, y: e.clientY }});
  if (pointers.size === 1 && lastMid) {{
    const dx = e.clientX - lastMid.x, dy = e.clientY - lastMid.y;
    lastMid = {{ x: e.clientX, y: e.clientY }};
    const wx = -dx / cam.zoom, wy = -dy / (cam.zoom * cam.tilt);
    cam.tx += wx; cam.ty += wy; cam.x = cam.tx; cam.y = cam.ty; cam.vx = wx * 0.5; cam.vy = wy * 0.5;
  }} else if (pointers.size === 2) {{
    const pts = Array.from(pointers.values());
    const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if (lastPinch && dist > 10) cam.tzoom = Math.max(0.42, Math.min(3.5, cam.tzoom * (dist / lastPinch)));
    lastPinch = dist;
  }}
}});
function endPtr(e) {{
  pointers.delete(e.pointerId);
  if (pointers.size === 0) {{ dragging = false; lastPinch = null; }}
  else if (pointers.size === 1) {{ const pt = Array.from(pointers.values())[0]; lastMid = {{ x: pt.x, y: pt.y }}; lastPinch = null; }}
}}
viewport.addEventListener("pointerup", endPtr); viewport.addEventListener("pointercancel", endPtr);
viewport.addEventListener("wheel", e => {{ e.preventDefault(); cam.tzoom = Math.max(0.42, Math.min(3.5, cam.tzoom * (e.deltaY < 0 ? 1.12 : 0.89))); }}, {{ passive: false }});

document.getElementById("btn25D").onclick = () => {{ cam.ttilt = 0.58; btn25D.classList.add("active"); btn2D.classList.remove("active"); }};
document.getElementById("btn2D").onclick = () => {{ cam.ttilt = 0.99; btn2D.classList.add("active"); btn25D.classList.remove("active"); }};
document.getElementById("btnNatal").onclick = e => {{ showNatal = !showNatal; e.target.classList.toggle("active", showNatal); }};
document.getElementById("btnIn").onclick = () => {{ cam.tzoom = Math.min(3.5, cam.tzoom * 1.25); }};
document.getElementById("btnOut").onclick = () => {{ cam.tzoom = Math.max(0.42, cam.tzoom * 0.8); }};
document.getElementById("btnReset").onclick = () => {{ cam.tx = 0; cam.ty = 0; cam.tzoom = fitZoom(); selectedAspectId = null; renderPanel(); }};

document.querySelectorAll(".tab-btn").forEach(btn => {{
  btn.onclick = () => {{
    activeTab = btn.dataset.tab;
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    renderPanel();
  }};
}});

setDay(0);
requestAnimationFrame(renderFrame);
</script>
</body>
</html>
"""


def main():
    parser = argparse.ArgumentParser(description="Compute real astrological ephemeris and render 2.5D Time-Travel Solar System chart.")
    parser.add_argument("--date", required=True, help="Start target date in YYYY-MM-DD format")
    parser.add_argument("--days", type=int, default=28, help="Number of days for interactive timeline & recovery curve (default 28)")
    parser.add_argument("--natal", default="", help="Optional natal birth date in YYYY-MM-DD format")
    parser.add_argument("--hour", type=float, default=12.0, help="Local hour (0-24) for target date, default 12")
    parser.add_argument("--natal-hour", type=float, default=12.0, help="Local hour (0-24) for natal date, default 12")
    parser.add_argument("--tz", type=float, default=8.0, help="Timezone offset from UTC (default +8 for HK)")
    parser.add_argument("--question", default="", help="User question")
    parser.add_argument("--focus", default="", choices=["", "general", "career", "wealth", "love", "decision", "study", "health"], help="Question domain focus")
    parser.add_argument("--html", default="", help="Optional output path for interactive 2.5D Solar System HTML")
    args = parser.parse_args()

    natal_chart = build_chart(args.natal, args.natal_hour, args.tz) if args.natal else None
    focus_key = infer_focus(args.question, args.focus)
    focus_info = {"key": focus_key, **FOCUS_MAP[focus_key]}
    frames, milestones = build_timeline(args.date, args.days, args.hour, args.tz, natal_chart)

    payload = {
        "question": args.question,
        "focus": focus_info,
        "transit": frames[0],
        "natal": natal_chart,
        "aspects": frames[0]["aspects"],
        "signs": SIGNS,
        "frames": frames,
        "milestones": milestones,
    }

    if args.html:
        os.makedirs(os.path.dirname(os.path.abspath(args.html)), exist_ok=True)
        with open(args.html, "w", encoding="utf-8") as f:
            f.write(render_html(payload))

    summary = {
        "question": args.question,
        "focus": focus_info,
        "start_date": frames[0]["date"],
        "days": len(frames),
        "milestones": milestones,
        "today_score": frames[0]["score"],
        "today_top_aspects": frames[0]["aspects"][:6],
    }
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
