/* ══════════════════════════════════════════════════════════════
   PBL Studio AI — app.js
   Handles: Dashboard, Editor, AI Panel, Settings, Mock/Real AI
   ══════════════════════════════════════════════════════════════ */

// ─── Storage & Config ────────────────────────────────────────
const STORAGE_KEY = 'pbl_studio_projects';
const SETTINGS_KEY = 'pbl_studio_settings';

function getSettings() {
  try { return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; } catch { return {}; }
}
function saveSettingsData(d) { localStorage.setItem(SETTINGS_KEY, JSON.stringify(d)); }

// ─── Multi-Provider AI Config ─────────────────────────────────
const AI_PROVIDERS = {
  tongyi: {
    name: '通义千问',
    endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
    keyHint: 'sk-136d4770aab74d32b096b0ea804f9ef2',
  },
  kimi: {
    name: 'Kimi',
    endpoint: 'https://api.moonshot.cn/v1/chat/completions',
    keyHint: 'sk-xxxxxxxx（platform.moonshot.cn 获取）',
  },
};

function getProviderFromModel(model) {
  if (!model) return 'tongyi';
  if (model.startsWith('moonshot')) return 'kimi';
  return 'tongyi'; // qwen-* and unknown default to tongyi
}

function getProviderConfig(model) {
  return AI_PROVIDERS[getProviderFromModel(model)];
}

// Returns the API key for the given model's provider (supports per-provider storage)
function getApiKeyForModel(model) {
  const s = getSettings();
  const provider = getProviderFromModel(model);
  return s.keys?.[provider] || (provider === 'tongyi' ? s.apiKey : '') || '';
}
function getProjects() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || getDefaultProjects(); }
  catch { return getDefaultProjects(); }
}
function saveProjects(p) { localStorage.setItem(STORAGE_KEY, JSON.stringify(p)); }

// ─── Default Data ────────────────────────────────────────────
function getDefaultProjects() {
  return [
    {
      id: '1', name: '城市水资源探究计划', grade: '初中（7-9年级）',
      subjects: [{ name: '地理', color: '#6366F1' }, { name: '科学', color: '#10B981' }, { name: '数学', color: '#F59E0B' }],
      status: 'in-progress', progress: 65, color: '#6366F1', updatedAt: '2025-05-20',
      blocks: getDefaultBlocks('城市水资源探究计划', '初中（7-9年级）', '城市水资源'),
    },
    {
      id: '2', name: '古丝绸之路上的文明交汇', grade: '高中（10-12年级）',
      subjects: [{ name: '历史', color: '#A78BFA' }, { name: '地理', color: '#6366F1' }, { name: '语文', color: '#EF4444' }],
      status: 'done', progress: 100, color: '#A78BFA', updatedAt: '2025-05-15',
      blocks: getDefaultBlocks('古丝绸之路上的文明交汇', '高中（10-12年级）', '丝绸之路文明'),
    },
    {
      id: '3', name: '校园垃圾分类智能改造', grade: '小学高段（4-6年级）',
      subjects: [{ name: '科学', color: '#10B981' }, { name: '美术', color: '#F97316' }],
      status: 'draft', progress: 20, color: '#F59E0B', updatedAt: '2025-05-22',
      blocks: getDefaultBlocks('校园垃圾分类智能改造', '小学高段（4-6年级）', '环保科技'),
    },
    {
      id: '4', name: '家乡美食的数学密码', grade: '小学低段（1-3年级）',
      subjects: [{ name: '数学', color: '#3B82F6' }, { name: '语文', color: '#EF4444' }],
      status: 'in-progress', progress: 40, color: '#3B82F6', updatedAt: '2025-05-18',
      blocks: getDefaultBlocks('家乡美食的数学密码', '小学低段（1-3年级）', '美食数学'),
    },
  ];
}

function getDefaultBlocks(projectName, grade, theme) {
  return {
    info: { duration: '', teachers: '' },
    overview: { context: '', realWorldBasis: '', curriculumBasis: '', studentBasis: '' },
    objectives: {
      knowledge: [],
      skills: [],
      attitude: []
    },
    dq: { question: '', dqType: 'type2', subQuestions: [] },
    launch: { entryType: 'scene', entryActivity: '', teamAgreement: '', projectTimeline: '' },
    activities: [],
    product: { type: '', audience: '', event: '', productTypeNote: '', reflectionPlan: '' },
    assessment: {
      rubric: [
        { dimension: '内容知识', excellent: '准确运用学科概念，内容深度丰富', good: '基本准确，有一定深度', developing: '内容有误或深度不足' },
        { dimension: '跨学科融合', excellent: '多学科视角自然融合，逻辑严密', good: '能体现跨学科思考', developing: '学科整合较浅表' },
        { dimension: '探究过程', excellent: '完整经历提问→调研→分析→修订闭环', good: '经历了主要探究环节', developing: '探究过程不完整' },
        { dimension: '成果质量', excellent: '成果回答驱动性问题，体现深层理解', good: '成果基本完整', developing: '成果未能回应驱动性问题' },
      ],
      aflMethods: '',
      aalMethods: '',
    },
  };
}

// ─── Dashboard ───────────────────────────────────────────────
let currentFilter = 'all';
let searchQuery = '';

function renderDashboard() {
  renderProjectCards();
}

function renderProjectCards() {
  const grid = document.getElementById('projectsGrid');
  if (!grid) return;
  const projects = getProjects();

  let filtered = projects.filter(p => {
    const matchFilter = currentFilter === 'all' || p.status === currentFilter;
    const matchSearch = !searchQuery || p.name.includes(searchQuery) ||
      p.subjects.some(s => s.name.includes(searchQuery));
    return matchFilter && matchSearch;
  });

  grid.innerHTML = '';

  // New project card
  const newCard = document.createElement('div');
  newCard.className = 'project-card-new';
  newCard.innerHTML = `
    <div class="new-plus">+</div>
    <div class="new-label">新建项目</div>
  `;
  newCard.onclick = createNewProject;
  grid.appendChild(newCard);

  filtered.forEach((p, i) => {
    const card = document.createElement('div');
    card.className = 'project-card';
    card.style.animationDelay = (i * 0.05) + 's';
    const statusMap = { draft: { label: '草稿', color: '#94A3B8' }, 'in-progress': { label: '进行中', color: '#F59E0B' }, done: { label: '已完成', color: '#10B981' } };
    const st = statusMap[p.status] || statusMap.draft;

    card.innerHTML = `
      <div class="card-color-bar" style="background:${p.color}"></div>
      <button class="card-delete-btn" title="删除项目" onclick="deleteProject(event,'${p.id}')">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>
      </button>
      <div class="card-body">
        <div class="card-grade">${p.grade}</div>
        <div class="card-title">${p.name}</div>
        <div class="card-subjects">
          ${p.subjects.map(s => `<span class="card-subject-tag" style="--col:${s.color};--bg:${s.color}18">${s.name}</span>`).join('')}
        </div>
        <div class="card-footer">
          <div class="card-status">
            <div class="status-dot" style="background:${st.color}"></div>
            <span style="color:${st.color}">${st.label}</span>
          </div>
          <div class="card-progress-wrap">
            <div class="card-progress-bar">
              <div class="card-progress-fill" style="background:${p.color};width:${p.progress}%"></div>
            </div>
            <span class="card-progress-pct">${p.progress}%</span>
          </div>
        </div>
      </div>
    `;
    card.onclick = () => { window.location.href = `editor.html?id=${p.id}`; };
    grid.appendChild(card);
  });
}

function setFilter(btn, filter) {
  document.querySelectorAll('.filter-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  currentFilter = filter;
  renderProjectCards();
}

function filterProjects(q) {
  searchQuery = q;
  renderProjectCards();
}

function deleteProject(e, id) {
  e.stopPropagation();
  const projects = getProjects();
  const project = projects.find(p => p.id === id);
  if (!project) return;
  if (!confirm(`确认删除「${project.name}」？此操作不可撤销。`)) return;
  const updated = projects.filter(p => p.id !== id);
  saveProjects(updated);
  renderProjectCards();
  showToast('项目已删除');
}

function createNewProject() {
  const colors = ['#6366F1','#10B981','#F59E0B','#EF4444','#3B82F6','#8B5CF6','#EC4899'];
  const id = Date.now().toString();
  const projects = getProjects();
  const newProj = {
    id, name: '新建项目', grade: '未设置', status: 'draft', progress: 0,
    color: colors[Math.floor(Math.random() * colors.length)],
    subjects: [],
    updatedAt: new Date().toISOString().split('T')[0],
    blocks: getDefaultBlocks('新建项目', '未设置', '新建项目'),
  };
  projects.unshift(newProj);
  saveProjects(projects);
  window.location.href = `editor.html?id=${id}`;
}

// ─── Editor ──────────────────────────────────────────────────
let currentProject = null;
let activeBlockId = null;
let aiPanelOpen = true;
let autosaveTimer = null;
let conversationMessages = []; // multi-turn AI history
let isAIGenerating = false;    // prevent double-send

const PBL_BLOCKS = [
  { id: 'info',       icon: '📋', title: '项目基本信息',        subtitle: '学段、学科、课时、项目团队',             color: '#6366F1', bgColor: '#EEF2FF' },
  { id: 'overview',   icon: '🌍', title: 'M01 项目概述',        subtitle: '跨学科整合概述与主题选择依据（M01+M02）', color: '#10B981', bgColor: '#F0FDF4' },
  { id: 'objectives', icon: '🎯', title: 'M03 项目目标',        subtitle: '基础层·实践层·概念层三层级目标',         color: '#3B82F6', bgColor: '#EFF6FF' },
  { id: 'dq',         icon: '❓', title: 'M04 驱动性问题',      subtitle: '核心 DQ（强制句式）与子问题链设计',       color: '#F59E0B', bgColor: '#FFFBEB' },
  { id: 'launch',     icon: '🚀', title: 'M05 入项与启动',      subtitle: '入项活动设计与启动课结构',               color: '#8B5CF6', bgColor: '#F5F3FF' },
  { id: 'activities', icon: '🔬', title: 'M06 探究与实践',      subtitle: '子问题探究课设计（六字段标准）',           color: '#EC4899', bgColor: '#FDF2F8' },
  { id: 'product',    icon: '🏆', title: 'M07 成果展示与反思',  subtitle: '成果设计·展示策划·反思方案',             color: '#EF4444', bgColor: '#FFF1F2' },
  { id: 'assessment', icon: '📊', title: '评价设计框架',        subtitle: '量规·AoL 结果性·AfL 过程性·AaL 自评',   color: '#0EA5E9', bgColor: '#F0F9FF' },
];

const QUICK_PROMPTS = {
  info:       ['📋 帮我规划课时', '🤝 建议合作学科'],
  overview:   ['📝 生成项目概述', '📚 分析主题选择依据', '🔗 说明跨学科整合逻辑'],
  objectives: ['🎯 生成三层级目标', '💡 提炼跨学科大概念', '📌 对齐课程标准'],
  dq:         ['✨ 生成驱动性问题', '🔗 设计子问题链', '📐 7条标准自检'],
  launch:     ['🚀 设计入项活动', '📋 规划启动课结构', '✅ 检验入项设计'],
  activities: ['🔬 设计探究课', '🛠 推荐教学支架', '⚡ 选择高阶认知策略'],
  product:    ['🏆 设计成果方案', '📅 策划展示日八要素', '🔄 设计反思活动'],
  assessment: ['📊 生成评价量规', '✅ 设计AfL过程评价', '🔍 优化评价维度'],
};

function initEditor() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id') || '1';
  const projects = getProjects();
  currentProject = projects.find(p => p.id === id) || projects[0];

  if (!currentProject) { window.location.href = 'index.html'; return; }

  // Set title
  const titleEl = document.getElementById('projectTitle');
  if (titleEl) {
    titleEl.textContent = currentProject.name;
    titleEl.addEventListener('blur', () => {
      currentProject.name = titleEl.textContent.trim() || currentProject.name;
      scheduleAutosave();
    });
  }

  // Set grade badge
  const gradeBadge = document.getElementById('gradeBadge');
  if (gradeBadge) gradeBadge.textContent = currentProject.grade;

  // Render subject tags
  renderSubjectTags();

  // Render block nav
  renderBlockNav();

  // Render canvas blocks
  renderCanvas();

  // Reset conversation history for new editor session
  clearAIConversation();

  // Open AI panel by default
  setTimeout(() => openAIPanel(), 300);

  // Init settings
  loadSettingsUI();

  // Update progress
  updateProgress();
}

function renderSubjectTags() {
  const container = document.getElementById('subjectTags');
  if (!container || !currentProject) return;
  container.innerHTML = currentProject.subjects.map(s =>
    `<span class="subject-tag" style="--c:${s.color}">${s.name}</span>`
  ).join('') + `<button class="add-subject-btn" onclick="addSubject()">+ 添加学科</button>`;
}

function renderBlockNav() {
  const nav = document.getElementById('blockNav');
  if (!nav) return;
  nav.innerHTML = PBL_BLOCKS.map((b, i) => {
    const hasContent = checkBlockHasContent(b.id);
    return `
      <div class="block-nav-item ${hasContent ? 'done' : ''} ${b.id === activeBlockId ? 'active' : ''}"
           onclick="scrollToBlock('${b.id}')" id="navItem_${b.id}">
        <div class="block-nav-dot"></div>
        <span>${b.title}</span>
      </div>
    `;
  }).join('');
}

function checkBlockHasContent(blockId) {
  if (!currentProject?.blocks) return false;
  const b = currentProject.blocks;
  switch(blockId) {
    case 'info': return !!(b.info?.duration);
    case 'overview': return !!(b.overview?.context && b.overview.context.length > 10);
    case 'objectives': return !!(b.objectives?.knowledge?.length || b.objectives?.skills?.length);
    case 'dq': return !!(b.dq?.question && b.dq.question.length > 10);
    case 'launch': return !!(b.launch?.entryActivity && b.launch.entryActivity.length > 10);
    case 'activities': return !!(b.activities?.length);
    case 'product': return !!(b.product?.type);
    case 'assessment': return !!(b.assessment?.rubric?.length);
    default: return false;
  }
}

function renderCanvas() {
  const canvas = document.getElementById('canvas');
  if (!canvas) return;
  canvas.innerHTML = '';
  PBL_BLOCKS.forEach((blockDef, i) => {
    const el = createBlockElement(blockDef, i);
    canvas.appendChild(el);
    // Auto-expand first 2 blocks
    if (i < 2) {
      el.classList.add('expanded');
    }
  });
}

function createBlockElement(blockDef, index) {
  const div = document.createElement('div');
  div.className = 'pbl-block';
  div.id = `block_${blockDef.id}`;
  div.style.animationDelay = (index * 0.06) + 's';

  const hasContent = checkBlockHasContent(blockDef.id);
  const statusLabel = hasContent ? '已完成' : '待填写';
  const statusClass = hasContent ? 'status-done' : 'status-empty';

  div.innerHTML = `
    <div class="block-header" onclick="toggleBlock('${blockDef.id}')">
      <div class="block-icon" style="background:${blockDef.bgColor}; font-size:16px">${blockDef.icon}</div>
      <div class="block-title-group">
        <div class="block-title">${blockDef.title}</div>
        <div class="block-subtitle">${blockDef.subtitle}</div>
      </div>
      <div class="block-meta">
        <span class="block-status-badge ${statusClass}" id="status_${blockDef.id}">${statusLabel}</span>
      </div>
      <div class="block-toggle"><div class="block-chevron"></div></div>
    </div>
    <div class="block-body" id="body_${blockDef.id}">
      ${getBlockBodyHTML(blockDef.id)}
    </div>
    <div class="block-ai-bar">
      <button class="block-ai-btn" onclick="focusAIPanel('${blockDef.id}');event.stopPropagation()">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>
        AI 助手
      </button>
      ${(QUICK_PROMPTS[blockDef.id] || []).slice(0,2).map(p =>
        `<button class="block-ai-btn" onclick="quickAI('${blockDef.id}','${p}');event.stopPropagation()">${p}</button>`
      ).join('')}
    </div>
  `;

  return div;
}

function getBlockBodyHTML(blockId) {
  const b = currentProject?.blocks || {};
  switch(blockId) {

    case 'info': return `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div class="block-field">
          <div class="field-label">学段 <span class="field-required">*</span></div>
          <select class="field-input" onchange="updateBlockData('info','grade',this.value);document.getElementById('gradeBadge').textContent=this.value;currentProject.grade=this.value;">
            ${['未设置','幼儿园/小学低段（1-3年级）','小学高段（4-6年级）','初中（7-9年级）','高中（10-12年级）','大学/职业教育'].map(g=>`<option ${(currentProject?.grade||'未设置')===g?'selected':''}>${g}</option>`).join('')}
          </select>
        </div>
        <div class="block-field">
          <div class="field-label">项目总课时</div>
          <input class="field-input" value="${b.info?.duration || ''}" oninput="updateBlockData('info','duration',this.value)" placeholder="如：4周 / 16课时">
        </div>
        <div class="block-field">
          <div class="field-label">参与教师</div>
          <input class="field-input" value="${b.info?.teachers || ''}" oninput="updateBlockData('info','teachers',this.value)" placeholder="如：语文王老师、数学李老师">
        </div>
        <div class="block-field">
          <div class="field-label">班级规模</div>
          <input class="field-input" value="${b.info?.classSize || ''}" oninput="updateBlockData('info','classSize',this.value)" placeholder="如：35人 / 7组">
        </div>
      </div>
    `;

    case 'overview': return `
      <div class="block-field">
        <div class="field-label">M01 项目概述 <span class="field-required">*</span></div>
        <div class="field-hint">用一段完整文字说清楚：背景情境、各学科角色、产出物形式、展示场合、跨学科大概念（200–300字）</div>
        <textarea class="field-input" rows="5" oninput="updateBlockData('overview','context',this.value)" placeholder="本项目基于……（真实情境）。语文负责……；数学负责……；科学负责……。项目成果将在……（展示场合）公开展示，共同指向跨学科大概念——……">${b.overview?.context || ''}</textarea>
      </div>
      <div class="block-field" style="margin-top:16px">
        <div class="field-label" style="font-size:12px;font-weight:700;color:#475569;letter-spacing:0.04em;text-transform:uppercase">M02 主题选择依据</div>
      </div>
      <div style="display:grid;grid-template-columns:1fr;gap:12px">
        <div class="block-field">
          <div class="field-label">依据现实世界（100–150字）</div>
          <div class="field-hint">指向具体可观察的真实现象 + 与学生生活的连接点 + 学校现有的展示契机</div>
          <textarea class="field-input" rows="3" oninput="updateBlockData('overview','realWorldBasis',this.value)" placeholder="当前……现象（具体事例）……与学生生活的连接点是……学校即将举办……为项目提供了真实的展示舞台。">${b.overview?.realWorldBasis || ''}</textarea>
        </div>
        <div class="block-field">
          <div class="field-label">依据课标及教材（每学科60–100字）</div>
          <div class="field-hint">逐一列出每个学科的课标条目（具体到能力要求层面）和教材版本/册别/章节</div>
          <textarea class="field-input" rows="3" oninput="updateBlockData('overview','curriculumBasis',this.value)" placeholder="【语文】《义务教育语文课程标准（2022年版）》……对应人教版X年级X册第X单元……&#10;【数学】……">${b.overview?.curriculumBasis || ''}</textarea>
        </div>
        <div class="block-field">
          <div class="field-label">依据学生实际（100–150字）</div>
          <div class="field-hint">认知基础：已会什么/还不会什么（约60字）+ 兴趣与需求（约60字）</div>
          <textarea class="field-input" rows="3" oninput="updateBlockData('overview','studentBasis',this.value)" placeholder="【认知基础】学生已掌握……，但尚未学过……&#10;【兴趣需求】学生对……有浓厚兴趣，对……有强烈的探究意愿。">${b.overview?.studentBasis || ''}</textarea>
        </div>
      </div>
    `;

    case 'objectives': return `
      <div class="field-hint" style="margin-bottom:12px">目标设计遵循三层级框架：基础层（学科知能）→ 实践层（探究过程）→ 概念层（大概念）</div>
      <div class="block-field">
        <div class="field-label">基础层——学科核心知能目标（每学科50–80字，合计不超过350字）</div>
        <div class="field-hint">格式：能……/掌握……/运用……解决……，体现学科知识在项目中的具体应用</div>
        <div class="lo-list" id="lo-knowledge">${renderLOItems('knowledge')}</div>
        <button class="add-lo-btn" onclick="addLO('knowledge')">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>
          添加学科知能目标
        </button>
      </div>
      <div class="block-field">
        <div class="field-label">实践层——探究实践过程目标（100–150字）</div>
        <div class="field-hint">描述学生经历的完整探究过程：信息收集→分析处理→创作产出→展示交流→反思迭代</div>
        <div class="lo-list" id="lo-skills">${renderLOItems('skills')}</div>
        <button class="add-lo-btn" onclick="addLO('skills')">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>
          添加探究实践目标
        </button>
      </div>
      <div class="block-field">
        <div class="field-label">概念层——学科概念与跨学科大概念（100–130字）</div>
        <div class="field-hint">先列各学科核心概念（每学科1–2个），再提炼统领全局的跨学科大概念（必须与DQ呼应）</div>
        <div class="lo-list" id="lo-attitude">${renderLOItems('attitude')}</div>
        <button class="add-lo-btn" onclick="addLO('attitude')">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>
          添加大概念目标
        </button>
      </div>
    `;

    case 'dq': return `
      <div class="block-field">
        <div class="field-label">DQ 类型</div>
        <div style="display:flex;gap:8px;margin-top:4px">
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:#475569;cursor:pointer">
            <input type="radio" name="dqType" value="type1" ${b.dq?.dqType==='type1'?'checked':''} onchange="updateBlockData('dq','dqType',this.value)">
            类别一：有争议、可辩论的话题（以"是否/应该/何时"形式）
          </label>
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:#475569;cursor:pointer">
            <input type="radio" name="dqType" value="type2" ${(!b.dq?.dqType||b.dq?.dqType==='type2')?'checked':''} onchange="updateBlockData('dq','dqType',this.value)">
            类别二：有明确成果/解决问题（强制句式）
          </label>
        </div>
      </div>
      <div class="block-field">
        <div class="field-label">驱动性问题 <span class="field-required">*</span></div>
        <div class="field-hint">类别二强制句式：<strong>作为___（角色），我们如何___（完成任务/制作作品）？</strong></div>
        <textarea class="field-input dq-input" rows="3" oninput="updateBlockData('dq','question',this.value)" placeholder="作为___（角色），我们如何___（完成任务），在___（展示场合）让___（受众）___（受益/体验/了解）？">${b.dq?.question || ''}</textarea>
      </div>
      <div class="block-field">
        <div class="field-label">子问题链（保留3–5个关键子问题，以终为始逐步拆分）</div>
        <div class="field-hint">步骤：①找关键词 → ②头脑风暴须知问题清单 → ③用"问题权衡图"筛选，保留递进逻辑的3–5条</div>
        <div class="lo-list" id="subq-list">${renderSubQuestions()}</div>
        <button class="add-lo-btn" onclick="addSubQuestion()">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>
          添加子问题
        </button>
      </div>
    `;

    case 'launch': return `
      <div class="block-field">
        <div class="field-label">入项活动类型</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
          ${[['book','📖 书面阅读类'],['object','🎨 实物赏析类'],['scene','🎭 真实/模拟场景类']].map(([v,l])=>
            `<label style="display:flex;align-items:center;gap:6px;font-size:12px;color:#475569;cursor:pointer">
              <input type="radio" name="entryType" value="${v}" ${(b.launch?.entryType||'scene')===v?'checked':''} onchange="updateBlockData('launch','entryType',this.value)">${l}
            </label>`).join('')}
        </div>
      </div>
      <div class="block-field">
        <div class="field-label">入项活动描述 <span class="field-required">*</span></div>
        <div class="field-hint">句式模板：通过___（活动），引导学生发现___（问题/现状），激发研究兴趣，进而引出驱动性问题，制定___（项目时间轴/项目墙），为后续研究做准备。</div>
        <textarea class="field-input" rows="4" oninput="updateBlockData('launch','entryActivity',this.value)" placeholder="通过……（具体入项活动描述，确保学生是参与者而非旁观者），引导学生发现……，激发……">${b.launch?.entryActivity || ''}</textarea>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div class="block-field">
          <div class="field-label">团队公约（含违约处理机制）</div>
          <textarea class="field-input" rows="3" oninput="updateBlockData('launch','teamAgreement',this.value)" placeholder="我们承诺……&#10;如有违约，团队将……">${b.launch?.teamAgreement || ''}</textarea>
        </div>
        <div class="block-field">
          <div class="field-label">项目时间轴 / 项目墙规划</div>
          <textarea class="field-input" rows="3" oninput="updateBlockData('launch','projectTimeline',this.value)" placeholder="第1周：入项启动……&#10;第2–3周：子问题探究……&#10;第4周：成果展示……">${b.launch?.projectTimeline || ''}</textarea>
        </div>
      </div>
    `;

    case 'activities': return `
      <div class="field-hint" style="margin-bottom:12px">每个子问题对应一节或几节探究课，按六字段标准设计：目标·课时·支架·活动·成果·评价</div>
      <div class="activity-list" id="activityList">${renderActivities()}</div>
      <button class="add-activity-btn" onclick="addActivity()">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>
        添加探究课（子问题）
      </button>
    `;

    case 'product': return `
      <div class="block-field">
        <div class="field-label">M07 出项课目标（必须按句式填写）</div>
        <div class="field-hint">句式：通过___（展示形式），学生能向___（真实受众）展示___（成果/学习过程），获取___（反馈），并对___（项目/个人成长）进行深度反思。</div>
        <textarea class="field-input" rows="2" oninput="updateBlockData('product','event',this.value)" placeholder="通过……，学生能向……展示……，获取……的反馈，并对……进行深度反思。">${b.product?.event || ''}</textarea>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div class="block-field">
          <div class="field-label">制作表现类成果（做出来）<span class="field-required">*</span></div>
          <div class="field-hint">有形产品或表演：模型、网站、食谱、戏剧、展板……</div>
          <textarea class="field-input" rows="3" oninput="updateBlockData('product','type',this.value)" placeholder="如：荒岛求生指南实物 + 住所模型 + 净水实验展示">${b.product?.type || ''}</textarea>
        </div>
        <div class="block-field">
          <div class="field-label">解释说明类成果（说/写出来）<span class="field-required">*</span></div>
          <div class="field-hint">向他人说明深层理解：报告、演讲、海报、PPT……</div>
          <textarea class="field-input" rows="3" oninput="updateBlockData('product','productTypeNote',this.value)" placeholder="如：各组讲解员口头报告 + 驱动性问题解答书面说明">${b.product?.productTypeNote || ''}</textarea>
        </div>
      </div>
      <div class="block-field">
        <div class="field-label">目标受众与展示场合</div>
        <input class="field-input" oninput="updateBlockData('product','audience',this.value)" value="${b.product?.audience || ''}" placeholder="如：全校师生及家长（阅读节开放展览）/ 社区居民（社区分享会）">
      </div>
      <div class="block-field">
        <div class="field-label">反思设计（三个维度必须全部覆盖）</div>
        <div class="field-hint">①对成果的反思 ②对项目全程的反思 ③对个人成长的反思；选择适合学段的工具（SKS/反思4F/KWLN/What-SoWhat-NowWhat等）</div>
        <textarea class="field-input" rows="3" oninput="updateBlockData('product','reflectionPlan',this.value)" placeholder="反思工具：……&#10;具体追问：①我们的成果达到预期了吗？②项目哪个决策最关键？③我最想改变什么？">${b.product?.reflectionPlan || ''}</textarea>
      </div>
    `;

    case 'assessment': return `
      <div class="field-hint" style="margin-bottom:12px">评价设计原则：逆向设计（先定目标→再设评价→最后设活动）；量规必须在活动开始前公开给学生</div>
      <div class="block-field">
        <div class="field-label">评价量规 AoL（结果性评价）</div>
        <div style="overflow-x:auto">
          <table class="rubric-table" id="rubricTable">
            <thead>
              <tr>
                <th style="width:120px">评价维度</th>
                <th>优秀</th>
                <th>良好</th>
                <th>待提升</th>
              </tr>
            </thead>
            <tbody>${renderRubric()}</tbody>
          </table>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px">
        <div class="block-field">
          <div class="field-label">AfL 过程性评价（为了学习的评价）</div>
          <div class="field-hint">课堂观察具体观察点 + 互评工具；贯穿探究全程</div>
          <textarea class="field-input" rows="3" oninput="updateBlockData('assessment','aflMethods',this.value)" placeholder="如：每阶段结束用项目通行证（Exit Ticket）；旋转木马互评成果草稿；电梯游说阶段性检核…">${b.assessment?.aflMethods || ''}</textarea>
        </div>
        <div class="block-field">
          <div class="field-label">AaL 自我评价（作为学习的评价）</div>
          <div class="field-hint">学生主动监控自己的学习；选择适合学段的反思工具</div>
          <textarea class="field-input" rows="3" oninput="updateBlockData('assessment','aalMethods',this.value)" placeholder="如：低学段用☆符号自评表；中学段用KWL表；高学段用反思4F日志…">${b.assessment?.aalMethods || ''}</textarea>
        </div>
      </div>
    `;

    default: return `<div class="block-field"><textarea class="field-input" rows="4" placeholder="填写内容…"></textarea></div>`;
  }
}

function renderSubQuestions() {
  const items = currentProject?.blocks?.dq?.subQuestions || [];
  return items.map((q, i) => `
    <div class="lo-item" data-index="${i}">
      <span class="lo-type-badge lo-type-k">子问题${i+1}</span>
      <textarea class="lo-input" rows="1" oninput="updateSubQuestion(${i},this.value)">${escHtml(q)}</textarea>
      <button class="lo-del" onclick="deleteSubQuestion(${i})">✕</button>
    </div>
  `).join('');
}

function addSubQuestion() {
  if (!currentProject.blocks.dq) currentProject.blocks.dq = { question: '', dqType: 'type2', subQuestions: [] };
  if (!currentProject.blocks.dq.subQuestions) currentProject.blocks.dq.subQuestions = [];
  currentProject.blocks.dq.subQuestions.push('');
  const container = document.getElementById('subq-list');
  if (container) container.innerHTML = renderSubQuestions();
  scheduleAutosave();
}

function updateSubQuestion(index, value) {
  if (!currentProject.blocks.dq.subQuestions) currentProject.blocks.dq.subQuestions = [];
  currentProject.blocks.dq.subQuestions[index] = value;
  scheduleAutosave();
}

function deleteSubQuestion(index) {
  currentProject.blocks.dq.subQuestions.splice(index, 1);
  const container = document.getElementById('subq-list');
  if (container) container.innerHTML = renderSubQuestions();
  scheduleAutosave();
}

function renderLOItems(type) {
  const items = currentProject?.blocks?.objectives?.[type] || [];
  const typeMap = { knowledge: { label: '知识', cls: 'lo-type-k' }, skills: { label: '技能', cls: 'lo-type-s' }, attitude: { label: '素养', cls: 'lo-type-a' } };
  const t = typeMap[type] || typeMap.knowledge;
  return items.map((item, i) => `
    <div class="lo-item" data-type="${type}" data-index="${i}">
      <span class="lo-type-badge ${t.cls}">${t.label}</span>
      <textarea class="lo-input" rows="1" oninput="updateLO('${type}',${i},this.value)">${item}</textarea>
      <button class="lo-del" onclick="deleteLO('${type}',${i})">✕</button>
    </div>
  `).join('');
}

function renderActivities() {
  const acts = currentProject?.blocks?.activities || [];
  return acts.map((a, i) => `
    <div class="activity-item" id="act_${i}" style="flex-direction:column;padding:14px 16px">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
        <div class="activity-num">${i + 1}</div>
        <input class="activity-title-input" style="flex:1" value="${escHtml(a.title)}" oninput="updateActivity(${i},'title',this.value)" placeholder="子问题标题（如：我们如何净化水？）">
        <input style="border:1px solid #E8E6E1;border-radius:4px;padding:3px 8px;font-size:11px;font-family:var(--font-body);color:#475569;background:#FAFAF8;width:90px" value="${escHtml(a.week||'')}" oninput="updateActivity(${i},'week',this.value)" placeholder="第X–X课时">
        <button onclick="deleteActivity(${i})" style="font-size:11px;color:#CBD5E1;padding:2px 6px;border-radius:4px;transition:color 0.15s;white-space:nowrap" onmouseover="this.style.color='#EF4444'" onmouseout="this.style.color='#CBD5E1'">删除</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div>
          <div style="font-size:10.5px;font-weight:600;color:#94A3B8;margin-bottom:3px">教学目标（句式模板）</div>
          <textarea style="width:100%;box-sizing:border-box;border:1px solid #E8E6E1;border-radius:6px;padding:6px 8px;font-size:11.5px;font-family:var(--font-body);color:#475569;background:#FAFAF8;resize:vertical" rows="2" oninput="updateActivity(${i},'desc',this.value)" placeholder="通过___（实践活动），学生能理解和运用___解决___，形成___。">${escHtml(a.desc||'')}</textarea>
        </div>
        <div>
          <div style="font-size:10.5px;font-weight:600;color:#94A3B8;margin-bottom:3px">所需资源/支架</div>
          <textarea style="width:100%;box-sizing:border-box;border:1px solid #E8E6E1;border-radius:6px;padding:6px 8px;font-size:11.5px;font-family:var(--font-body);color:#475569;background:#FAFAF8;resize:vertical" rows="2" oninput="updateActivity(${i},'resources',this.value)" placeholder="任务单、量规、概念卡片、调研资源…（量规必须列出）">${escHtml(a.resources||'')}</textarea>
        </div>
        <div>
          <div style="font-size:10.5px;font-weight:600;color:#94A3B8;margin-bottom:3px">核心活动（探究→支架→讨论迭代）</div>
          <textarea style="width:100%;box-sizing:border-box;border:1px solid #E8E6E1;border-radius:6px;padding:6px 8px;font-size:11.5px;font-family:var(--font-body);color:#475569;background:#FAFAF8;resize:vertical" rows="3" oninput="updateActivity(${i},'coreActivity',this.value)" placeholder="①学生探究：……&#10;②教师支架：……&#10;③讨论迭代：……">${escHtml(a.coreActivity||'')}</textarea>
        </div>
        <div>
          <div style="font-size:10.5px;font-weight:600;color:#94A3B8;margin-bottom:3px">阶段成果</div>
          <textarea style="width:100%;box-sizing:border-box;border:1px solid #E8E6E1;border-radius:6px;padding:6px 8px;font-size:11.5px;font-family:var(--font-body);color:#475569;background:#FAFAF8;resize:vertical" rows="2" oninput="updateActivity(${i},'outcome',this.value)" placeholder="具体说明产出物形式（文字/图表/模型/方案）">${escHtml(a.outcome||'')}</textarea>
          <div style="font-size:10.5px;font-weight:600;color:#94A3B8;margin:6px 0 3px">阶段评价（AfL+AoL+AaL）</div>
          <textarea style="width:100%;box-sizing:border-box;border:1px solid #E8E6E1;border-radius:6px;padding:6px 8px;font-size:11.5px;font-family:var(--font-body);color:#475569;background:#FAFAF8;resize:vertical" rows="2" oninput="updateActivity(${i},'evaluation',this.value)" placeholder="AfL观察点：……&#10;AoL量规：……">${escHtml(a.evaluation||'')}</textarea>
        </div>
      </div>
    </div>
  `).join('');
}

function renderRubric() {
  const rubric = currentProject?.blocks?.assessment?.rubric || [];
  return rubric.map((r, i) => `
    <tr>
      <td><input style="border:none;background:transparent;font-size:12px;font-weight:600;color:#475569;width:100%;font-family:var(--font-body)" value="${escHtml(r.dimension)}" oninput="updateRubric(${i},'dimension',this.value)"></td>
      <td><textarea style="border:none;background:transparent;font-size:11.5px;color:#475569;width:100%;resize:none;font-family:var(--font-body);line-height:1.5" rows="2" oninput="updateRubric(${i},'excellent',this.value)">${escHtml(r.excellent)}</textarea></td>
      <td><textarea style="border:none;background:transparent;font-size:11.5px;color:#475569;width:100%;resize:none;font-family:var(--font-body);line-height:1.5" rows="2" oninput="updateRubric(${i},'good',this.value)">${escHtml(r.good)}</textarea></td>
      <td><textarea style="border:none;background:transparent;font-size:11.5px;color:#475569;width:100%;resize:none;font-family:var(--font-body);line-height:1.5" rows="2" oninput="updateRubric(${i},'developing',this.value)">${escHtml(r.developing)}</textarea></td>
    </tr>
  `).join('');
}

function escHtml(s) { return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

// ─── Block Interactions ──────────────────────────────────────
function toggleBlock(id) {
  const block = document.getElementById(`block_${id}`);
  if (!block) return;
  const wasExpanded = block.classList.contains('expanded');
  block.classList.toggle('expanded');
  if (!wasExpanded) {
    activeBlockId = id;
    updateAIContext(id);
    document.querySelectorAll('.block-nav-item').forEach(el => el.classList.remove('active'));
    const navItem = document.getElementById(`navItem_${id}`);
    if (navItem) navItem.classList.add('active');
  }
}

function scrollToBlock(id) {
  const el = document.getElementById(`block_${id}`);
  if (!el) return;
  if (!el.classList.contains('expanded')) el.classList.add('expanded');
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  activeBlockId = id;
  updateAIContext(id);
  document.querySelectorAll('.block-nav-item').forEach(b => b.classList.remove('active'));
  const navItem = document.getElementById(`navItem_${id}`);
  if (navItem) navItem.classList.add('active');
}

// ─── Data Updates ────────────────────────────────────────────
function updateBlockData(blockId, field, value) {
  if (!currentProject.blocks[blockId]) currentProject.blocks[blockId] = {};
  currentProject.blocks[blockId][field] = value;
  scheduleAutosave();
  updateBlockStatus(blockId);
}

function updateLO(type, index, value) {
  currentProject.blocks.objectives[type][index] = value;
  scheduleAutosave();
}

function addLO(type) {
  if (!currentProject.blocks.objectives) currentProject.blocks.objectives = { knowledge: [], skills: [], attitude: [] };
  currentProject.blocks.objectives[type].push('');
  const container = document.getElementById(`lo-${type}`);
  if (container) container.innerHTML = renderLOItems(type);
  scheduleAutosave();
}

function deleteLO(type, index) {
  currentProject.blocks.objectives[type].splice(index, 1);
  const container = document.getElementById(`lo-${type}`);
  if (container) container.innerHTML = renderLOItems(type);
  scheduleAutosave();
}

function updateActivity(index, field, value) {
  currentProject.blocks.activities[index][field] = value;
  scheduleAutosave();
}

function addActivity() {
  if (!currentProject.blocks.activities) currentProject.blocks.activities = [];
  const n = currentProject.blocks.activities.length + 1;
  currentProject.blocks.activities.push({ title: '子问题' + n, desc: '', week: '第' + n + '课时', type: '探究', resources: '', coreActivity: '', outcome: '', evaluation: '' });
  const list = document.getElementById('activityList');
  if (list) list.innerHTML = renderActivities();
  scheduleAutosave();
}

function deleteActivity(i) {
  currentProject.blocks.activities.splice(i, 1);
  const list = document.getElementById('activityList');
  if (list) list.innerHTML = renderActivities();
  scheduleAutosave();
}

function updateRubric(i, field, val) {
  currentProject.blocks.assessment.rubric[i][field] = val;
  scheduleAutosave();
}

function updateBlockStatus(blockId) {
  const hasCnt = checkBlockHasContent(blockId);
  const badge = document.getElementById(`status_${blockId}`);
  const navItem = document.getElementById(`navItem_${blockId}`);
  if (badge) {
    badge.textContent = hasCnt ? '已完成' : '待填写';
    badge.className = `block-status-badge ${hasCnt ? 'status-done' : 'status-empty'}`;
  }
  if (navItem) navItem.classList.toggle('done', hasCnt);
  updateProgress();
}

function updateProgress() {
  const filled = PBL_BLOCKS.filter(b => checkBlockHasContent(b.id)).length;
  const pct = Math.round((filled / PBL_BLOCKS.length) * 100);
  const fill = document.getElementById('progressFill');
  const pctEl = document.getElementById('progressPct');
  if (fill) fill.style.width = pct + '%';
  if (pctEl) pctEl.textContent = pct + '%';
  if (currentProject) {
    currentProject.progress = pct;
    currentProject.status = pct === 0 ? 'draft' : pct < 100 ? 'in-progress' : 'done';
  }
}

function scheduleAutosave() {
  clearTimeout(autosaveTimer);
  const indicator = document.getElementById('autosave');
  if (indicator) { indicator.innerHTML = '<span class="autosave-dot" style="background:#F59E0B"></span>保存中…'; }
  autosaveTimer = setTimeout(() => {
    const projects = getProjects();
    const idx = projects.findIndex(p => p.id === currentProject.id);
    if (idx >= 0) projects[idx] = currentProject; else projects.unshift(currentProject);
    saveProjects(projects);
    if (indicator) { indicator.innerHTML = '<span class="autosave-dot"></span>已自动保存'; }
  }, 800);
}

// ─── Subject Management ──────────────────────────────────────
function addSubject() {
  document.getElementById('subjectModal').style.display = 'flex';
}

function pickSubject(el, name, color) {
  const already = currentProject.subjects.find(s => s.name === name);
  if (already) { showToast(`已添加"${name}"`); closeModal('subjectModal'); return; }
  currentProject.subjects.push({ name, color });
  renderSubjectTags();
  scheduleAutosave();
  closeModal('subjectModal');
  showToast(`已添加学科：${name}`);
}

// ─── AI Panel ────────────────────────────────────────────────
function openAIPanel() {
  const panel = document.getElementById('aiPanel');
  const wrapper = document.querySelector('.editor-wrapper');
  const toggle = document.getElementById('aiPanelToggle');
  if (!panel) return;
  aiPanelOpen = true;
  panel.classList.add('open');
  if (wrapper) wrapper.classList.add('ai-open');
  if (toggle) toggle.style.display = 'none';
}

function toggleAIPanel() {
  const panel = document.getElementById('aiPanel');
  const wrapper = document.querySelector('.editor-wrapper');
  const toggle = document.getElementById('aiPanelToggle');
  if (!panel) return;
  aiPanelOpen = !aiPanelOpen;
  panel.classList.toggle('open', aiPanelOpen);
  if (wrapper) wrapper.classList.toggle('ai-open', aiPanelOpen);
  if (toggle) toggle.style.display = aiPanelOpen ? 'none' : 'flex';
}

function focusAIPanel(blockId) {
  activeBlockId = blockId;
  if (!aiPanelOpen) openAIPanel();
  updateAIContext(blockId);
  document.getElementById('aiInput')?.focus();
}

function updateAIContext(blockId) {
  const blockDef = PBL_BLOCKS.find(b => b.id === blockId);
  if (!blockDef) return;
  const ctxEl = document.getElementById('aiContextBlock');
  if (ctxEl) ctxEl.textContent = blockDef.title;
  renderQuickPrompts(blockId);
}

function renderQuickPrompts(blockId) {
  const container = document.getElementById('aiQuickPrompts');
  if (!container) return;
  const prompts = QUICK_PROMPTS[blockId] || ['✨ 帮我改进这部分', '💡 给我一些建议'];
  container.innerHTML = prompts.map(p =>
    `<button class="ai-quick-btn" onclick="quickAI('${blockId}','${p}')">${p}</button>`
  ).join('');
}

function quickAI(blockId, prompt) {
  focusAIPanel(blockId);
  const input = document.getElementById('aiInput');
  if (input) input.value = prompt;
  sendAIMessage();
}

function handleAIKeydown(e) {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendAIMessage(); }
}

// ─── AI Messaging ────────────────────────────────────────────
async function sendAIMessage() {
  if (isAIGenerating) return;
  const input = document.getElementById('aiInput');
  const msg = input?.value.trim();
  if (!msg) return;

  appendUserMessage(msg);
  input.value = '';

  isAIGenerating = true;
  const sendBtn = document.getElementById('aiSendBtn');
  if (sendBtn) sendBtn.disabled = true;

  conversationMessages.push({ role: 'user', content: msg });

  const systemPrompt = buildAIContext();
  const settings = getSettings();
  const activeApiKey = getApiKeyForModel(settings.model || 'qwen-plus');

  if (activeApiKey) {
    const thinkingEl = appendThinking();
    const response = await streamAICall(systemPrompt, conversationMessages, thinkingEl);
    if (response) conversationMessages.push({ role: 'assistant', content: response });
  } else {
    const thinkingEl = appendThinking();
    await new Promise(r => setTimeout(r, 700));
    const response = getMockAIResponse(msg, activeBlockId);
    thinkingEl.remove();
    appendAssistantMessage(response);
    conversationMessages.push({ role: 'assistant', content: response });
  }

  isAIGenerating = false;
  if (sendBtn) sendBtn.disabled = false;
}

function clearAIConversation() {
  conversationMessages = [];
}

async function autoGenerateProject() {
  if (!currentProject) return;
  const subjects = currentProject.subjects?.map(s => s.name).join('、') || '多学科';
  const prompt = `请为这个 PBL 项目生成完整的设计框架。项目名称：${currentProject.name}，学段：${currentProject.grade}，涉及学科：${subjects}。请依次生成：1）一个高质量的驱动性问题；2）三维学习目标（各2条）；3）4个探究活动序列；4）项目概述（真实情境）。格式清晰，内容具体可操作。`;
  const input = document.getElementById('aiInput');
  if (input) input.value = prompt;
  await sendAIMessage();
}

function buildAIContext() {
  const b = currentProject?.blocks || {};
  const blockDef = PBL_BLOCKS.find(bl => bl.id === activeBlockId);
  const subjects = currentProject?.subjects?.map(s => s.name).join('、') || '未设置';
  const grade = currentProject?.grade || '未设置';

  // Build a detailed snapshot of existing content for context
  const knowledgeGoals = (b.objectives?.knowledge || []).join('；') || '（未填写）';
  const skillGoals    = (b.objectives?.skills    || []).join('；') || '（未填写）';
  const attitudeGoals = (b.objectives?.attitude  || []).join('；') || '（未填写）';
  const actSummary = (b.activities || []).map((a, i) => `${i+1}. ${a.title}（${a.week}）`).join('、') || '（未填写）';
  const rubricDims = (b.assessment?.rubric || []).map(r => r.dimension).join('、') || '（未填写）';

  // 注入当前区块对应的知识库内容
  const blockKnowledge = (typeof getKnowledgeForBlock === 'function')
    ? getKnowledgeForBlock(activeBlockId)
    : '';

  return `# 角色设定
你是 PBL Studio AI，一位精通跨学科项目式学习（Project-Based Learning）的资深课程设计专家。你的建议需同时满足：
- **PBL 黄金标准**（PBLWorks Gold Standard）：挑战性问题、持续探究、真实性、学生话语权与选择、反思、批判与修订、公开展示
- **布鲁姆认知分类法**：目标设定从记忆→理解→应用→分析→评价→创造进阶，与学段匹配
- **中国课程标准（新课标）**：核心素养导向，强调跨学科实践，符合义务教育/高中课程方案要求
- **Understanding by Design（UbD 逆向设计）**：先确定期望结果→再设计评估证据→最后规划学习活动

# 项目设计标准知识库（请严格参照以下内容给出专业建议）
${blockKnowledge}

# 当前项目信息
- **项目名称**：${currentProject?.name || '未命名'}
- **适用学段**：${grade}
- **涉及学科**：${subjects}
- **当前编辑区块**：${blockDef?.title || '未知'}（${blockDef?.subtitle || ''}）

# 项目已有内容（请基于这些内容保持设计一致性）
- **驱动性问题（DQ）**：${b.dq?.question || '（未填写）'}
- **真实情境**：${b.overview?.context ? b.overview.context.slice(0, 120) + '…' : '（未填写）'}
- **知识目标**：${knowledgeGoals}
- **技能目标**：${skillGoals}
- **素养目标**：${attitudeGoals}
- **探究活动**：${actSummary}
- **评估维度**：${rubricDims}
- **最终成果**：${b.product?.type || '（未填写）'}

# 回答要求
1. **简洁直接**：直接输出设计成果，不需要"好的，我来帮你…"等前置引导语，不需要解释分析过程
2. **可操作性**：给出具体、可直接使用的内容，不说空话；学习目标须含可观察行为动词
3. **专业性**：内容符合本知识库中的句式模板和达标标准，设计质量要能通过对应章节的量规检核
4. **学段适配**：严格匹配 ${grade} 认知发展特征，语言难度和任务复杂度合理
5. **内部一致性**：新内容须与已有驱动性问题、目标、活动保持逻辑一致
6. **格式**：中文回答，结构清晰（用加粗标题、编号列表），核心内容可直接复制使用

# AI 输出质量底线（以下为强制约束，任何一条均不可违反）
- 不能生成与学段严重不匹配的内容
- 不能生成各学科只是分别列举、没有知识连接点的内容（多学科并列 ≠ 跨学科整合）
- 不能生成没有主干学科的项目
- 不能生成没有真实受众的项目
- 不能生成没有迭代环节的实施方案
- 不能生成缺失跨学科大概念的项目目标
- 不能将任务单写成教师文档的简单压缩版，必须从学生视角重写
- 【驱动性问题】类别二必须使用"作为___，我们如何___？"的句式；必须通过7条设计标准全部检核
- 【子问题链】必须通过问题权衡图5条标准，且满足子问题3条设计标准
- 【启动课】入项活动必须让学生作为体验者和参与者；必须包含团队公约和项目时间轴两个核心成果
- 【探究课】每个子问题的核心活动中必须包含至少一种高阶认知策略；必须包含讨论迭代环节；教学目标必须按句式模板填写
- 【成果展示】成果必须通过4条质量核查指标；成果描述必须同时包含制作表现类和解释说明类；必须包含个人成果和团队成果两类
- 【成果展示】展示设计必须包含三类准备材料（内容规划/学习过程物料/互动材料）；必须设计真实受众的互动环节和反馈收集机制
- 【成果展示】反思设计必须覆盖三个维度（对成果/对项目全程/对个人成长），不能只问"说说你的感受"
- 【评价】阶段评价必须同时包含 AfL（具体观察点）和 AoL（量规/互评）；评价量规必须在活动开始前出现（逆向设计原则）
- 【评价】低学段评价量规必须切换为符号/图形为主的形式，量规维度不得超过3个`;
}

function appendUserMessage(text) {
  const msgs = document.getElementById('aiMessages');
  const welcome = msgs?.querySelector('.ai-welcome');
  if (welcome) welcome.remove();
  const div = document.createElement('div');
  div.className = 'ai-msg user';
  div.innerHTML = `
    <div class="ai-msg-bubble">${escHtml(text)}</div>
    <div class="ai-msg-time">${new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})}</div>
  `;
  msgs?.appendChild(div);
  msgs?.scrollTo({ top: msgs.scrollHeight, behavior: 'smooth' });
}

function appendThinking() {
  const msgs = document.getElementById('aiMessages');
  const div = document.createElement('div');
  div.className = 'ai-msg assistant';
  div.innerHTML = `<div class="ai-thinking"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div>`;
  msgs?.appendChild(div);
  msgs?.scrollTo({ top: msgs.scrollHeight, behavior: 'smooth' });
  return div;
}

function appendAssistantMessage(text) {
  const msgs = document.getElementById('aiMessages');
  const div = document.createElement('div');
  div.className = 'ai-msg assistant';
  const formatted = formatAIResponse(text);
  div.innerHTML = `
    <div class="ai-msg-bubble">${formatted}</div>
    <div class="ai-msg-actions">
      <button class="ai-action-btn primary-action" onclick="insertAIResponse(this)">✦ 插入到当前区块</button>
      <button class="ai-action-btn" onclick="copyText(this)">复制</button>
    </div>
    <div class="ai-msg-time">${new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})}</div>
  `;
  div.dataset.rawText = text;
  msgs?.appendChild(div);
  msgs?.scrollTo({ top: msgs.scrollHeight, behavior: 'smooth' });
}

function formatAIResponse(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n\n/g, '</p><p style="margin-top:8px">')
    .replace(/\n/g, '<br>')
    .replace(/^/, '<p>').replace(/$/, '</p>');
}

function insertAIResponse(btn) {
  const msgDiv = btn.closest('.ai-msg');
  const text = msgDiv?.dataset.rawText || '';
  if (!activeBlockId || !text) return;
  smartInsertContent(activeBlockId, text);
}

function smartInsertContent(blockId, text) {
  switch (blockId) {

    case 'dq': {
      // Extract first question-like sentence or bold item from the response
      const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
      let q = '';
      for (const line of lines) {
        const clean = line.replace(/^\*{1,2}|[\*]{1,2}$/g, '').replace(/^问题\s*\d+[（(：:]\s*/i,'').trim();
        if (clean.includes('？') || clean.includes('?') || clean.startsWith('如何') || clean.startsWith('我们')) {
          q = clean; break;
        }
      }
      if (!q) q = lines.find(l => l.length > 10) || text;
      const input = document.querySelector('#body_dq textarea.field-input');
      if (input) {
        input.value = q;
        input.dispatchEvent(new Event('input'));
      }
      showToast('已插入驱动性问题');
      break;
    }

    case 'objectives': {
      // Parse numbered items under 知识/技能/素养 headers
      const sections = { knowledge: [], skills: [], attitude: [] };
      const keyMap = [
        { keys: ['知识目标','知识'], field: 'knowledge' },
        { keys: ['技能目标','技能'], field: 'skills' },
        { keys: ['素养目标','素养'], field: 'attitude' },
      ];
      let currentField = null;
      for (const line of text.split('\n')) {
        const clean = line.replace(/[*#]/g,'').trim();
        const matched = keyMap.find(k => k.keys.some(kw => clean.includes(kw)));
        if (matched) { currentField = matched.field; continue; }
        if (currentField && /^\d+[\.\、]/.test(clean)) {
          sections[currentField].push(clean.replace(/^\d+[\.\、]\s*/, ''));
        }
      }
      let inserted = 0;
      for (const [type, items] of Object.entries(sections)) {
        if (!items.length) continue;
        if (!currentProject.blocks.objectives) currentProject.blocks.objectives = { knowledge: [], skills: [], attitude: [] };
        currentProject.blocks.objectives[type].push(...items);
        const container = document.getElementById(`lo-${type}`);
        if (container) container.innerHTML = renderLOItems(type);
        inserted += items.length;
      }
      if (inserted > 0) {
        scheduleAutosave();
        updateBlockStatus('objectives');
        showToast(`已插入 ${inserted} 条学习目标`);
      } else {
        // fallback: insert into first textarea
        insertToFirstField(blockId, text);
      }
      break;
    }

    case 'activities': {
      // Parse lines matching "第X周：..." or numbered bold titles
      const parsed = [];
      const lines = text.split('\n');
      let current = null;
      for (const line of lines) {
        const weekMatch = line.match(/[*#\s]*第(\d+)周[：:](.*)/);
        const boldMatch = line.match(/^\*{2}(.+?)\*{2}/);
        if (weekMatch) {
          if (current) parsed.push(current);
          current = { title: weekMatch[2].trim() || '学习活动', desc: '', week: `第${weekMatch[1]}周`, type: '探究' };
        } else if (boldMatch && !current) {
          if (current) parsed.push(current);
          current = { title: boldMatch[1].trim(), desc: '', week: `第${parsed.length+1}周`, type: '探究' };
        } else if (current && line.trim() && !line.startsWith('#')) {
          const clean = line.replace(/[*#]/g,'').trim();
          if (clean) current.desc += (current.desc ? ' ' : '') + clean;
        }
      }
      if (current) parsed.push(current);

      if (parsed.length > 0) {
        if (!currentProject.blocks.activities) currentProject.blocks.activities = [];
        currentProject.blocks.activities.push(...parsed);
        const list = document.getElementById('activityList');
        if (list) list.innerHTML = renderActivities();
        scheduleAutosave();
        updateBlockStatus('activities');
        showToast(`已插入 ${parsed.length} 个学习活动`);
      } else {
        insertToFirstField(blockId, text);
      }
      break;
    }

    case 'assessment': {
      // Look for dimension patterns in the text
      const dimPattern = /\*{0,2}维度\s*\d+[：:]\s*(.+?)\*{0,2}/g;
      const dims = [];
      let match;
      while ((match = dimPattern.exec(text)) !== null) {
        dims.push(match[1].trim());
      }
      if (dims.length > 0) {
        if (!currentProject.blocks.assessment) currentProject.blocks.assessment = { rubric: [] };
        if (!currentProject.blocks.assessment.rubric) currentProject.blocks.assessment.rubric = [];
        // Parse excellent/good/developing for each dim
        for (const dim of dims) {
          const dimIdx = text.indexOf(dim);
          const segment = text.slice(dimIdx, dimIdx + 400);
          const excellent = segment.match(/优秀[：:]\s*(.+?)(?:\n|良好)/s)?.[1]?.replace(/[*\n]/g,'').trim() || '';
          const good = segment.match(/良好[：:]\s*(.+?)(?:\n|待发展)/s)?.[1]?.replace(/[*\n]/g,'').trim() || '';
          const developing = segment.match(/待发展[：:]\s*(.+?)(?:\n|$)/s)?.[1]?.replace(/[*\n]/g,'').trim() || '';
          currentProject.blocks.assessment.rubric.push({ dimension: dim, excellent, good, developing });
        }
        const tbody = document.querySelector('#rubricTable tbody');
        if (tbody) tbody.innerHTML = renderRubric();
        scheduleAutosave();
        updateBlockStatus('assessment');
        showToast(`已插入 ${dims.length} 个评估维度`);
      } else {
        insertToFirstField(blockId, text);
      }
      break;
    }

    default:
      insertToFirstField(blockId, text);
  }
}

function insertToFirstField(blockId, text) {
  const block = document.getElementById(`block_${blockId}`);
  const firstInput = block?.querySelector('textarea.field-input, input.field-input');
  if (firstInput) {
    firstInput.value = firstInput.value ? firstInput.value + '\n\n' + text : text;
    firstInput.dispatchEvent(new Event('input'));
    showToast('已插入到区块');
  }
}

function copyText(btn) {
  const text = btn.closest('.ai-msg')?.dataset.rawText || '';
  if (!text) return;
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      btn.textContent = '已复制 ✓';
      setTimeout(() => { btn.textContent = '复制'; }, 1500);
    }).catch(() => fallbackCopy(btn, text));
  } else {
    fallbackCopy(btn, text);
  }
}

function fallbackCopy(btn, text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;opacity:0';
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
  btn.textContent = '已复制 ✓';
  setTimeout(() => { btn.textContent = '复制'; }, 1500);
}

// ─── AI API Helpers (OpenAI-compatible format) ────────────────
function buildChatMessages(systemPrompt, messages) {
  return [{ role: 'system', content: systemPrompt }, ...messages];
}

// ─── AI API Call (streaming) ──────────────────────────────────
async function streamAICall(systemPrompt, messages, thinkingEl) {
  const settings = getSettings();
  const model = settings.model || 'qwen-plus';
  const apiKey = getApiKeyForModel(model);
  const cfg = getProviderConfig(model);
  const msgs = document.getElementById('aiMessages');

  const msgDiv = document.createElement('div');
  msgDiv.className = 'ai-msg assistant';
  const bubbleEl = document.createElement('div');
  bubbleEl.className = 'ai-msg-bubble';
  msgDiv.appendChild(bubbleEl);

  try {
    const res = await fetch(cfg.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        max_tokens: 2000,
        messages: buildChatMessages(systemPrompt, messages),
        stream: true,
      }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error?.message || `HTTP ${res.status}`);
    }

    thinkingEl.remove();
    msgs?.appendChild(msgDiv);

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let fullText = '';
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const data = line.slice(6).trim();
        if (data === '[DONE]') break;
        try {
          const event = JSON.parse(data);
          const chunk = event.choices?.[0]?.delta?.content;
          if (chunk) {
            fullText += chunk;
            bubbleEl.innerHTML = formatAIResponse(fullText);
            msgs?.scrollTo({ top: msgs.scrollHeight, behavior: 'auto' });
          }
        } catch { /* ignore SSE parse errors */ }
      }
    }

    msgDiv.innerHTML = `
      <div class="ai-msg-bubble">${formatAIResponse(fullText)}</div>
      <div class="ai-msg-actions">
        <button class="ai-action-btn primary-action" onclick="insertAIResponse(this)">✦ 插入到当前区块</button>
        <button class="ai-action-btn" onclick="copyText(this)">复制</button>
      </div>
      <div class="ai-msg-time">${new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})}</div>
    `;
    msgDiv.dataset.rawText = fullText;
    msgs?.scrollTo({ top: msgs.scrollHeight, behavior: 'smooth' });
    return fullText;

  } catch (e) {
    console.error(`${cfg.name} Stream Error:`, e);
    thinkingEl.remove();
    const fallback = getMockAIResponse(messages[messages.length - 1]?.content || '', activeBlockId);
    const errText = `⚠️ ${cfg.name} 请求出错：${e.message}\n\n请检查 API Key 或网络连接。\n\n以下是模拟响应：\n\n${fallback}`;
    appendAssistantMessage(errText);
    return errText;
  }
}

// Non-streaming call (used by openReview)
async function callAI(systemPrompt, userMessage) {
  const settings = getSettings();
  const model = settings.model || 'qwen-plus';
  const apiKey = getApiKeyForModel(model);
  const cfg = getProviderConfig(model);

  if (!apiKey) return getMockAIResponse(userMessage, activeBlockId);

  try {
    const res = await fetch(cfg.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        max_tokens: 2000,
        messages: buildChatMessages(systemPrompt, [{ role: 'user', content: userMessage }]),
      }),
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error.message);
    return data.choices?.[0]?.message?.content || '抱歉，AI 响应为空，请重试。';
  } catch (e) {
    console.error(`${cfg.name} API Error:`, e);
    return `⚠️ ${cfg.name} 请求出错：${e.message}\n\n${getMockAIResponse(userMessage, activeBlockId)}`;
  }
}

// ─── Mock AI Responses ───────────────────────────────────────
function getMockAIResponse(msg, blockId) {
  const m = msg.toLowerCase();
  const project = currentProject?.name || '本项目';
  const grade = currentProject?.grade || '初中';
  const subjects = currentProject?.subjects?.map(s => s.name).join('、') || '多学科';
  const subjectList = currentProject?.subjects?.map(s => s.name) || [];
  const b = currentProject?.blocks || {};
  const dq = b.dq?.question || '';

  // Compact theme label stripped of generic words
  const theme = project
    .replace(/的|与|和|及|项目|研究|探究|学习|计划|行动|设计|探索|调查/g, '')
    .slice(0, 14) || project;

  // Grade-appropriate student role language
  const gradeRoles = {
    '小学': ['小小研究员', '探索发现者', '小设计师'],
    '初中': ['青年探究者', '问题解决团队', '青年规划师'],
    '高中': ['青年学者', '社会研究团队', '跨学科创新小组'],
    '大学': ['研究团队', '专业实践者', '跨学科顾问'],
  };
  const gradeKey = Object.keys(gradeRoles).find(k => grade.includes(k)) || '初中';
  const role = gradeRoles[gradeKey][0];

  // Bloom's taxonomy verbs by cognitive level, mapped to grade
  const bloomVerbs = {
    '小学': { k: ['识别', '描述', '举例说明'], s: ['运用', '操作', '展示'], a: ['感受', '体验', '愿意参与'] },
    '初中': { k: ['解释', '概括', '比较'], s: ['分析', '运用', '设计初步方案'], a: ['反思', '质疑', '主动探究'] },
    '高中': { k: ['分析', '推断', '评价'], s: ['综合', '构建论证', '批判性评估'], a: ['论证', '辩证思考', '负责任地行动'] },
    '大学': { k: ['批判性分析', '系统评估', '建构理论'], s: ['创新设计', '独立研究', '跨域整合'], a: ['专业判断', '学术诚信', '社会责任'] },
  };
  const bv = bloomVerbs[gradeKey] || bloomVerbs['初中'];

  // Subject-specific knowledge descriptors aligned to new curriculum standards
  const subjectDescriptors = {
    '数学':   { k: `运用统计与概率知识分析数据分布，建立简单数学模型`, s: `收集、整理数据并绘制图表，从数据中提取有效信息` },
    '科学':   { k: `理解相关自然现象的科学原理及其与社会的关联`, s: `设计控制变量的探究实验，规范记录实验数据` },
    '语文':   { k: `掌握调查报告、倡议书等实用文体的写作规范`, s: `综合运用引用、论证等手法清晰表达探究结论` },
    '英语':   { k: `理解相关议题的英文核心文献，提取关键信息`, s: `用目标语言撰写摘要或进行简单的跨文化比较` },
    '历史':   { k: `理解相关历史事件的背景、成因与深远影响`, s: `运用史料实证方法分析历史与现实的关联` },
    '地理':   { k: `解释相关地理要素的空间分布规律及成因`, s: `运用地图、遥感图像等工具进行地理信息分析` },
    '物理':   { k: `理解相关物理原理并能运用公式进行定量分析`, s: `设计并实施物理探究实验，分析误差来源` },
    '化学':   { k: `掌握相关化学反应原理，理解物质的宏观-微观-符号三重表征`, s: `规范进行化学实验操作，评估实验方案的安全性` },
    '生物':   { k: `理解生命体与环境相互作用的基本规律`, s: `运用生物学概念解释观察到的现象，提出可检验假说` },
    '政治':   { k: `理解公民权利与义务、社会治理的基本制度框架`, s: `运用辩证唯物主义方法分析社会问题` },
    '信息技术': { k: `理解数据收集、处理与可视化的基本原理`, s: `编写简单程序或使用专业工具完成数据分析与呈现` },
    '美术':   { k: `理解视觉设计的形式语言（色彩、构图、版式）原理`, s: `运用设计思维创作具有表达力的视觉成果` },
    '音乐':   { k: `理解音乐要素如何传达情感与文化内涵`, s: `通过音乐创作或表演呈现项目核心主题` },
  };

  // ── DQ ──
  if (m.includes('驱动') || m.includes('dq') || m.includes('问题') || blockId === 'dq') {
    return `为"**${project}**"生成的驱动性问题（依据 PBLWorks 黄金标准设计）：

**问题 1（推荐）— 角色定位型**
"作为${role}，我们如何系统地探究${theme}，并提出一套经过实证支持的、能真正改善现状的行动方案？"

> ✅ 符合标准：有明确角色定位、需要持续探究、指向真实产品与受众

**问题 2 — 学科整合型**
"${subjects}分别能为我们理解${theme}贡献哪些独特视角？将这些视角整合后，我们能得出什么单一学科无法揭示的新结论？"

> ✅ 符合标准：突出跨学科必要性、开放性强、激发高阶思维

**问题 3 — 价值冲突型**
"在应对${theme}时，哪些利益群体的需求相互冲突？我们如何在权衡各方利益的基础上，提出兼顾公平与效率的解决方案？"

> ✅ 符合标准：引发价值判断、具有真实社会意义、适合${grade}认知水平

**📌 优质 DQ 自检清单**
- [ ] 是开放性问题，无唯一标准答案
- [ ] 学生需要真正探究才能回答，而非查找现成答案
- [ ] 直接关联本学期核心学习内容
- [ ] 对学生而言有真实意义感
- [ ] 语言难度适合 ${grade} 学段`;
  }

  // ── Objectives ──
  if (m.includes('目标') || m.includes('lo') || blockId === 'objectives') {
    const kItems = subjectList.slice(0, 2).map(s =>
      subjectDescriptors[s]?.k || `${bv.k[0]}${theme}领域的核心概念与学科知识体系`
    );
    if (kItems.length < 2) kItems.push(`${bv.k[1]}${theme}相关的社会问题成因与多元视角`);

    const sItems = subjectList.slice(0, 2).map(s =>
      subjectDescriptors[s]?.s || `运用${s}学科方法对${theme}进行系统分析`
    );
    if (sItems.length < 2) sItems.push(`综合运用访谈、问卷、文献分析等方法收集与处理信息`);

    return `为"**${project}**"（${grade}，${subjects}）生成的三维学习目标：
（基于布鲁姆认知分类法 & 新课标核心素养框架）

**📚 知识目标**（理解层→分析层）
1. 能够${kItems[0]}
2. 能够${kItems[1]}
3. 能够${bv.k[2] || '比较'}不同学科视角对${theme}的解读，识别其异同与互补关系

**🛠 技能目标**（应用层→创造层）
1. 能够${sItems[0]}
2. 能够${sItems[1]}
3. 能够基于调研发现，${bv.s[1] || '设计'}针对${theme}的可行方案，并以清晰结构向目标受众呈现

**💡 素养目标**（新课标核心素养导向）
1. 发展批判性思维：能够${bv.a[1] || '质疑'}信息来源，从证据出发而非凭感觉下结论
2. 提升合作与沟通素养：能在跨角色的小组中有效协商、倾听并整合不同观点
3. 增强社会责任感：${bv.a[2] || '主动探究'}个人行为与${theme}议题之间的关联，并愿意为改变现状承担责任

**📌 目标质量自检**
- [ ] 每条目标含可观察、可评估的行为动词
- [ ] 知识目标与本单元课标要求对应
- [ ] 素养目标可在项目过程中被观察和评估`;
  }

  // ── Overview ──
  if (m.includes('概述') || m.includes('情境') || m.includes('背景') || blockId === 'overview') {
    return `为"**${project}**"撰写的项目概述建议：

**真实情境描述**（建议结构：现实问题 → 复杂性 → 为什么需要探究）

当前，${theme}已成为与${grade}学生生活密切相关且亟待深入理解的真实议题。表面上看，这一问题有简单答案；但当我们运用${subjects}等多学科视角深入审视，会发现它背后涉及复杂的系统性因素与利益关系。本项目旨在将课堂学习与真实社会问题相连接，引导学生以${role}的身份，通过持续探究形成有深度、有证据支持的洞见与行动方案。

**真实世界连接**（建议说明：谁在乎这个问题？为什么现在重要？）

${theme}与以下真实领域直接相关：
- **职业场景**：从事${subjectList[0] || '相关领域'}的专业人士每天都在处理这一议题
- **公共政策**：政府和社区机构正在寻找更好的解决路径
- **学生自身**：作为社区成员，学生的认知和行动本身就能产生真实影响

💡 **完善建议**：加入1-2个本地真实数据或新闻事件，让情境从"抽象议题"变成"身边正在发生的事"，能大幅提升学生的探究动机。`;
  }

  // ── Activities ──
  if (m.includes('活动') || m.includes('序列') || m.includes('过程') || blockId === 'activities') {
    const weekCount = parseInt(b.info?.duration?.match(/\d+/)?.[0] || '4');
    const weeks = Math.max(weekCount, 4);
    const dqRef = dq ? `"${dq.slice(0, 25)}…"` : `项目核心驱动问题`;

    return `为"**${project}**"设计的 ${weeks} 周活动序列：
（基于 UbD 逆向设计 & PBLWorks 持续探究原则）

**第1周：启动与问题建构**
- 情境导入：通过真实案例（新闻、纪录片、实地观察）呈现${theme}的复杂性
- 发布驱动性问题 ${dqRef}，引导学生记录初始想法（"我已知道…/我想知道…/我想探究…"）
- 各组制定探究计划，明确分工与里程碑；教师发布评估量规
- **形成性评估**：探究计划书 + 教师一对一确认

**第2周：深度调查与证据收集**
- 分组实施调研计划（访谈、问卷、实验、文献查阅等，至少2种方法）
- ${subjects}教师分别嵌入各自学科的核心内容指导（非孤立授课，而是"需要知道时教"）
- 各组维护调研日志，每天记录发现与疑问
- **形成性评估**：期末阶段性汇报（5分钟/组）+ 同伴提问

**第3周：分析综合与方案迭代**
- 整理调研数据，运用${subjectList[0] || '多学科'}分析工具提炼核心发现
- 各组提出初步方案，接受来自同伴和教师的批判性反馈
- 根据反馈明确修订方向，进行第二轮迭代
- **形成性评估**：同伴互评量规（依据终结性量规标准）

**第4周：成果精制与公开展示**
- 制作最终成果，确保面向真实受众（非仅老师）
- 举办正式展示活动，邀请校外嘉宾（相关领域专业人士/社区代表）参与评审
- 展示后：全班集体反思（"我学到了什么？我会怎么改进？PBL让我有什么收获？"）
- **终结性评估**：按量规评分 + 学生自评`;
  }

  // ── Assessment ──
  if (m.includes('量规') || m.includes('评估') || m.includes('rubric') || blockId === 'assessment') {
    return `为"**${project}**"补充的专业评估量规维度：
（基于评估促学习 Assessment for Learning 原则）

**维度：探究与证据质量**
- **优秀（4分）**：主动提出有深度的子问题；调研方法多元且互相印证；所有结论均有可追溯的证据支撑；能识别证据的局限性
- **良好（3分）**：调研方法合理，主要结论有据可查；基本能区分事实与推断
- **待发展（1-2分）**：调研停留于表面信息；结论缺乏证据支撑或直接依赖未经核实的来源

**维度：跨学科综合思维**
- **优秀（4分）**：清晰呈现${subjects}各学科视角的独特贡献；能解释"为何这个问题需要多学科视角"；整合后产生单学科无法得出的新洞见
- **良好（3分）**：体现了跨学科视角，各学科贡献基本清晰
- **待发展（1-2分）**：学科内容并列堆砌，未能真正整合

**维度：批判性思维与修订**
- **优秀（4分）**：主动寻求并有效整合反馈；有据可查地对方案进行了实质性迭代；能清楚说明修订的理由
- **良好（3分）**：接受反馈并进行了一定修订
- **待发展（1-2分）**：对反馈回应表面；修订流于形式

**维度：成果表达与公众影响力**
- **优秀（4分）**：成果结构严密，论证有力；语言/视觉设计精准面向目标受众；展示后受众能说出被打动的具体理由
- **良好（3分）**：成果逻辑清楚，能有效传递核心信息
- **待发展（1-2分）**：表达混乱或明显与受众脱节

💡 **实施建议**：在第1周即向学生公开完整量规，让评估标准成为学生自我监控的工具，而非仅作为最终打分依据。`;
  }

  // ── Product ──
  if (m.includes('产品') || m.includes('成果') || m.includes('展示') || blockId === 'product') {
    return `为"**${project}**"规划的最终产品与展示方案：
（依据 PBLWorks 黄金标准：真实性 + 公开展示）

**成果形式推荐（按探究导向分类）**

| 项目导向 | 推荐成果形式 | 核心价值 |
|---------|------------|---------|
| 调研分析型 | 研究报告 + 数据可视化看板 | 严谨性与说服力 |
| 方案设计型 | 可交互原型 + 提案汇报 | 创新性与可行性 |
| 社区倡导型 | 纪录短片 + 公开倡议活动 | 传播力与社会影响 |
| 艺术表达型 | 展览/装置/演出 + 创作说明 | 情感表达与审美深度 |

**真实受众设计原则**（PBLWorks 黄金标准核心要求）

真实受众≠"给老师看"。建议为"**${project}**"选择以下受众之一：
- 对${theme}有决策权的机构（学校管理层、社区委员会、政府部门）
- 直接受${theme}影响的群体（社区居民、同龄人、家长群体）
- 领域专业人士（行业从业者、高校研究者）

**展示质量保障**
1. 展示前：至少一次面向非本班听众的"模拟展示"获取外部反馈
2. 展示中：设置真实的问答环节（而非走过场），评审者提出有深度的问题
3. 展示后：保留成果用于后续年级参考，让工作具有持续价值`;
  }

  // ── Resources ──
  if (m.includes('资源') || m.includes('材料') || m.includes('工具') || blockId === 'resources') {
    const hasIT = subjectList.includes('信息技术');
    const hasMath = subjectList.includes('数学') || subjectList.includes('科学');
    const digitalRec = hasIT || hasMath
      ? 'Python/Excel（数据分析）、Tableau Public（数据可视化）、问卷星（调查）、腾讯文档（协作）'
      : 'Canva（视觉设计）、问卷星（调查）、腾讯文档（协作写作）、Scratch（互动展示）';

    return `为"**${project}**"整理的所需资源清单：

**探究工具与记录材料**
- 调研记录：访谈提纲模板、田野笔记本、半结构化问卷设计指引
- 数据处理：数据编码表、亲和图（Affinity Diagram）工作纸
- 反思工具：每周学习日志模板、同伴反馈量规卡

**数字平台推荐**
- 协作与写作：腾讯文档 / Notion（团队知识库）
- 数据分析：${digitalRec}
- 成果展示：Canva / PowerPoint / 视频剪辑工具（剪映）

**校外专家资源获取路径**
1. **行业从业者**：通过学生家长网络邀请${theme}相关领域从业者开展20分钟线上访谈
2. **高校资源**：联系本地高校相关院系，邀请在读研究生担任"项目顾问"（成本低、效果好）
3. **政府开放数据**：国家统计局、各省市政府数据开放平台（提供可信一手数据）
4. **社区组织**：街道办事处、NGO、行业协会等往往愿意为学生项目提供支持

**教师支持建议**
- 建立"资源联络人"制度：指定一名教师专门对接校外资源
- 提前2-3周联系校外嘉宾，确认时间与参与形式`;
  }

  // ── Info ──
  if (blockId === 'info' || m.includes('课时') || m.includes('规划') || m.includes('安排')) {
    const timeRec = grade.includes('小学')
      ? '3-4 周 / 每周 3-4 课时 / 合计约 12-16 课时\n课外自主探究时间：每周约 1-2 小时（需家长知情配合）'
      : grade.includes('初中')
      ? '4-5 周 / 每周 4-5 课时 / 合计约 16-25 课时\n课外自主探究时间：每周约 2-3 小时'
      : '4-6 周 / 每周 3-4 课时 / 合计约 16-24 课时\n课外自主探究时间：每周约 3-4 小时（含文献阅读）';

    return `为"**${project}**"规划的项目基本信息建议：

**课时规划**
${timeRec}

> ⚠️ 注意：课时不足是 PBL 质量最常见的杀手。宁可减少活动数量，也要保证每个阶段有足够的探究时间。

**跨学科协作机制**
- **主导学科**：${subjectList[0] || '综合实践'}（负责项目整体推进与驱动性问题）
- **协作学科**：${subjectList.slice(1).join('、') || '建议至少引入1门协作学科'}
- **教师团队建议**：
  1. 项目启动前，全体涉及学科教师开展1次联合备课（明确各学科的贡献节点与评估权重）
  2. 每周安排1次简短教师碰头（15分钟），同步学生进度与教学调整
  3. 设置"主责教师"负责日常协调，避免责任模糊

**分组建议**
- 每组 4-5 人（过多导致搭便车，过少探究深度受限）
- 推荐**异质分组**：按学业水平、兴趣特长、性格类型混搭，而非按成绩高低
- 组内设置轮换角色：项目经理、首席研究员、数据分析师、成果制作负责人、对外联络人`;
  }

  // ── Review / General ──
  if (m.includes('评审') || m.includes('质量') || m.includes('完整')) {
    const filled = PBL_BLOCKS.filter(bl => checkBlockHasContent(bl.id)).length;
    const pct = Math.round(filled / PBL_BLOCKS.length * 100);
    const hasDQ = checkBlockHasContent('dq');
    const hasObj = checkBlockHasContent('objectives');
    const hasAct = checkBlockHasContent('activities');
    return `对"**${project}**"的 PBL 设计质量评审：
（参照 PBLWorks 黄金标准 7 项指标）

**完成度评估**：${pct}%（${filled}/${PBL_BLOCKS.length} 个区块已填写）

**黄金标准逐项检核**
| 标准 | 状态 | 建议 |
|------|------|------|
| ① 挑战性问题（DQ） | ${hasDQ ? '✅ 已填写' : '❌ 缺失'} | ${hasDQ ? `检查是否开放、真实、需要高阶思维` : '优先完成，这是整个项目设计的核心锚点'} |
| ② 持续探究 | ${hasAct ? '⚠️ 请检查' : '❌ 缺失'} | 确认活动序列中有跨周的递进式探究，非单次任务 |
| ③ 真实性 | ⚠️ 请检查 | 情境是否源自真实问题？成果是否面向真实受众？ |
| ④ 学生话语权 | ⚠️ 请检查 | 学生是否在调研方式、方案方向、成果形式上有选择空间？ |
| ⑤ 反思 | ❌ 待设计 | 建议在活动中加入结构化反思节点（日志/讨论/量规自评） |
| ⑥ 批判与修订 | ❌ 待设计 | 是否有中期展示+反馈+修订的迭代循环？ |
| ⑦ 公开展示 | ${checkBlockHasContent('product') ? '⚠️ 请确认' : '❌ 待规划'} | 展示受众是否为真实的校外人士？ |

**优先改进建议**
1. ${!hasDQ ? '🔴 立即完善驱动性问题——它决定整个项目的探究方向' : '🟡 检查 DQ 是否真正开放、需要探究（而非查资料可得）'}
2. ${!hasObj ? '🔴 补充三维学习目标——用布鲁姆动词确保可评估性' : '🟡 检查学习目标是否与评估量规形成直接对应'}
3. 🟡 在活动设计中明确加入"批判与修订"环节（同伴反馈 + 方案迭代）`;
  }

  // ── Default ──
  return `关于"**${project}**"的 PBL 设计建议：

**基于 PBLWorks 黄金标准的核心建议**

**1. 真实性是基础**
${grade}学生最能被真正"不知道答案"的真实问题激励。检查你的驱动性问题：学生是否可以通过简单搜索得到答案？如果可以，需要重新设计。

**2. 跨学科要有机而非拼凑**
${subjects}各有独特的认识论和方法论——建议为每个学科明确一个"非它不可"的核心任务：什么问题只用${subjectList[0] || '该学科'}视角无法解答？这个问题就是跨学科整合的切入点。

**3. 学生话语权决定参与深度**
在以下三个维度给学生真实选择：
- **探究方向**：允许各组在 DQ 框架内选择自己的子问题
- **调研方法**：访谈/问卷/实验/文献分析，由学生决定组合
- **成果形式**：在教师设定的受众范围内，学生选择如何呈现

**4. 评估要前置**
在项目第1天即向学生公开完整量规，让评估成为学习导航工具，而非终点的裁判。

有特定方面想深入讨论吗？`;
}

// ─── Review ──────────────────────────────────────────────────
async function openReview() {
  document.getElementById('reviewModal').style.display = 'flex';
  const body = document.getElementById('reviewBody');
  body.innerHTML = `<div class="review-loading"><div class="spinner"></div><p>AI 正在评审你的 PBL 方案…</p></div>`;

  await new Promise(r => setTimeout(r, 2000)); // Simulate thinking

  const settings = getSettings();
  let reviewData;

  if (getApiKeyForModel(settings.model || 'qwen-plus')) {
    const context = buildAIContext();
    const response = await callAI(context, `请对当前完整的 PBL 方案进行全面评审，以 JSON 格式返回，字段：score(总分0-100), grade("优秀"/"良好"/"待改进"), dimensions(数组，每项含name/score/maxScore/comment), suggestions(建议数组，每项含icon和text)。只返回JSON，不要其他文字。`);
    try {
      const cleaned = response.replace(/```json|```/g,'').trim();
      reviewData = JSON.parse(cleaned);
    } catch { reviewData = getMockReview(); }
  } else {
    reviewData = getMockReview();
  }

  renderReview(body, reviewData);
}

function getMockReview() {
  const project = currentProject?.name || '本项目';
  const grade = currentProject?.grade || '初中';
  const subjects = currentProject?.subjects?.map(s => s.name).join('、') || '多学科';
  const dq = currentProject?.blocks?.dq?.question || '';
  const theme = project.replace(/的|与|和|及|项目|研究|探究|学习|计划|行动|设计|探索/g, '').slice(0, 10) || project;

  // Score based on actual content filled
  const filledCount = PBL_BLOCKS.filter(b => checkBlockHasContent(b.id)).length;
  const baseScore = 50 + filledCount * 7;
  const dqBonus = dq && dq.length > 15 ? 5 : 0;
  const score = Math.min(98, baseScore + dqBonus);
  const gradeLabel = score >= 90 ? '优秀' : score >= 75 ? '良好' : '待改进';

  const hasDQ = checkBlockHasContent('dq');
  const hasObjectives = checkBlockHasContent('objectives');
  const hasActivities = checkBlockHasContent('activities');
  const hasAssessment = checkBlockHasContent('assessment');

  return {
    score,
    grade: gradeLabel,
    dimensions: [
      {
        name: '驱动性问题质量',
        score: hasDQ ? (dq.length > 30 ? 17 : 13) : 6,
        maxScore: 20,
        comment: hasDQ
          ? `问题"${dq.slice(0,20)}…"具有探究方向，建议检查是否有明确的角色定位和真实情境指向`
          : '尚未填写驱动性问题，这是 PBL 设计的核心，请优先完成',
      },
      {
        name: '学习目标清晰度',
        score: hasObjectives ? 16 : 7,
        maxScore: 20,
        comment: hasObjectives
          ? '三维目标结构完整，建议检查每条目标是否以可观察的行为动词开头（如"能够分析"、"理解…原理"）'
          : '学习目标尚未填写，建议按知识/技能/素养三维框架分别设计',
      },
      {
        name: '跨学科融合深度',
        score: currentProject?.subjects?.length >= 2 ? 15 : 9,
        maxScore: 20,
        comment: currentProject?.subjects?.length >= 2
          ? `已涉及${subjects}，建议在活动设计中明确每个学科"不可缺少"的理由，避免简单并列`
          : '目前学科较单一，PBL 的价值在于真实问题需要多学科协同，建议引入 1-2 个协作学科',
      },
      {
        name: '学段适配性',
        score: hasActivities ? 16 : 10,
        maxScore: 20,
        comment: hasActivities
          ? `活动序列已有雏形，建议对照${grade}认知发展特征，确认任务复杂度和自主度是否匹配`
          : '探究活动尚未设计，建议规划清晰的周度活动序列和里程碑节点',
      },
      {
        name: '评估方案完整性',
        score: hasAssessment ? 15 : 7,
        maxScore: 20,
        comment: hasAssessment
          ? '评估量规已建立，建议补充形成性评估节点（如每周反思日志或同伴互评），而非仅有终结性评估'
          : '评估方案尚未填写，建议设计至少 3-4 个评估维度的量规，并说明形成性评估安排',
      },
    ],
    suggestions: [
      {
        icon: '💡',
        text: hasDQ
          ? `驱动性问题可进一步加强角色定位，让学生以"${grade}${theme}研究者"的身份进入探究，增强代入感`
          : `优先撰写驱动性问题——一个好的 DQ 能让整个项目设计思路更清晰`,
      },
      {
        icon: '🎯',
        text: `学习目标中的素养目标建议具体化，例如"培养批判性思维"可改为"能够质疑信息来源并从多角度验证结论"`,
      },
      {
        icon: '🔗',
        text: `${subjects}的学科贡献建议在活动设计中体现：哪一步非${currentProject?.subjects?.[0]?.name || '该学科'}知识不可？把这一点写清楚`,
      },
      {
        icon: '📊',
        text: `建议在每周活动结束时设计一个简短的形成性评估节点（如 5 分钟反思卡或小组进度自评），帮助学生及时调整方向`,
      },
    ],
  };
}

function renderReview(body, data) {
  const colors = ['#6366F1','#10B981','#3B82F6','#F59E0B','#EC4899'];
  body.innerHTML = `
    <div class="review-score-header">
      <div class="review-score-num">${data.score}</div>
      <div class="review-score-label">综合 PBL 设计评分（满分 100）</div>
      <div class="review-grade">${data.grade}</div>
    </div>
    <div class="review-dims">
      ${data.dimensions.map((d,i) => `
        <div class="review-dim">
          <div class="review-dim-header">
            <span class="review-dim-name">${d.name}</span>
            <span class="review-dim-score">${d.score} / ${d.maxScore}</span>
          </div>
          <div class="review-dim-bar">
            <div class="review-dim-fill" style="background:${colors[i]};width:${(d.score/d.maxScore*100)}%"></div>
          </div>
          <div class="review-dim-comment">${d.comment}</div>
        </div>
      `).join('')}
    </div>
    <div class="review-suggestions">
      <h4>改进建议</h4>
      ${data.suggestions.map(s => `
        <div class="suggestion-item">
          <span class="suggestion-icon">${s.icon}</span>
          <span>${s.text}</span>
        </div>
      `).join('')}
    </div>
  `;
}

// ─── Export ──────────────────────────────────────────────────
function exportProject() {
  const content = buildExportContent();
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${currentProject?.name || 'PBL项目'}.md`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('项目已导出为 Markdown 文档');
}

function buildExportContent() {
  const p = currentProject;
  const b = p?.blocks || {};
  const now = new Date().toLocaleDateString('zh-CN');
  return `# ${p?.name || '未命名项目'}

**学段：** ${p?.grade}  
**涉及学科：** ${p?.subjects?.map(s=>s.name).join('、')}  
**导出日期：** ${now}

---

## 驱动性问题

> ${b.dq?.question || '（未填写）'}

## 项目概述

${b.overview?.context || '（未填写）'}

**真实世界连接：** ${b.overview?.realWorld || '（未填写）'}

## 学习目标

### 知识目标
${(b.objectives?.knowledge||[]).map((i,n)=>`${n+1}. ${i}`).join('\n')||'（未填写）'}

### 技能目标
${(b.objectives?.skills||[]).map((i,n)=>`${n+1}. ${i}`).join('\n')||'（未填写）'}

### 素养目标
${(b.objectives?.attitude||[]).map((i,n)=>`${n+1}. ${i}`).join('\n')||'（未填写）'}

## 探究过程

${(b.activities||[]).map((a,i)=>`**${i+1}. ${a.title}**（${a.week}）\n${a.desc}`).join('\n\n')||'（未填写）'}

## 评估量规

| 评估维度 | 优秀（4分）| 良好（3分）| 待发展（1-2分）|
|---------|-----------|-----------|--------------|
${(b.assessment?.rubric||[]).map(r=>`| ${r.dimension} | ${r.excellent} | ${r.good} | ${r.developing} |`).join('\n')}

## 最终产品与展示

**成果形式：** ${b.product?.type || '（未填写）'}  
**目标受众：** ${b.product?.audience || '（未填写）'}  
**展示安排：** ${b.product?.event || '（未填写）'}

---
*由 PBL Studio AI 生成*
`;
}

// ─── Settings ────────────────────────────────────────────────
function openSettings() {
  loadSettingsUI();
  document.getElementById('settingsModal').style.display = 'flex';
}

function loadSettingsUI() {
  const s = getSettings();
  const modelInput = document.getElementById('modelSelect');
  const apiInput = document.getElementById('apiKeyInput');
  if (!modelInput) return;

  // Restore saved model selection
  const savedModel = s.model || 'qwen-plus';
  modelInput.value = savedModel;

  // Show the key for the currently selected provider
  if (apiInput) {
    apiInput.value = getApiKeyForModel(savedModel);
    apiInput.placeholder = getProviderConfig(savedModel)?.keyHint || 'sk-...';
  }
}

function onModelSelectChange() {
  const model = document.getElementById('modelSelect')?.value;
  const apiInput = document.getElementById('apiKeyInput');
  if (!apiInput || !model) return;
  const s = getSettings();
  const provider = getProviderFromModel(model);
  // Switch displayed key to the one saved for this provider
  apiInput.value = s.keys?.[provider] || '';
  apiInput.placeholder = getProviderConfig(model)?.keyHint || 'sk-...';
}

async function saveSettings() {
  const apiKey = document.getElementById('apiKeyInput')?.value.trim();
  const model = document.getElementById('modelSelect')?.value || 'qwen-plus';
  const provider = getProviderFromModel(model);
  const cfg = getProviderConfig(model);

  if (apiKey && !apiKey.startsWith('sk-')) {
    showToast(`⚠️ ${cfg.name} Key 格式不正确，应以 sk- 开头`);
    return;
  }

  // Save key immediately — don't block on verification
  const s = getSettings();
  const keys = s.keys || {};
  if (apiKey) keys[provider] = apiKey;
  else delete keys[provider];
  saveSettingsData({ ...s, keys, model });

  closeModal('settingsModal');
  showToast(`${cfg.name} 设置已保存，正在验证连通性…`);

  const tag = document.querySelector('.ai-model-tag');
  if (tag) tag.textContent = model;

  // Async verify — only for feedback, does not affect the saved key
  if (apiKey) {
    const ok = await verifyApiKey(apiKey, model);
    showToast(ok
      ? `✅ ${cfg.name} 连接验证通过，AI 功能已激活 ✦`
      : `⚠️ ${cfg.name} 验证失败，Key 已保存但请检查是否正确`
    );
  }
}

async function verifyApiKey(apiKey, model) {
  const cfg = getProviderConfig(model);
  try {
    const res = await fetch(cfg.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        max_tokens: 10,
        messages: [{ role: 'user', content: 'hi' }],
      }),
    });
    const data = await res.json();
    return !data.error;
  } catch {
    return false;
  }
}

// ─── Utils ───────────────────────────────────────────────────
function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.style.display = 'none';
}

function showToast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2800);
}

// Close modals on backdrop click
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.style.display = 'none';
  }
});
