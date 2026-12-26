const $ = (selector) => document.querySelector(selector);
const page = document.body.dataset.page;
let currentUser = null;

const isAdmin = () => Boolean(currentUser && currentUser.role === 'admin');

const safeNext = () => {
  const next = queryParam('next') || 'index.html';
  return (
    ['index.html', 'my-posts.html', 'account.html'].includes(next) ||
    /^post-form\.html(?:\?type=(?:lost|found)|\?id=[\w-]+)?$/.test(next) ||
    /^post\.html\?id=[\w-]+$/.test(next)
  )
    ? next
    : 'index.html';
};

function maskContact(contact) {
  const value = String(contact || '').trim();
  const email = value.match(/^([^@\s]+)@(\S+)$/);
  if (email) return `${email[1].slice(0, 2)}***@${email[2]}`;
  const digits = value.replace(/\D/g, '');
  if (digits.length >= 8) return `${digits.slice(0, 4)}***${digits.slice(-3)}`;
  return value.length > 3 ? `${value.slice(0, 3)}***` : '***';
}

function renderContact(post) {
  if (currentUser) {
    if (!post.contact) return 'Chưa cập nhật';
    const phone = String(post.contact || '').replace(/[^\d+]/g, '');
    return /^\+?\d{8,15}$/.test(phone)
      ? `<a class="contact-link" href="tel:${phone}">${escapeHTML(post.contact)}</a>`
      : escapeHTML(post.contact);
  }
  const next = encodeURIComponent(`post.html?id=${post.id}`);
  return `<a class="contact-login" href="login.html?next=${next}">Đăng nhập để xem</a>`;
}

function renderLayout() {
  const header = $('#site-header');
  if (header) {
    const actions = $('#nav-actions');
    const accountControl = currentUser
      ? `<div class="account-menu"><button type="button" class="account-trigger" id="account-trigger" aria-expanded="false" aria-controls="account-dropdown"><svg class="person-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="8" r="3.5" stroke="currentColor" stroke-width="1.8"/><path d="M4.8 20c.6-3.6 3.2-5.5 7.2-5.5s6.6 1.9 7.2 5.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span class="account-name">${escapeHTML(currentUser.name)}</span><span class="chevron" aria-hidden="true">▼</span></button><div class="account-dropdown" id="account-dropdown" hidden><a href="account.html">Thông tin tài khoản</a><a href="my-posts.html">${isAdmin() ? 'Quản lý bài đăng' : 'Bài đăng của tôi'}</a><button type="button" class="logout-item" id="logout-button">Đăng xuất</button></div></div>`
      : `<a class="button nav-post-button" href="login.html">Đăng nhập</a><a class="header-link" href="register.html">Đăng ký</a>`;
    actions.innerHTML = accountControl;
    const lostLink = $('#report-lost');
    const foundLink = $('#report-found');
    if (currentUser && lostLink && foundLink) {
      lostLink.href = 'post-form.html?type=lost';
      foundLink.href = 'post-form.html?type=found';
    }
    const q = $('#search-query');
    const date = $('#search-date');
    const datePicker = $('#search-date-native');
    q.value = queryParam('q') || '';
    date.value = queryParam('date') ? displayDate(queryParam('date')) : '';
    datePicker.value = queryParam('date') || '';
    date.addEventListener('input', () => {
      date.setCustomValidity('');
      datePicker.value = parseFormDate(date.value) || '';
    });
    datePicker.addEventListener('change', () => {
      date.value = datePicker.value ? displayDate(datePicker.value) : '';
      date.setCustomValidity('');
    });
    const searchForm = $('#search-form');
    searchForm.noValidate = true;
    searchForm.addEventListener('submit', (event) => {
      event.preventDefault();
      goSearch(q.value, date.value);
    });
    q.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.isComposing) {
        event.preventDefault();
        goSearch(q.value, date.value);
      }
    });
    $('#date-toggle').addEventListener('click', () => {
      const pop = $('#date-popover');
      const show = pop.hidden;
      pop.hidden = !show;
      $('#date-toggle').setAttribute('aria-expanded', String(show));
      if (show) date.focus();
    });
    $('.apply-date').addEventListener('click', () => goSearch(q.value, date.value));
    $('#clear-date').addEventListener('click', () => {
      date.value = '';
      datePicker.value = '';
      goSearch(q.value, '');
    });
    if (currentUser) {
      const trigger = $('#account-trigger');
      const menu = $('#account-dropdown');
      trigger.addEventListener('click', () => {
        const open = menu.hidden;
        menu.hidden = !open;
        trigger.setAttribute('aria-expanded', String(open));
      });
      $('#logout-button').addEventListener('click', async () => {
        if (!confirm('Bạn có chắc muốn đăng xuất khỏi ReFind?')) return;
        try {
          await signOut();
        } catch (error) {
          alert(`Không thể đăng xuất: ${error.message}`);
        }
      });
      document.addEventListener('click', (event) => {
        if (!event.target.closest('.account-menu')) {
          menu.hidden = true;
          trigger.setAttribute('aria-expanded', 'false');
        }
      });
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
          menu.hidden = true;
          trigger.setAttribute('aria-expanded', 'false');
        }
      });
    }
  }
  renderFooter();
}

function renderFooter() {
  const footer = $('#site-footer');
  if (!footer) return;
  footer.className = 'site-footer';
  const postLink = (type) =>
    currentUser ? `post-form.html?type=${type}` : `login.html?next=${encodeURIComponent(`post-form.html?type=${type}`)}`;
  const accountLinks = currentUser
    ? `<li><a href="my-posts.html">${isAdmin() ? 'Quản lý bài đăng' : 'Bài đăng của tôi'}</a></li><li><a href="account.html">Thông tin tài khoản</a></li>`
    : `<li><a href="login.html">Đăng nhập</a></li><li><a href="register.html">Đăng ký tài khoản</a></li>`;
  footer.innerHTML = `<div class="footer-inner">
    <div class="footer-brand">
      <a class="footer-logo" href="index.html" aria-label="ReFind, trang chủ"><img src="../assets/logo.png" alt=""><span>ReFind</span></a>
      <p>Website đăng tin và tra cứu đồ thất lạc dành cho sinh viên Trường Đại học Trà Vinh. Mất đồ hay nhặt được đồ, hãy đăng tin để đồ sớm về đúng chủ.</p>
    </div>
    <nav class="footer-col" aria-label="Khám phá">
      <h2>Khám phá</h2>
      <ul><li><a href="index.html">Trang chủ</a></li><li><a href="posts.html">Tất cả bài đăng</a></li><li><a href="posts.html?type=lost">Đồ thất lạc</a></li><li><a href="posts.html?type=found">Đồ nhặt được</a></li><li><a href="about.html">Giới thiệu & Hướng dẫn</a></li></ul>
    </nav>
    <nav class="footer-col" aria-label="Đăng tin và tài khoản">
      <h2>Đăng tin</h2>
      <ul><li><a href="${postLink('lost')}">Báo mất đồ</a></li><li><a href="${postLink('found')}">Báo nhặt được đồ</a></li>${accountLinks}</ul>
    </nav>
    <div class="footer-col footer-tips">
      <h2>Lưu ý khi nhận đồ</h2>
      <ul><li>Hẹn gặp ở nơi công cộng trong trường.</li><li>Hỏi đặc điểm riêng của món đồ để xác minh chủ.</li><li>Cập nhật trạng thái tin sau khi đã trả đồ.</li></ul>
    </div>
  </div>
  <div class="footer-bottom">
    <p>© ${new Date().getFullYear()} ReFind · Đồ án cơ sở ngành – Lớp DA24TTC, Khoa Công nghệ Thông tin, Trường Đại học Trà Vinh</p>
    <p>Thực hiện: Nguyễn Khánh Hòa · GVHD: ThS. Dương Ngọc Vân Khanh</p>
  </div>`;
}

function goSearch(q, date) {
  const dateInput = $('#search-date');
  const normalizedDate = date ? parseFormDate(date) : '';
  if (date && !normalizedDate) {
    dateInput.setCustomValidity('Ngày cần đúng định dạng dd/mm/yyyy và là ngày hợp lệ.');
    dateInput.reportValidity();
    return;
  }
  const target = new URL('posts.html', document.baseURI);
  if (q.trim()) target.searchParams.set('q', q.trim());
  if (normalizedDate) target.searchParams.set('date', normalizedDate);
  location.href = target.href;
}

function renderPostCard(post, mine = false) {
  const image = post.image
    ? `<img class="post-image-file" src="${escapeHTML(post.image)}" alt="Ảnh ${escapeHTML(post.title)}" loading="lazy">`
    : '';
  return `<article class="post-card"><a class="post-card-link" href="post.html?id=${encodeURIComponent(post.id)}"><div class="post-image">${image || '<span aria-hidden="true">' + (post.type === 'found' ? '🎒' : '🔍') + '</span>'}<div class="post-badges"><span class="tag tag-type">${typeLabel(post.type)}</span><span class="tag ${post.status === 'done' ? 'status-done' : 'status-open'}">${statusLabel(post)}</span></div></div><div class="post-content"><h3>${escapeHTML(post.title)}</h3><p class="post-description">${escapeHTML(post.description || 'Chưa có mô tả')}</p><p>${escapeHTML(post.place || 'Chưa cập nhật địa điểm')}</p><p>${displayDate(post.date)}</p></div></a>${mine ? `<div class="post-card-actions"><a class="button button-outline" href="post-form.html?id=${encodeURIComponent(post.id)}">Chỉnh sửa</a><button class="button button-danger delete-post" type="button" data-id="${escapeHTML(post.id)}">Xóa tin</button></div>` : ''}</article>`;
}

async function bindFilters() {
  const grid = $('#post-grid');
  if (!grid) return;
  const isHome = page === 'home';
  if (isHome && (queryParam('q') || queryParam('date'))) {
    location.replace(new URL(`posts.html${location.search}`, document.baseURI).href);
    return;
  }
  const isMine = page === 'my-posts';
  if (isMine && !currentUser) {
    location.replace('login.html?next=my-posts.html');
    return;
  }
  let filter = isHome ? 'recent' : 'all';
  let categoryFilter = 'all';
  const categoryChips = $('#category-chips');
  if (categoryChips) {
    const choices = [{ id: 'all', label: 'Tất cả loại đồ' }, ...ITEM_CATEGORIES];
    categoryChips.innerHTML = choices.map(({ id, label }) =>
      `<button class="chip${id === 'all' ? ' is-active' : ''}" type="button" data-category="${id}" aria-pressed="${id === 'all'}">${escapeHTML(label)}</button>`
    ).join('');
    categoryChips.querySelectorAll('[data-category]').forEach((button) => {
      button.addEventListener('click', () => {
        categoryFilter = button.dataset.category;
        categoryChips.querySelectorAll('[data-category]').forEach((item) => {
          const active = item === button;
          item.classList.toggle('is-active', active);
          item.setAttribute('aria-pressed', String(active));
        });
        draw();
      });
    });
  }
  const typeParam = queryParam('type');
  if (page === 'posts' && (typeParam === 'lost' || typeParam === 'found')) {
    filter = typeParam;
    document.querySelectorAll('[data-filter]').forEach((item) => item.classList.toggle('is-active', item.dataset.filter === typeParam));
  }
  const searchTerm = (queryParam('q') || '').trim();
  const q = normalizeItemText(searchTerm);
  const date = queryParam('date') || '';

  if (isMine && isAdmin()) {
    const heading = document.querySelector('.my-posts-bar h1');
    if (heading) heading.textContent = 'Quản lý bài đăng';
  }

  grid.innerHTML = '<div class="empty-state">Đang tải bài đăng…</div>';
  let visible = [];
  try {
    visible = await fetchPosts(isMine && !isAdmin() ? { ownerId: currentUser.id } : {});
  } catch (error) {
    grid.innerHTML = `<div class="empty-state">Không thể tải bài đăng. Vui lòng thử lại sau.</div>`;
    console.error(error);
    return;
  }

  document.querySelectorAll('[data-filter]').forEach((button) =>
    button.addEventListener('click', () => {
      filter = button.dataset.filter;
      document.querySelectorAll('[data-filter]').forEach((item) => item.classList.toggle('is-active', item === button));
      draw();
    })
  );

  function draw() {
    const cutoff = Date.now() - 7 * 86400000;
    const filtered = visible
      .filter((post) => {
        const haystack = normalizeItemText([post.title, post.description, post.place].join(' '));
        return (
          (filter === 'all' || filter === 'recent' ? true : post.type === filter) &&
          (categoryFilter === 'all' || post.itemCategory === categoryFilter) &&
          (!q || haystack.includes(q)) &&
          (!date || post.date === date) &&
          (isHome || filter !== 'recent' || Number(post.created) >= cutoff)
        );
      })
      .sort((a, b) => Number(b.created) - Number(a.created));
    const found = isHome ? filtered.slice(0, 3) : filtered;
    const title = $('#listing-title');
    const count = $('#result-count');
    if (title && (q || date)) {
      const terms = [searchTerm, date ? displayDate(date) : ''].filter(Boolean);
      title.textContent = `Tìm kiếm: ${terms.join(' · ')}`;
    } else if (title && isHome) title.textContent = 'Bài đăng mới nhất';
    else if (title && isMine) title.textContent = 'Bài đăng của bạn';
    else if (title)
      title.textContent = { all: 'Tất cả bài đăng', found: 'Đồ nhặt được', lost: 'Đồ thất lạc', recent: 'Mới nhất' }[filter];
    if (count) count.textContent = `${found.length} bài đăng`;
    grid.innerHTML = found.length
      ? found.map((post) => renderPostCard(post, isMine)).join('')
      : '<div class="empty-state">Không tìm thấy bài đăng nào</div>';
    grid.querySelectorAll('.delete-post').forEach((button) =>
      button.addEventListener('click', async () => {
        if (!confirm('Bạn có chắc muốn xóa bài đăng này? Hành động này không thể hoàn tác.')) return;
        const postId = button.dataset.id;
        const target = visible.find((post) => post.id === postId);
        button.disabled = true;
        button.textContent = 'Đang xóa…';
        try {
          await deletePostById(postId, target?.image || '');
          visible = visible.filter((post) => post.id !== postId);
          draw();
        } catch (error) {
          alert(`Không thể xóa bài đăng: ${error.message}`);
          button.disabled = false;
          button.textContent = 'Xóa tin';
        }
      })
    );
  }
  draw();
}

function keepNextOnSwitch() {
  const link = $('#switch-link');
  const next = queryParam('next');
  if (link && next) link.href = `${link.getAttribute('href')}?next=${encodeURIComponent(next)}`;
}

function bindLogin() {
  if (currentUser) {
    location.replace('index.html');
    return;
  }
  keepNextOnSwitch();
  const form = $('#login-form');
  const submitButton = form.querySelector('button[type="submit"]');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const identity = $('#identity').value.trim();
    const password = $('#password').value;
    const message = $('#form-message');
    message.className = 'form-message';
    message.textContent = '';
    submitButton.disabled = true;
    submitButton.textContent = 'Đang đăng nhập…';
    try {
      await signInUser(identity, password);
      location.href = safeNext();
    } catch (error) {
      message.textContent = error.message;
      submitButton.disabled = false;
      submitButton.textContent = 'Đăng nhập';
    }
  });
}

function bindRegister() {
  if (currentUser) {
    location.replace('index.html');
    return;
  }
  keepNextOnSwitch();
  const form = $('#register-form');
  const submitButton = form.querySelector('button[type="submit"]');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = $('#name').value.trim();
    const username = $('#username').value.trim().toLowerCase();
    const email = $('#email').value.trim().toLowerCase();
    const password = $('#password').value;
    const message = $('#form-message');
    message.className = 'form-message';
    message.textContent = '';
    if (!name) {
      message.textContent = 'Vui lòng nhập họ tên.';
      return;
    }
    if (!/^[a-z0-9_.-]{3,24}$/.test(username)) {
      message.textContent = 'Tên đăng nhập cần có 3–24 ký tự hợp lệ.';
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      message.textContent = 'Email chưa đúng định dạng.';
      return;
    }
    if (password.length < 6) {
      message.textContent = 'Mật khẩu cần có ít nhất 6 ký tự.';
      return;
    }
    if (password !== $('#password-confirm').value) {
      message.textContent = 'Mật khẩu nhập lại chưa khớp.';
      return;
    }
    submitButton.disabled = true;
    submitButton.textContent = 'Đang tạo tài khoản…';
    try {
      const result = await signUpUser({ name, username, email, password });
      if (result.session) {
        location.href = safeNext();
        return;
      }
      message.className = 'form-message success';
      message.textContent = 'Đã tạo tài khoản. Vui lòng kiểm tra email để xác nhận trước khi đăng nhập.';
      submitButton.disabled = false;
      submitButton.textContent = 'Tạo tài khoản';
    } catch (error) {
      message.textContent = error.message;
      submitButton.disabled = false;
      submitButton.textContent = 'Tạo tài khoản';
    }
  });
}

function bindAccount() {
  if (!currentUser) {
    location.replace('login.html?next=account.html');
    return;
  }
  $('#name').value = currentUser.name;
  $('#username').value = currentUser.username || '';
  $('#email').value = currentUser.email || '';
  const form = $('#account-form');
  const submitButton = form.querySelector('button[type="submit"]');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = $('#name').value.trim();
    const username = $('#username').value.trim().toLowerCase();
    const email = $('#email').value.trim().toLowerCase();
    const password = $('#password').value;
    const message = $('#form-message');
    message.className = 'form-message';
    message.textContent = '';
    if (!name) {
      message.textContent = 'Vui lòng nhập họ tên.';
      return;
    }
    if (!/^[a-z0-9_.-]{3,24}$/.test(username)) {
      message.textContent = 'Tên đăng nhập cần có 3–24 ký tự hợp lệ.';
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      message.textContent = 'Email chưa đúng định dạng.';
      return;
    }
    if (password && password.length < 6) {
      message.textContent = 'Mật khẩu mới cần có ít nhất 6 ký tự.';
      return;
    }
    submitButton.disabled = true;
    submitButton.textContent = 'Đang lưu…';
    try {
      await updateProfile({ id: currentUser.id, name, username, email, password });
      currentUser = { ...currentUser, name, username, email };
      message.className = 'form-message success';
      message.textContent = 'Đã lưu thông tin tài khoản.';
      $('#password').value = '';
      const label = $('.account-name');
      if (label) label.textContent = name;
    } catch (error) {
      message.textContent = error.message;
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = 'Lưu thông tin';
    }
  });
}

function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không đọc được ảnh.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('Tệp ảnh không hợp lệ.'));
      image.onload = () => {
        const scale = Math.min(1, 1200 / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Không xử lý được ảnh.'));
              return;
            }
            resolve({ blob, previewUrl: URL.createObjectURL(blob) });
          },
          'image/jpeg',
          0.78
        );
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

const TVU_CAMPUS_CENTER = [9.922, 106.347];
function validCoordinates(latitude, longitude) {
  return (
    latitude !== null &&
    latitude !== undefined &&
    latitude !== '' &&
    longitude !== null &&
    longitude !== undefined &&
    longitude !== '' &&
    Number.isFinite(Number(latitude)) &&
    Number.isFinite(Number(longitude)) &&
    Math.abs(Number(latitude)) <= 90 &&
    Math.abs(Number(longitude)) <= 180
  );
}

function createLocationMap({ container, latitude, longitude, latitudeInput, longitudeInput, feedback, readOnly = false }) {
  if (!window.L) {
    if (feedback) feedback.textContent = 'Không tải được thư viện bản đồ. Bạn vẫn có thể nhập địa điểm bằng chữ.';
    return null;
  }
  const hasSavedLocation = validCoordinates(latitude, longitude);
  const initialCenter = hasSavedLocation ? [Number(latitude), Number(longitude)] : TVU_CAMPUS_CENTER;
  const map = L.map(container, { scrollWheelZoom: false }).setView(initialCenter, hasSavedLocation ? 18 : 17);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  let marker = null;
  let chosenCoordinates = hasSavedLocation ? { latitude: Number(latitude), longitude: Number(longitude) } : null;
  const showCoordinates = () => {
    if (feedback) {
      feedback.textContent = chosenCoordinates
        ? `Đã ghim vị trí: ${chosenCoordinates.latitude.toFixed(6)}, ${chosenCoordinates.longitude.toFixed(6)}`
        : 'Nhấn vào bản đồ để ghim vị trí.';
    }
  };
  const setMarker = (point, center = false) => {
    const latlng = Array.isArray(point) ? point : [point.lat, point.lng];
    chosenCoordinates = { latitude: Number(latlng[0]), longitude: Number(latlng[1]) };
    if (latitudeInput) latitudeInput.value = chosenCoordinates.latitude;
    if (longitudeInput) longitudeInput.value = chosenCoordinates.longitude;
    if (marker) marker.setLatLng(latlng);
    else if (!readOnly) {
      marker = L.marker(latlng, { draggable: true }).addTo(map);
      marker.on('dragend', () => setMarker(marker.getLatLng()));
    } else marker = L.marker(latlng).addTo(map);
    if (center) map.setView(latlng, 18);
    showCoordinates();
  };
  if (hasSavedLocation) setMarker(initialCenter);
  if (!readOnly) {
    map.on('click', (event) => setMarker(event.latlng));
    const locateButton = $('#use-current-location');
    if (locateButton) {
      locateButton.addEventListener('click', () => {
        if (!navigator.geolocation) {
          if (feedback) feedback.textContent = 'Trình duyệt này không hỗ trợ định vị.';
          return;
        }
        locateButton.disabled = true;
        if (feedback) feedback.textContent = 'Đang xác định vị trí…';
        navigator.geolocation.getCurrentPosition(
          (position) => {
            setMarker([position.coords.latitude, position.coords.longitude], true);
            locateButton.disabled = false;
          },
          (error) => {
            const message =
              error.code === 1
                ? 'Bạn chưa cho phép truy cập vị trí.'
                : error.code === 3
                  ? 'Không nhận được vị trí kịp thời.'
                  : 'Không xác định được vị trí thiết bị.';
            if (feedback) feedback.textContent = `${message} Bạn có thể nhấn trực tiếp lên bản đồ.`;
            locateButton.disabled = false;
          },
          { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
        );
      });
    }
  }
  showCoordinates();
  setTimeout(() => map.invalidateSize(), 0);
  return { map, getCoordinates: () => chosenCoordinates };
}

async function bindPostForm() {
  if (!currentUser) {
    location.replace(`login.html?next=${encodeURIComponent(location.pathname.split('/').pop() + location.search)}`);
    return;
  }
  const id = queryParam('id');
  const message = $('#form-message');
  const form = $('#post-form');
  const saveButton = $('#save-post');

  let existing = null;
  if (id) {
    try {
      existing = await fetchPostById(id, { includeContact: true });
    } catch (error) {
      form.innerHTML = `<h2>Không thể tải bài đăng</h2><p>${escapeHTML(error.message)}</p><a class="button back-button" href="my-posts.html">Quay lại bài đăng của tôi</a>`;
      return;
    }
  }

  if (id && (!existing || (existing.owner !== currentUser.id && !isAdmin()))) {
    form.innerHTML =
      '<h2>Không có quyền chỉnh sửa</h2><p>Chỉ người đăng tin hoặc quản trị viên được chỉnh sửa bài này.</p><a class="button back-button" href="my-posts.html">Quay lại bài đăng của tôi</a>';
    return;
  }

  let imageData = existing?.image || DEFAULT_POST_IMAGE;
  let selectedImageBlob = null;
  let previewObjectUrl = null;

  const itemCategoryInput = $('#post-item-category');
  ITEM_CATEGORIES.forEach(({ id, label }) => {
    itemCategoryInput.add(new Option(label, id));
  });
  itemCategoryInput.value = existing?.itemCategory || '';

  if (existing) {
    $('#post-form-title').textContent = 'Chỉnh sửa bài đăng';
    saveButton.textContent = 'Lưu thay đổi';
    $('#post-type').value = existing.type;
    $('#post-title').value = existing.title;
    $('#post-description').value = existing.description || '';
    $('#post-place').value = existing.place || '';
    $('#post-date').value = existing.date ? displayDate(existing.date) : '';
    $('#post-contact').value = existing.contact || '';
    $('#post-latitude').value = existing.latitude ?? '';
    $('#post-longitude').value = existing.longitude ?? '';
  } else {
    $('#post-date').value = displayDate(localDateInputValue());
    $('#post-type').value = queryParam('type') === 'lost' ? 'lost' : 'found';
  }

  const typeInput = $('#post-type');
  const typeOptions = [...document.querySelectorAll('.post-type-fieldset .post-type-option')];
  const syncTypeOptions = () => {
    typeOptions.forEach((option) => option.setAttribute('aria-pressed', String(option.dataset.type === typeInput.value)));
    const isLost = typeInput.value === 'lost';
    $('#post-title-label').textContent = isLost ? 'Tên đồ vật bị thất lạc' : 'Tên đồ vật nhặt được';
    $('#post-place-label').textContent = isLost ? 'Địa điểm bị thất lạc đồ' : 'Địa điểm đã nhặt được đồ';
    $('#post-date-label').textContent = isLost ? 'Ngày thất lạc' : 'Ngày nhặt được';
    $('#post-image-label').textContent = isLost ? 'Ảnh đồ vật bị thất lạc' : 'Ảnh đồ vật đã nhặt được';
    $('#location-hint').textContent = isLost
      ? 'Chọn vị trí gần nơi bị thất lạc. Vị trí ghim sẽ hiển thị cho người xem tin. Có thể bỏ qua mục này nếu bạn không biết vị trí thất lạc.'
      : 'Chọn vị trí gần nơi đã nhặt được. Vị trí ghim sẽ hiển thị cho người xem tin. Có thể bỏ qua mục này nếu bạn không nhớ vị trí nhặt được.';
  };
  syncTypeOptions();
  typeOptions.forEach((option) => {
    option.addEventListener('click', () => {
      typeInput.value = option.dataset.type;
      syncTypeOptions();
    });
  });

  const mapFeedback = $('#map-feedback');
  const locationMap = createLocationMap({
    container: $('#post-location-map'),
    latitude: existing?.latitude,
    longitude: existing?.longitude,
    latitudeInput: $('#post-latitude'),
    longitudeInput: $('#post-longitude'),
    feedback: mapFeedback,
  });

  const preview = $('#image-preview');
  const showImage = (src) => {
    preview.innerHTML = src ? `<img src="${escapeHTML(src)}" alt="Xem trước ảnh bài đăng">` : '';
  };
  showImage(imageData);

  $('#post-image').addEventListener('change', async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      const processed = await readImage(file);
      if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
      selectedImageBlob = processed.blob;
      previewObjectUrl = processed.previewUrl;
      showImage(previewObjectUrl);
      message.textContent = '';
    } catch (error) {
      message.textContent = error.message;
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const title = $('#post-title').value.trim();
    const contact = $('#post-contact').value.trim();
    message.className = 'form-message';
    message.textContent = '';
    if (!title || !contact) {
      message.textContent = 'Vui lòng nhập tên đồ vật và thông tin liên hệ.';
      return;
    }
    const dateInput = $('#post-date').value.trim();
    const date = parseFormDate(dateInput);
    if (dateInput && !date) {
      message.textContent = 'Ngày cần đúng định dạng dd/mm/yyyy và là ngày hợp lệ.';
      return;
    }
    const coordinates = locationMap?.getCoordinates() ||
      (validCoordinates(existing?.latitude, existing?.longitude)
        ? { latitude: Number(existing.latitude), longitude: Number(existing.longitude) }
        : null);

    saveButton.disabled = true;
    saveButton.textContent = 'Đang lưu…';
    try {
      let finalImageUrl = imageData;
      let uploadedNewImage = false;
      if (selectedImageBlob) {
        finalImageUrl = await uploadPostImage(selectedImageBlob, currentUser.id);
        uploadedNewImage = true;
      }

      const data = {
        type: $('#post-type').value,
        itemCategory: itemCategoryInput.value,
        title,
        description: $('#post-description').value.trim(),
        place: $('#post-place').value.trim(),
        date: date || '',
        contact,
        image: finalImageUrl,
        latitude: coordinates?.latitude ?? null,
        longitude: coordinates?.longitude ?? null,
      };

      if (existing) {
        await updatePost(id, data);
        if (uploadedNewImage && existing.image && existing.image !== finalImageUrl) {
          await deletePostImageByUrl(existing.image);
        }
        location.href = `post.html?id=${encodeURIComponent(id)}`;
      } else {
        await createPost({ ...data, owner: currentUser.id, ownerName: currentUser.name });
        location.href = 'my-posts.html';
      }
    } catch (error) {
      message.textContent = error.message;
      saveButton.disabled = false;
      saveButton.textContent = existing ? 'Lưu thay đổi' : 'Đăng tin';
    }
  });
}

function localDateInputValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseFormDate(value) {
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const [, day, month, year] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  if (date.getFullYear() !== Number(year) || date.getMonth() !== Number(month) - 1 || date.getDate() !== Number(day)) {
    return null;
  }
  return `${year}-${month}-${day}`;
}

async function bindPostDetail() {
  const id = queryParam('id');
  const box = $('#post-detail');
  box.innerHTML = '<div class="empty-state">Đang tải bài đăng…</div>';
  let post = null;
  try {
    post = await fetchPostById(id, { includeContact: Boolean(currentUser) });
  } catch (error) {
    box.innerHTML = `<section class="not-found panel"><h1>Không thể tải bài đăng</h1><p>${escapeHTML(error.message)}</p><a class="button back-button" href="index.html">Về trang chủ</a></section>`;
    return;
  }
  if (!post) {
    box.innerHTML =
      '<section class="not-found panel"><h1>Không tìm thấy bài đăng</h1><p>Bài đăng có thể đã được xóa.</p><a class="button back-button" href="index.html">Về trang chủ</a></section>';
    return;
  }
  document.title = `${post.title} – ReFind`;
  const own = currentUser && currentUser.id === post.owner;
  const image = post.image
    ? `<img class="post-image-file" src="${escapeHTML(post.image)}" alt="Ảnh ${escapeHTML(post.title)}">`
    : '';
  const hasLocation = validCoordinates(post.latitude, post.longitude);
  const mapLink = hasLocation
    ? `<a class="map-open-link" href="https://www.openstreetmap.org/?mlat=${encodeURIComponent(post.latitude)}&mlon=${encodeURIComponent(post.longitude)}#map=18/${encodeURIComponent(post.latitude)}/${encodeURIComponent(post.longitude)}" target="_blank" rel="noopener">Mở vị trí trên OpenStreetMap</a>`
    : '';
  const canManage = Boolean(own || isAdmin());
  const statusControl = canManage
    ? `<div class="detail-status-control"><label for="post-status">Cập nhật trạng thái</label><select id="post-status"><option value="open">${post.type === 'found' ? 'Đang giữ' : 'Đang tìm'}</option><option value="done">${post.type === 'found' ? 'Đã trả lại' : 'Đã tìm thấy'}</option></select></div>`
    : `<span class="tag detail-status-static">${statusLabel(post)}</span>`;
  const management = canManage
    ? `<div class="detail-actions"><a class="button button-outline" href="post-form.html?id=${encodeURIComponent(post.id)}">Chỉnh sửa</a><button class="button button-danger" id="delete-detail-post" type="button">Xóa tin</button></div>`
    : '';
  box.innerHTML = `<div class="page-title-bar detail-page-bar"><a class="bar-back" href="posts.html">Quay lại</a><h1>${typeLabel(post.type)}</h1>${statusControl}</div><section class="detail-layout"><div class="detail-image">${image || '<span aria-hidden="true">' + (post.type === 'found' ? '🎒' : '🔍') + '</span>'}</div><div class="detail-copy panel"><h2>${escapeHTML(post.title)}</h2><p class="description">${escapeHTML(post.description || 'Chưa có mô tả.')}</p><div class="detail-facts"><p><strong>Địa điểm</strong><span>${escapeHTML(post.place || 'Chưa cập nhật')}</span></p><p><strong>Ngày xảy ra</strong><span>${displayDate(post.date)}</span></p><p><strong>Liên hệ</strong><span>${renderContact(post)}</span></p></div>${management}</div></section><section class="detail-map-section panel"><h2>Vị trí</h2><div id="detail-location-map" class="detail-location-map" aria-label="Bản đồ vị trí bài đăng"></div>${mapLink}</section>`;
  if (!hasLocation) box.querySelector('.detail-map-section')?.remove();
  if (hasLocation) createLocationMap({
    container: $('#detail-location-map'),
    latitude: post.latitude,
    longitude: post.longitude,
    feedback: null,
    readOnly: true,
  });
  if (canManage) {
    const status = $('#post-status');
    status.value = post.status;
    status.addEventListener('change', async () => {
      const previous = post.status;
      status.disabled = true;
      try {
        await updatePostStatus(id, status.value);
        post.status = status.value;
        location.reload();
      } catch (error) {
        alert(`Không thể cập nhật trạng thái: ${error.message}`);
        status.value = previous;
        status.disabled = false;
      }
    });
    const deleteButton = $('#delete-detail-post');
    deleteButton.addEventListener('click', async () => {
      if (!confirm('Bạn có chắc muốn xóa bài đăng này? Hành động này không thể hoàn tác.')) return;
      deleteButton.disabled = true;
      deleteButton.textContent = 'Đang xóa…';
      try {
        await deletePostById(id, post.image || '');
        location.href = 'my-posts.html';
      } catch (error) {
        alert(`Không thể xóa bài đăng: ${error.message}`);
        deleteButton.disabled = false;
        deleteButton.textContent = 'Xóa tin';
      }
    });
  }
}

async function init() {
  if (typeof sb === 'undefined' || !sb) {
    renderLayout();
    const notice = document.createElement('p');
    notice.className = 'service-notice';
    notice.setAttribute('role', 'alert');
    notice.textContent = 'Không tải được dịch vụ Supabase. Vui lòng kiểm tra kết nối mạng và tải lại trang.';
    document.querySelector('main')?.prepend(notice);
    return;
  }
  try {
    currentUser = await getCurrentUser();
  } catch (error) {
    console.error('Failed to load session:', error);
    currentUser = null;
  }

  renderLayout();

  if (page === 'home' || page === 'posts' || page === 'my-posts') await bindFilters();
  if (page === 'login') bindLogin();
  if (page === 'register') bindRegister();
  if (page === 'account') bindAccount();
  if (page === 'post-form') await bindPostForm();
  if (page === 'post') await bindPostDetail();
  if (page === 'about' && currentUser) {
    const link = $('#about-post-link');
    if (link) link.href = 'post-form.html';
  }
}

init();
