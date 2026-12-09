
/* ==========================================
   DENGUE PORTAL - SPRAYING ADMIN
   จัดการตารางพ่นสารเคมีกำจัดยุง
   รองรับ 50 เขต กรุงเทพมหานคร
========================================== */

const API_URL = "http://localhost:5000/api/spraying";

const $ = (id) => document.getElementById(id);

let records = [];

const statusNames = {
  scheduled: "รอดำเนินการ",
  completed: "ดำเนินการแล้ว",
  cancelled: "ยกเลิก"
};

/* ==========================================
   วันที่และเวลา
========================================== */

function dateLabel(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString("th-TH", {
    timeZone: "Asia/Bangkok",
    dateStyle: "medium",
    timeStyle: "short"
  });
}

function localInput(iso) {
  if (!iso) return "";

  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) return "";

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(date);

  const p = Object.fromEntries(
    parts.map((x) => [x.type, x.value])
  );

  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

function bangkokISO(value) {
  if (!value) {
    throw new Error("กรุณาเลือกวันที่และเวลา");
  }

  const date = new Date(`${value}:00+07:00`);

  if (Number.isNaN(date.getTime())) {
    throw new Error("รูปแบบวันที่ไม่ถูกต้อง");
  }

  return date.toISOString();
}

/* ==========================================
   แสดงข้อความ
========================================== */

function showMessage(text, isError = false) {
  const message = $("message");

  if (!message) return;

  message.textContent = text;
  message.style.color = isError
    ? "#dc2626"
    : "#16803c";
}

/* ==========================================
   ล้างแบบฟอร์ม
========================================== */

function clearForm() {
  $("form").reset();
  $("id").value = "";
  $("district").value = "";
  $("formTitle").textContent =
    "➕ เพิ่มกำหนดการพ่นสารเคมี";
}

/* ==========================================
   เพิ่มเซลล์ในตาราง
========================================== */

function addCell(tr, value) {
  const td = document.createElement("td");

  td.textContent = value ?? "-";

  tr.appendChild(td);

  return td;
}

/* ==========================================
   โหลดข้อมูลจาก Backend
========================================== */

async function load() {
  const rows = $("rows");

  try {
    rows.replaceChildren();

    const loadingRow = document.createElement("tr");
    const loadingCell = addCell(
      loadingRow,
      "กำลังโหลดข้อมูล..."
    );

    loadingCell.colSpan = 5;
    rows.appendChild(loadingRow);

    const response = await fetch(API_URL, {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json"
      }
    });

    if (!response.ok) {
      throw new Error(
        `Backend ตอบกลับ HTTP ${response.status}`
      );
    }

    const json = await response.json();

    if (!json.success) {
      throw new Error(
        json.message || "โหลดข้อมูลไม่สำเร็จ"
      );
    }

    records = Array.isArray(json.data)
      ? json.data
      : [];

    rows.replaceChildren();

    if (records.length === 0) {
      const tr = document.createElement("tr");
      const td = addCell(
        tr,
        "ยังไม่มีข้อมูลกำหนดการพ่นสารเคมี"
      );

      td.colSpan = 5;
      rows.appendChild(tr);
      return;
    }

    records.sort((a, b) =>
      new Date(a.scheduledAt) -
      new Date(b.scheduledAt)
    );

    for (const item of records) {
      const tr = document.createElement("tr");

      const districtName =
        normalizeDistrict(item.district);

      addCell(
        tr,
        districtName
          ? `เขต${districtName}`
          : "-"
      );

      addCell(tr, item.location);

      addCell(
        tr,
        dateLabel(item.scheduledAt)
      );

      addCell(
        tr,
        statusNames[item.status] ||
        item.status ||
        "-"
      );

      const actions = addCell(tr, "");

      /* ปุ่มแก้ไข */
      const edit = document.createElement("button");
      edit.type = "button";
      edit.textContent = "✏️ แก้ไข";

      edit.onclick = () => {
        $("id").value = item.id;

        const selectedDistrict =
          normalizeDistrict(item.district);

        $("district").value =
          BANGKOK_DISTRICTS.includes(selectedDistrict)
            ? selectedDistrict
            : "";

        $("location").value =
          item.location || "";

        $("scheduledAt").value =
          localInput(item.scheduledAt);

        $("status").value =
          item.status || "scheduled";

        $("notes").value =
          item.notes || "";

        $("formTitle").textContent =
          `✏️ แก้ไขกำหนดการ #${item.id}`;

        window.scrollTo({
          top: 0,
          behavior: "smooth"
        });
      };

      /* ปุ่มลบ */
      const del = document.createElement("button");
      del.type = "button";
      del.textContent = "🗑️ ลบ";
      del.className = "danger";

      del.onclick = () => remove(item.id);

      actions.append(
        edit,
        document.createTextNode(" "),
        del
      );

      rows.appendChild(tr);
    }

  } catch (error) {
    console.error("Load spraying error:", error);

    rows.replaceChildren();

    const tr = document.createElement("tr");
    const td = addCell(
      tr,
      "ไม่สามารถโหลดข้อมูลจาก Backend ได้"
    );

    td.colSpan = 5;
    rows.appendChild(tr);

    showMessage(error.message, true);
  }
}

/* ==========================================
   ส่งคำขอไป Backend
========================================== */

async function apiRequest(url, method, body) {
  const key = $("key").value.trim();

  if (!key) {
    throw new Error("กรุณากรอก Admin API Key");
  }

  const response = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      "x-admin-key": key
    },
    body: body
      ? JSON.stringify(body)
      : undefined,
    cache: "no-store"
  });

  const json = await response.json();

  if (!response.ok || !json.success) {
    throw new Error(
      json.message || "ดำเนินการไม่สำเร็จ"
    );
  }

  return json;
}

/* ==========================================
   บันทึกข้อมูล
========================================== */

async function save(event) {
  event.preventDefault();

  const saveBtn = $("saveBtn");

  try {
    const id = $("id").value;

    const districtName =
      normalizeDistrict($("district").value);

    if (!BANGKOK_DISTRICTS.includes(districtName)) {
      throw new Error(
        "กรุณาเลือกเขตในกรุงเทพมหานคร"
      );
    }

    const payload = {
      district: districtName,
      location: $("location").value.trim(),
      scheduledAt: bangkokISO(
        $("scheduledAt").value
      ),
      status: $("status").value,
      notes: $("notes").value.trim()
    };

    if (!payload.location) {
      throw new Error("กรุณากรอกสถานที่");
    }

    saveBtn.disabled = true;
    saveBtn.textContent = "กำลังบันทึก...";

    const url = id
      ? `${API_URL}/${encodeURIComponent(id)}`
      : API_URL;

    const method = id ? "PUT" : "POST";

    await apiRequest(url, method, payload);

    showMessage("บันทึกข้อมูลสำเร็จ");

    clearForm();
    await load();

  } catch (error) {
    console.error("Save error:", error);
    showMessage(error.message, true);

  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = "💾 บันทึกข้อมูล";
  }
}

/* ==========================================
   ลบข้อมูล
========================================== */

async function remove(id) {
  if (!confirm("ยืนยันการลบรายการนี้?")) {
    return;
  }

  try {
    await apiRequest(
      `${API_URL}/${encodeURIComponent(id)}`,
      "DELETE"
    );

    showMessage("ลบข้อมูลสำเร็จ");

    await load();

  } catch (error) {
    console.error("Delete error:", error);
    showMessage(error.message, true);
  }
}

/* ==========================================
   เริ่มต้นระบบ Admin
========================================== */

function initializeAdmin() {
  // โหลดรายชื่อ 50 เขต
  populateDistrictSelect("district", false);

  // บันทึกข้อมูล
  $("form").addEventListener("submit", save);

  // ล้างแบบฟอร์ม
  $("clear").addEventListener("click", clearForm);

  // โหลดข้อมูลใหม่
  $("reload").addEventListener("click", load);

  // โหลดรายการจาก Backend
  load();
}

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initializeAdmin
  );
} else {
  initializeAdmin();
}
