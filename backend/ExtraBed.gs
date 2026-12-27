/**********************************************************
 * Khun Mee: เตียงเสริม +1 ท่าน (คิดเพิ่มต่อคืน)
 *
 * หน้าจอง (booking.html) มีตัวเลือก "เตียงเสริม +1 ท่าน (200 บาท)" ในช่องจำนวนผู้เข้าพัก
 * ลูกค้าเลือกได้เกินความจุห้อง (capacity ในแท็บ Rooms) ได้ไม่เกิน EXTRA_BED_MAX ท่าน
 * ระบบบวกค่าเตียงเสริม EXTRA_BED_PRICE บาท × จำนวนเตียง × จำนวนคืน เข้าในยอดรวม
 * และจดในหมายเหตุของการจอง เช่น "เตียงเสริม +1 ท่าน (200.00 × 3 คืน = 600.00 บาท)"
 *
 * ติดตั้ง
 *   1) Apps Script กด + → Script ตั้งชื่อ ExtraBed แล้ววางโค้ดทั้งไฟล์นี้
 *      ไฟล์นี้ต้องอยู่ "ล่างสุด" ในรายการไฟล์ (ใต้ Code.gs และ Extras.gs)
 *      ไม่ต้องแก้ไฟล์เดิม
 *   2) Deploy → Manage deployments → แก้ไข → Version: New version แล้วกด Deploy
 **********************************************************/

const EXTRA_BED_PRICE = 200;   // ค่าเตียงเสริมต่อเตียงต่อคืน (บาท)
const EXTRA_BED_MAX = 1;       // เพิ่มได้สูงสุดกี่เตียงต่อการจอง

/* ตรวจการจอง: ยอมให้ผู้เข้าพักเกินความจุห้องได้ไม่เกิน EXTRA_BED_MAX และบวกค่าเตียงเสริม */
(function () {
  const orig = validateBooking_;
  validateBooking_ = function (data, excludeId, isAdmin) {
    data = data || {};
    const room = readRooms_().find(r => r.roomNo === String(data.roomNo || '').trim());
    const guests = Math.floor(Number(data.guests || 1));
    const beds = room && guests > room.capacity ? guests - room.capacity : 0;
    if (beds > EXTRA_BED_MAX) {
      throw new Error(roomLabel_(room.roomNo) + ' รับได้สูงสุด ' + room.capacity + ' คน และเพิ่มเตียงเสริมได้ ' + EXTRA_BED_MAX + ' เตียง');
    }
    const d = orig(beds ? Object.assign({}, data, { guests: room.capacity }) : data, excludeId, isAdmin);
    if (!beds) return d;
    const fee = EXTRA_BED_PRICE * beds * d.nights;
    d.guests = guests;
    d.totalPrice = (Number(d.totalPrice) || 0) + fee;
    const note = unsafe_(d.note);
    if (!/เตียงเสริม/.test(note)) {   // แอดมินแก้การจองซ้ำ ไม่ต้องจดซ้ำ
      d.note = safe_('เตียงเสริม +' + beds + ' ท่าน (' + money_(EXTRA_BED_PRICE) + ' × ' + d.nights + ' คืน = ' + money_(fee) + ' บาท)' +
        (note ? ' · ' + note : ''));
    }
    return d;
  };
})();

/* ค่าตั้งต้นของหน้าเว็บ: ส่งราคาเตียงเสริมให้หน้าจองแสดงตรงกับที่คิดจริง */
(function () {
  const orig = publicGetConfig;
  publicGetConfig = function () {
    const c = orig();
    c.extraBedPrice = EXTRA_BED_PRICE;
    c.extraBedMax = EXTRA_BED_MAX;
    return c;
  };
  if (API_ACTIONS.publicGetConfig) API_ACTIONS.publicGetConfig = publicGetConfig;
})();
