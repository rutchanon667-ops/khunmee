/**********************************************************
 * Khun Mee: เปลี่ยน/รีเซ็ตรหัสผ่านแอดมิน (AdminPassword.gs)
 *
 * 1) เปิดปุ่ม "เปลี่ยนรหัสผ่าน" ในหน้า admin.html (ใส่รหัสเดิม + รหัสใหม่)
 * 2) ลืมรหัสผ่าน: เจ้าของสคริปต์รีเซ็ตเองจากหน้า Apps Script
 *    - แก้ชื่อผู้ใช้ใน RESET_USERNAME ด้านล่าง (ค่าเริ่มต้น 'admin')
 *    - เลือกฟังก์ชัน resetAdminPassword แล้วกด Run
 *    - ดูรหัสผ่านชั่วคราวใน Execution log แล้วเข้าระบบ จากนั้นกด "เปลี่ยนรหัสผ่าน" ตั้งรหัสใหม่ทันที
 *
 * 3) เพิ่มแอดมินคนใหม่ (เข้าหน้า admin.html ได้)
 *    - ใส่ชื่อผู้ใช้ ชื่อ และอีเมลใน NEW_ADMIN ด้านล่าง
 *    - เลือกฟังก์ชัน addAdmin แล้วกด Run → ดูรหัสผ่านชั่วคราวใน Execution log แล้วส่งให้แอดมินคนนั้น
 *    - แอดมินคนใหม่เข้าระบบแล้วกด "เปลี่ยนรหัสผ่าน" ตั้งรหัสของตัวเอง
 *
 * ติดตั้ง
 *   1) Apps Script กด + → Script ตั้งชื่อ AdminPassword แล้ววางโค้ดทั้งไฟล์นี้ (ไว้ใต้ Code.gs)
 *   2) Deploy → Manage deployments → แก้ไข → Version: New version แล้วกด Deploy
 **********************************************************/

const RESET_USERNAME = 'admin';   // ชื่อผู้ใช้ที่จะรีเซ็ตรหัสผ่านด้วย resetAdminPassword

// แอดมินคนใหม่ที่จะเพิ่มด้วย addAdmin
const NEW_ADMIN = {
  username: '',      // ชื่อผู้ใช้สำหรับล็อกอิน ภาษาอังกฤษตัวเล็ก ขึ้นต้นด้วยตัวอักษร 3–30 ตัว เช่น 'mee' หรือ 'staff.nok'
  fullname: '',      // ชื่อที่แสดงในหน้าแอดมิน เช่น 'คุณนก'
  email: ''          // ไม่บังคับ ใส่แล้วจะได้สิทธิ์ดูโฟลเดอร์สลิปและใบเสร็จใน Google Drive ด้วย (ต้องเป็นบัญชี Google)
};

// ให้หน้า admin.html เรียกเปลี่ยนรหัสผ่านของตัวเองได้ (ตรวจ token และรหัสเดิมทุกครั้ง)
API_ACTIONS.changeMyPassword = changeMyPassword;

/** รันจากหน้า Apps Script เท่านั้น: ตั้งรหัสผ่านชั่วคราวให้ RESET_USERNAME และปลดล็อกการใส่รหัสผิด */
function resetAdminPassword() {
  if (typeof ownerOnly_ === 'function') ownerOnly_();
  const username = String(RESET_USERNAME || '').trim().toLowerCase();
  const tmp = Utilities.getUuid().replace(/-/g, '').slice(0, 12);
  withLock_(() => {
    const u = findUser_(x => x.username === username);
    if (!u) throw new Error('ไม่พบผู้ใช้ "' + username + '" ในแท็บ Users แก้ค่า RESET_USERNAME ให้ตรงกับคอลัมน์ username');
    setPassword_(u, tmp);
  });
  CacheService.getScriptCache().remove('fail_' + username);
  Logger.log('รีเซ็ตรหัสผ่านแล้ว\nชื่อผู้ใช้: ' + username + '\nรหัสผ่านชั่วคราว: ' + tmp +
    '\nเข้าระบบที่หน้า admin.html แล้วกด "เปลี่ยนรหัสผ่าน" ตั้งรหัสใหม่ทันที');
}

/** รันจากหน้า Apps Script เท่านั้น: เพิ่มแอดมินตาม NEW_ADMIN พร้อมรหัสผ่านชั่วคราว (ชื่อซ้ำ = ไม่เพิ่ม) */
function addAdmin() {
  if (typeof ownerOnly_ === 'function') ownerOnly_();
  const d = validateUser_({ username: NEW_ADMIN.username, fullname: NEW_ADMIN.fullname, email: NEW_ADMIN.email,
                            role: 'admin', status: 'active' }, true);
  if (!d.fullname) d.fullname = d.username;
  const tmp = Utilities.getUuid().replace(/-/g, '').slice(0, 12);
  withLock_(() => {
    if (findUser_(u => u.username === d.username)) {
      throw new Error('มีชื่อผู้ใช้ "' + d.username + '" อยู่แล้ว ถ้าลืมรหัส ให้ใส่ชื่อนี้ใน RESET_USERNAME แล้วรัน resetAdminPassword');
    }
    d.password = tmp;
    insertUser_(d);
  });
  Logger.log('เพิ่มแอดมินแล้ว\nชื่อผู้ใช้: ' + d.username + '\nรหัสผ่านชั่วคราว: ' + tmp +
    '\nส่งให้แอดมินคนนั้นเข้าระบบที่หน้า admin.html แล้วกด "เปลี่ยนรหัสผ่าน" ตั้งรหัสของตัวเอง' +
    '\nถ้าต้องการให้รับแจ้งเตือนการจองทาง LINE ด้วย ให้พิมพ์ "แอดมิน <รหัสลงทะเบียน>" ในแชท LINE OA');
}
