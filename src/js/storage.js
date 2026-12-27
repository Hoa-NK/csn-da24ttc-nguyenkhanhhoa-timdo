/* ReFind Supabase data & auth helpers. */
const DEFAULT_POST_IMAGE = '../assets/default-post.png';
const POST_IMAGES_BUCKET = 'post-images';

const ITEM_CATEGORIES = [
  { id: 'personal', label: 'Vật dụng cá nhân', keywords: ['vi tien', 'bop tien', 'vi da', 'bop da', 'balo', 'ba lo', 'kinh', 'mat kinh', 'luoc'] },
  { id: 'electronics', label: 'Thiết bị điện tử', keywords: ['dien thoai', 'iphone', 'samsung', 'tai nghe', 'earbuds', 'airpods', 'chuot', 'laptop', 'may tinh xach tay', 'macbook', 'sac', 'cap sac', 'cu sac'] },
  { id: 'study', label: 'Đồ dùng học tập', keywords: ['sach', 'giao trinh', 'vo', 'tap vo', 'but', 'but chi', 'but bi', 'thuoc', 'hop but', 'com pa', 'compa', 'may tinh cam tay', 'may tinh casio', 'casio', 'balo hoc tap'] },
  { id: 'cards', label: 'Thẻ', keywords: ['the giu xe', 'the gui xe', 've xe', 'the sinh vien', 'the sv', 'the'] },
  { id: 'other', label: 'Đồ vật khác', keywords: [] },
];

const LEGACY_ITEM_CATEGORIES = {
  parking_card: 'cards', student_card: 'cards',
  phone: 'electronics', headphones: 'electronics', mouse: 'electronics', laptop: 'electronics', charger: 'electronics',
  wallet: 'personal', backpack: 'personal', glasses: 'personal', comb: 'personal',
};

const normalizeItemText = (value) => String(value || '').toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
  .replace(/[^a-z0-9]+/g, ' ').trim();

const inferItemCategory = (title) => {
  const text = ` ${normalizeItemText(title)} `;
  const matches = ITEM_CATEGORIES.flatMap((category) => category.keywords
    .filter((keyword) => text.includes(` ${keyword} `))
    .map((keyword) => ({ id: category.id, position: text.indexOf(` ${keyword} `), length: keyword.length })));
  matches.sort((a, b) => a.position - b.position || b.length - a.length);
  return matches[0]?.id || 'other';
};

const itemCategoryLabel = (id) => ITEM_CATEGORIES.find((category) => category.id === id)?.label || 'Đồ vật khác';
const isMissingCategoryColumn = (error) => ['42703', 'PGRST204'].includes(error?.code)
  && String(error?.message || '').includes('item_category');
const POST_FIELDS = 'id, type, title, description, place, date, contact, image_url, latitude, longitude, status, owner_id, owner_name, created_at';
const PUBLIC_POST_FIELDS = POST_FIELDS.split(', ').filter((field) => field !== 'contact').join(', ');

const savePostWithCategory = async (row, save) => {
  const result = await save(row);
  if (!isMissingCategoryColumn(result.error)) return result;
  if (row.item_category !== inferItemCategory(row.title)) {
    throw new Error('Cần cập nhật cột item_category trong Supabase để lưu loại đồ đã chọn.');
  }
  const { item_category, ...legacyRow } = row;
  return save(legacyRow);
};

const mapPostRow = (row) => ({
  id: row.id,
  type: row.type,
  itemCategory: ITEM_CATEGORIES.some((category) => category.id === row.item_category)
    ? row.item_category : LEGACY_ITEM_CATEGORIES[row.item_category] || inferItemCategory(row.title),
  title: row.title,
  description: row.description ?? '',
  place: row.place ?? '',
  date: row.date ?? '',
  contact: row.contact ?? '',
  image: row.image_url || DEFAULT_POST_IMAGE,
  latitude: row.latitude ?? null,
  longitude: row.longitude ?? null,
  status: row.status || 'open',
  owner: row.owner_id ?? null,
  ownerName: row.owner_name ?? '',
  created: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
});

const translateAuthError = (error, fallback = 'Đã xảy ra lỗi. Vui lòng thử lại.') => {
  const message = String(error?.message || '').toLowerCase();
  if (message.includes('invalid login credentials')) {
    return 'Tên đăng nhập/email hoặc mật khẩu chưa chính xác.';
  }
  if (message.includes('email not confirmed')) {
    return 'Tài khoản chưa được xác nhận email. Vui lòng kiểm tra hộp thư hoặc tắt Confirm email trong Supabase.';
  }
  if (message.includes('user already registered') || message.includes('already exists')) {
    return 'Email này đã có tài khoản.';
  }
  if (message.includes('database error saving new user') || error?.code === '23505') {
    return 'Tên đăng nhập hoặc email này đã được sử dụng.';
  }
  if (message.includes('password should be at least')) {
    return 'Mật khẩu cần có ít nhất 6 ký tự.';
  }
  if (message.includes('rate limit')) {
    return 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.';
  }
  return error?.message || fallback;
};

const getCurrentUser = async () => {
  const { data: sessionData, error: sessionError } = await sb.auth.getSession();
  if (sessionError || !sessionData?.session?.user) return null;

  const authUser = sessionData.session.user;
  const { data: profile, error: profileError } = await sb
    .from('profiles')
    .select('id, name, username, email, role')
    .eq('id', authUser.id)
    .maybeSingle();

  if (profileError || !profile) {
    const fallbackName = authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'Người dùng';
    const fallbackUsername = authUser.user_metadata?.username || authUser.email?.split('@')[0] || '';
    return {
      id: authUser.id,
      name: fallbackName,
      username: fallbackUsername,
      email: authUser.email || '',
      role: 'user',
    };
  }

  return profile;
};

const signInUser = async (identity, password) => {
  const cleaned = identity.trim().toLowerCase();
  let email = cleaned;

  if (!cleaned.includes('@')) {
    const { data, error } = await sb.rpc('get_email_by_username', { p_username: cleaned });
    if (error) {
      throw new Error('Không thể kiểm tra tên đăng nhập. Vui lòng thử đăng nhập bằng email.');
    }
    if (!data) {
      throw new Error('Tên đăng nhập/email hoặc mật khẩu chưa chính xác.');
    }
    email = data;
  }

  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) {
    throw new Error(translateAuthError(error, 'Không thể đăng nhập.'));
  }

  return data.user;
};

const signUpUser = async ({ name, username, email, password }) => {
  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: {
      data: { name, username },
    },
  });

  if (error) {
    throw new Error(translateAuthError(error, 'Không thể tạo tài khoản.'));
  }

  return {
    user: data.user,
    session: data.session,
  };
};

const signOut = async () => {
  const { error } = await sb.auth.signOut({ scope: 'local' });
  if (error) throw new Error(translateAuthError(error, 'Vui lòng thử lại.'));

  location.href = 'index.html';
};

const updateProfile = async ({ id, name, username, email, password }) => {
  const authUpdates = { data: { name, username } };
  if (password) authUpdates.password = password;

  const currentSessionUser = (await sb.auth.getUser()).data?.user;
  if (email && currentSessionUser && email !== (currentSessionUser.email || '').toLowerCase()) {
    authUpdates.email = email;
  }

  const { error: authError } = await sb.auth.updateUser(authUpdates);
  if (authError) {
    throw new Error(translateAuthError(authError, 'Không thể cập nhật thông tin tài khoản.'));
  }

  const { error: profileError } = await sb
    .from('profiles')
    .update({ name, username, email })
    .eq('id', id);

  if (profileError) {
    if (profileError.code === '23505') {
      throw new Error('Tên đăng nhập hoặc email này đã được tài khoản khác sử dụng.');
    }
    throw new Error('Không thể lưu hồ sơ người dùng.');
  }

  await sb.from('posts').update({ owner_name: name }).eq('owner_id', id);
};

const fetchPosts = async ({ ownerId = null } = {}) => {
  const load = (fields) => {
    let query = sb.from('posts').select(fields).order('created_at', { ascending: false });
    if (ownerId) query = query.eq('owner_id', ownerId);
    return query;
  };
  let result = await load(`${PUBLIC_POST_FIELDS}, item_category`);
  if (isMissingCategoryColumn(result.error)) result = await load(PUBLIC_POST_FIELDS);
  const { data, error } = result;
  if (error) {
    throw new Error(error.message || 'Không thể tải bài đăng.');
  }

  return (data || []).map(mapPostRow);
};

const fetchPostById = async (id, { includeContact = false } = {}) => {
  if (!id) return null;
  const load = (fields) => sb.from('posts').select(fields).eq('id', id).maybeSingle();
  const fields = includeContact ? POST_FIELDS : PUBLIC_POST_FIELDS;
  let result = await load(`${fields}, item_category`);
  if (isMissingCategoryColumn(result.error)) result = await load(fields);
  const { data, error } = result;

  if (error) {
    if (error.code === '22P02') return null;
    throw new Error(error.message || 'Không thể tải bài đăng.');
  }

  return data ? mapPostRow(data) : null;
};

const createPost = async (payload) => {
  const row = {
    type: payload.type,
    item_category: payload.itemCategory,
    title: payload.title,
    description: payload.description || '',
    place: payload.place || '',
    date: payload.date || null,
    contact: payload.contact,
    image_url: payload.image || DEFAULT_POST_IMAGE,
    latitude: payload.latitude ?? null,
    longitude: payload.longitude ?? null,
    status: 'open',
    owner_id: payload.owner,
    owner_name: payload.ownerName || '',
  };

  const { data, error } = await savePostWithCategory(row, (values) => sb.from('posts').insert(values).select(POST_FIELDS).single());

  if (error) {
    throw new Error(error.message || 'Không thể đăng tin.');
  }

  return mapPostRow(data);
};

const updatePost = async (id, payload) => {
  const row = {
    type: payload.type,
    item_category: payload.itemCategory,
    title: payload.title,
    description: payload.description || '',
    place: payload.place || '',
    date: payload.date || null,
    contact: payload.contact,
    image_url: payload.image || DEFAULT_POST_IMAGE,
    latitude: payload.latitude ?? null,
    longitude: payload.longitude ?? null,
  };

  const { data, error } = await savePostWithCategory(row, (values) => sb.from('posts').update(values).eq('id', id).select(POST_FIELDS).single());

  if (error) {
    throw new Error(error.message || 'Không thể cập nhật bài đăng.');
  }

  return mapPostRow(data);
};

const updatePostStatus = async (id, status) => {
  const { error } = await sb.from('posts').update({ status }).eq('id', id);
  if (error) {
    throw new Error(error.message || 'Không thể cập nhật trạng thái.');
  }
};

const extractStoragePath = (url) => {
  const marker = `/storage/v1/object/public/${POST_IMAGES_BUCKET}/`;
  const index = String(url || '').indexOf(marker);
  if (index === -1) return null;
  return decodeURIComponent(url.slice(index + marker.length));
};

const deletePostImageByUrl = async (url) => {
  const path = extractStoragePath(url);
  if (!path) return;
  try {
    await sb.storage.from(POST_IMAGES_BUCKET).remove([path]);
  } catch {
    // Ignore storage cleanup errors so post deletion still succeeds.
  }
};

const deletePostById = async (id, imageUrl = '') => {
  const { error } = await sb.from('posts').delete().eq('id', id);
  if (error) {
    throw new Error(error.message || 'Không thể xóa bài đăng.');
  }
  if (imageUrl) {
    await deletePostImageByUrl(imageUrl);
  }
};

const uploadPostImage = async (blob, ownerId) => {
  const randomPart = Math.random().toString(36).slice(2, 10);
  const filePath = `${ownerId}/${Date.now()}-${randomPart}.jpg`;

  const { error } = await sb.storage
    .from(POST_IMAGES_BUCKET)
    .upload(filePath, blob, {
      contentType: 'image/jpeg',
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    throw new Error('Không thể tải ảnh lên máy chủ. Vui lòng thử lại.');
  }

  const { data } = sb.storage.from(POST_IMAGES_BUCKET).getPublicUrl(filePath);
  return data.publicUrl;
};

const escapeHTML = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);

const queryParam = (key) => new URLSearchParams(location.search).get(key);

const displayDate = (value) => {
  if (!value) return 'Chưa cập nhật';

  const match = String(value).match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (match) return `${match[3].padStart(2, '0')}/${match[2].padStart(2, '0')}/${match[1]}`;
  const formatted = String(value).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (formatted) return `${formatted[1].padStart(2, '0')}/${formatted[2].padStart(2, '0')}/${formatted[3]}`;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return escapeHTML(value);
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
};

const typeLabel = (type) => (type === 'found' ? 'Đồ nhặt được' : 'Đồ thất lạc');

const statusLabel = (post) => {
  if (post.status === 'done') {
    return post.type === 'found' ? 'Đã trả lại' : 'Đã tìm thấy';
  }

  return post.type === 'found' ? 'Đang giữ' : 'Đang tìm';
};
