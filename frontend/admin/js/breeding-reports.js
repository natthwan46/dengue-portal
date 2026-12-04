const API_URL =
  'https://dengue-portal-api.onrender.com/api/breeding-reports';;

const reportBody =
  document.getElementById('breedingReportsBody');

const adminKeyInput =
  document.getElementById('adminKey');

const loading =
  document.getElementById('loading');

const message =
  document.getElementById('message');

const refreshButton =
  document.getElementById('refreshButton');


async function loadBreedingReports() {
  const adminKey = adminKeyInput.value.trim();

  if (!adminKey) {
    message.textContent = 'กรอก Admin API Key แล้วกดรีเฟรช';
    return;
  }

  loading.style.display = 'block';
  message.textContent = '';
  reportBody.replaceChildren();

  try {
    const response = await fetch(API_URL, {
      headers: {
        'x-admin-key': adminKey,
      },
      cache: 'no-store',
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || 'โหลดรายงานไม่สำเร็จ');
    }

    if (!result.reports.length) {
      message.textContent = 'ยังไม่มีรายงานแหล่งน้ำขัง';
      return;
    }

    result.reports.forEach((report) => {
      const row = document.createElement('tr');

      const dateCell = document.createElement('td');
      dateCell.textContent = report.createdAt
        ? new Date(report.createdAt).toLocaleString('th-TH')
        : '-';

      const typeCell = document.createElement('td');
      typeCell.textContent = report.sourceType || '-';

      const locationCell = document.createElement('td');
      if (report.latitude != null && report.longitude != null) {
        const mapLink = document.createElement('a');
        mapLink.href =
          `https://www.google.com/maps?q=${report.latitude},${report.longitude}`;
        mapLink.target = '_blank';
        mapLink.rel = 'noopener';
        mapLink.textContent =
          `${report.latitude}, ${report.longitude} · เปิดแผนที่`;
        locationCell.appendChild(mapLink);
      } else {
        locationCell.textContent = '-';
      }

      const photoCell = document.createElement('td');
      if (report.photoUrl) {
        const image = document.createElement('img');
        image.src = report.photoUrl;
        image.alt = 'ภาพแหล่งน้ำขัง';
        image.style.width = '90px';
        image.style.height = '70px';
        image.style.objectFit = 'cover';
        photoCell.appendChild(image);
      } else {
        photoCell.textContent = '-';
      }

      const statusCell = document.createElement('td');
      statusCell.textContent =
        report.status === 'pending'
          ? 'รอตรวจสอบ'
          : report.status || '-';

      row.append(dateCell, typeCell, locationCell, photoCell, statusCell);
      reportBody.appendChild(row);
    });
  } catch (error) {
    message.textContent = error.message;
  } finally {
    loading.style.display = 'none';
  }
}

refreshButton.addEventListener('click', loadBreedingReports);

adminKeyInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    loadBreedingReports();
  }
});