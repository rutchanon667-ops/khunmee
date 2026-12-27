/**********************************************************
 * Khun Mee: เปลี่ยน/รีเซ็ตรหัสผ่านแอดมิน (AdminPassword.gs)
 *
 * 1) เปิดปุ่ม "เปลี่ยนรหัสผ่าน" ในหน้า admin.html (ใส่รหัสเดิม + รหัสใหม่)
 * 2) ลืมรหัสผ่าน: เจ้าของสคริปต์รีเซ็ตเองจากหน้า Apps Script
 *    - แก้ชื่อผู้ใช้ใน RESET_USERNAME ด้านล่าง (ค่าเริ่มต้น 'admin')
 *    - เลือกฟังก์ชัน resetAdminPassword แล้วกด Run
 *    - ดูรหัสผ่านชั่วคราวใน Execution log แล้วเข้าระบบ จากนั้นกด "เปลี่ยนรหัสผ่าน" ตั้งรหัสใหม่ทันที
 *
 * ติดตั้ง
 *   1) Apps Script กด + → Script ตั้งชื่อ AdminPassword แล้ววางโค้ดทั้งไฟล์นี้ (ไว้ใต้ Code.gs)
 *   2) Deploy → Manage deployments → แก้ไข → Version: New version แล้วกด Deploy
 **********************************************************/

const RESET_USERNAME = 'admin';   // ชื่อผู้ใช้ที่จะรีเซ็ตรหัสผ่านด้วย resetAdminPassword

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
