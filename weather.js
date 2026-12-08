(() => {
  'use strict';
  const configElement = document.getElementById('trip-weather-locations');
  const status = document.getElementById('weather-fetch-status');
  if (!configElement || !status) return;
  const locations = JSON.parse(configElement.textContent);
  const dayMs = 86400000;
  const dateInZone = (date, zone) => {
    const parts = new Intl.DateTimeFormat('en-CA', {timeZone: zone, year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(date);
    const p = Object.fromEntries(parts.map(x => [x.type, x.value]));
    return `${p.year}-${p.month}-${p.day}`;
  };
  const dayDistance = (target, today) => Math.round((Date.parse(`${target}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / dayMs);
  const condition = code => {
    if (code === 0) return 'ท้องฟ้าโปร่ง';
    if ([1,2].includes(code)) return 'มีเมฆบางส่วน';
    if (code === 3) return 'เมฆมาก';
    if ([45,48].includes(code)) return 'หมอก';
    if ([51,53,55].includes(code)) return 'ฝนละออง';
    if ([56,57,66,67].includes(code)) return 'ฝนเยือกแข็ง';
    if ([61,63,65,80,81,82].includes(code)) return 'ฝน / ฝนซู่';
    if ([71,73,75,77,85,86].includes(code)) return 'หิมะ';
    if ([95,96,99].includes(code)) return 'พายุฝนฟ้าคะนอง';
    return 'ไม่มีข้อมูลลักษณะอากาศ';
  };
  const numberAt = (daily, key, index) => {
    const value = daily[key]?.[index];
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  };
  const cards = Array.from(document.querySelectorAll('.weather-location'));
  const now = new Date();
  const eligible = cards.filter(card => {
    const loc = locations[card.dataset.weatherLocation];
    const distance = dayDistance(card.dataset.weatherDate, dateInZone(now, loc.tz));
    if (distance < 0) card.querySelector('.weather-detail').textContent = 'พ้นวันเดินทางแล้ว';
    return distance >= 0 && distance <= 15;
  });
  if (!eligible.length) {
    const allPast = cards.every(card => dayDistance(card.dataset.weatherDate, dateInZone(now, locations[card.dataset.weatherLocation].tz)) < 0);
    status.textContent = allPast
      ? 'พ้นช่วงเดินทางแล้ว · ตารางนี้เก็บคำแนะนำการแต่งตัวไว้'
      : 'ยังไม่มีวันทริปที่เข้าสู่ระยะพยากรณ์สูงสุด 16 วัน · ตอนนี้แสดงคำแนะนำสำหรับเตรียมเสื้อผ้า ตรวจซ้ำก่อนเดินทาง 3–7 วันและเช้าวันเที่ยว';
    return;
  }
  status.textContent = 'กำลังตรวจพยากรณ์สำหรับวันที่อยู่ในระยะล่วงหน้าสูงสุด 16 วัน…';
  const keys = [...new Set(eligible.map(card => card.dataset.weatherLocation))];
  let updated = 0;
  const dailyVariables = ['temperature_2m_min','temperature_2m_max','weather_code','precipitation_probability_max','snowfall_sum','wind_speed_10m_max','apparent_temperature_min'];
  async function loadForecast(key) {
    const loc = locations[key];
    const today = dateInZone(now, loc.tz);
    const cacheKey = `japan-trip-weather-v1-${key}-${today}`;
    let record;
    try {
      const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
      const age = now.getTime() - Date.parse(cached?.fetchedAt);
      if (cached?.data?.daily && age >= 0 && age < 4 * 3600000) record = cached;
    } catch (_) { /* Storage can be disabled; forecasts remain usable. */ }
    if (!record) {
      const params = new URLSearchParams({latitude:String(loc.lat),longitude:String(loc.lon),daily:dailyVariables.join(','),timezone:loc.tz,forecast_days:'16',temperature_unit:'celsius',wind_speed_unit:'kmh'});
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      let response;
      try {
        response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
        if (!response.ok) throw new Error('Weather service unavailable');
        const data = await response.json();
        if (!Array.isArray(data.daily?.time)) throw new Error('Weather dates unavailable');
        record = {fetchedAt:new Date().toISOString(),data};
      } finally { clearTimeout(timeout); }
      try { localStorage.setItem(cacheKey,JSON.stringify(record)); } catch (_) { /* No persistence required. */ }
    }
    const daily = record.data.daily;
    for (const card of eligible.filter(c => c.dataset.weatherLocation === key)) {
      const index = daily.time.indexOf(card.dataset.weatherDate);
      if (index < 0) continue;
      const low=numberAt(daily,'temperature_2m_min',index),high=numberAt(daily,'temperature_2m_max',index);
      if (low === null || high === null || low > high) continue;
      card.querySelector('.weather-low').textContent = low.toFixed(1);
      card.querySelector('.weather-high').textContent = high.toFixed(1);
      card.querySelector('.weather-kind').textContent = 'พยากรณ์';
      card.querySelector('.weather-condition').textContent = `${condition(numberAt(daily,'weather_code',index))} · ต่ำสุด / สูงสุด`;
      const precip=numberAt(daily,'precipitation_probability_max',index),snow=numberAt(daily,'snowfall_sum',index),wind=numberAt(daily,'wind_speed_10m_max',index),feels=numberAt(daily,'apparent_temperature_min',index);
      const details=[];
      if (precip !== null) details.push(`โอกาสฝน/หิมะ ${Math.round(precip)}%`);
      if (snow !== null && snow > 0) details.push(`หิมะใหม่ ${snow.toFixed(1)} ซม.`);
      if (wind !== null) details.push(`ลมสูงสุด ${Math.round(wind)} กม./ชม.`);
      if (feels !== null) details.push(`รู้สึกต่ำสุด ${feels.toFixed(1)}°C`);
      const fetchedLabel = new Intl.DateTimeFormat('th-TH',{timeZone:loc.tz,day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(record.fetchedAt));
      details.push(`ดึงข้อมูล ${fetchedLabel} ${loc.tz === 'Asia/Tokyo' ? 'JST' : 'ICT'}`);
      card.querySelector('.weather-detail').textContent=details.join(' · ');
      card.classList.add('is-forecast');
      const advice=[];
      if (low <= 0 || (feels !== null && feels <= 0)) advice.push('เพิ่มเบสเลเยอร์ หมวกและถุงมือ');
      if (wind !== null && wind >= 30) advice.push('ใช้ชั้นนอกกันลมและลดช่วงยืนรับลม');
      if (snow !== null && snow > 0) advice.push('เตรียมบูตและถุงมือกันน้ำ ระวังพื้นลื่น');
      else if (precip !== null && precip >= 50) advice.push('เตรียมเสื้อกันฝนหรือร่มพับ');
      const rowAdvice=card.closest('tr').querySelector('.weather-live-advice');
      if (advice.length) { rowAdvice.textContent += `${rowAdvice.textContent ? ' · ' : 'ตามพยากรณ์: '}${loc.name}: ${advice.join(' · ')}`; rowAdvice.hidden=false; }
      updated++;
    }
  }
  Promise.allSettled(keys.map(loadForecast)).then(() => {
    status.textContent = updated
      ? `แสดงพยากรณ์จริงแล้ว ${updated} จุด/วัน · ข้อมูลจาก Open-Meteo เมื่อเปิดหน้า (แคชไม่เกิน 4 ชั่วโมง) วันที่ยังไม่พร้อมจะแสดงว่ารอพยากรณ์ ควรตรวจซ้ำก่อนออกเดินทาง`
      : 'ยังดึงพยากรณ์ของวันเดินทางไม่ได้ · ข้อมูลยังไม่พร้อม ลองเปิดหน้าอีกครั้งภายหลัง หรือดูพยากรณ์ JMA จากลิงก์ด้านล่าง';
  });
})();
