// ===== SKILLBARTER MAIN JS =====
// Global state, API, authentication, navigation

const API_BASE = 'http://localhost:3000';
const STORAGE_KEY = 'skillbarter_user';

// ---------- GLOBAL STATE ----------
let currentUser = JSON.parse(localStorage.getItem(STORAGE_KEY)) || null;

// ---------- MOCK DB (for demo without json-server) ----------
// In production, remove this and use real API endpoints
const MockDB = {
  users: [
    { id: 1, name: "Mohamed", email: "m@example.com", password: "123456", bio: "Full-stack developer", location: "Cairo" },
    { id: 2, name: "Aisha", email: "aisha@skill.com", password: "123456", bio: "UI/UX Designer", location: "Lagos" }
  ],
  skills: [
    { id: 1, userId: 1, title: "React.js Development", category: "Programming", description: "I can build responsive web apps with React, Next.js, and Node.js", image: "", availability: "Weekends", location: "Remote", createdAt: Date.now() },
    { id: 2, userId: 2, title: "UI/UX Design", category: "Design", description: "Figma, wireframing, prototyping, user research", image: "", availability: "Evenings", location: "Remote", createdAt: Date.now() },
    { id: 3, userId: 1, title: "Technical Writing", category: "Writing", description: "Documentation, blog posts, tutorials", image: "", availability: "Mondays", location: "Remote", createdAt: Date.now() },
    { id: 4, userId: 2, title: "Digital Marketing", category: "Marketing", description: "SEO, social media, content strategy", image: "", availability: "Tuesdays & Thursdays", location: "Remote", createdAt: Date.now() }
  ],
  exchanges: [
    { id: 1, skillId: 1, senderId: 2, receiverId: 1, status: "pending", message: "Hi! I'd love to learn React. I can teach you UI/UX design in exchange.", createdAt: Date.now() - 86400000 },
    { id: 2, skillId: 2, senderId: 1, receiverId: 2, status: "accepted", message: "Let's exchange! I need help with Figma.", createdAt: Date.now() - 172800000 }
  ]
};

// ---------- API SERVICE (with mock fallback) ----------
const api = {
  // USERS
  async getUsers() {
    return MockDB.users;
  },
  
  async getUser(id) {
    return MockDB.users.find(u => u.id === id);
  },
  
  async createUser(userData) {
    const newUser = { ...userData, id: MockDB.users.length + 1 };
    MockDB.users.push(newUser);
    return newUser;
  },
  
  async updateUser(id, data) {
    const index = MockDB.users.findIndex(u => u.id === id);
    if (index !== -1) {
      MockDB.users[index] = { ...MockDB.users[index], ...data };
      return MockDB.users[index];
    }
    return null;
  },
  
  // SKILLS
  async getSkills(params = {}) {
    let skills = [...MockDB.skills];
    
    // Filter by userId
    if (params.userId) {
      skills = skills.filter(s => s.userId === parseInt(params.userId));
    }
    
    // Search by title or description
    if (params.search) {
      const searchLower = params.search.toLowerCase();
      skills = skills.filter(s => 
        s.title.toLowerCase().includes(searchLower) || 
        s.description.toLowerCase().includes(searchLower)
      );
    }
    
    // Filter by category
    if (params.category) {
      skills = skills.filter(s => s.category === params.category);
    }
    
    // Sort by date (newest first)
    skills.sort((a, b) => b.createdAt - a.createdAt);
    
    return skills;
  },
  
  async getSkill(id) {
    return MockDB.skills.find(s => s.id === parseInt(id));
  },
  
  async createSkill(skillData) {
    const newSkill = { 
      ...skillData, 
      id: MockDB.skills.length + 1,
      createdAt: Date.now()
    };
    MockDB.skills.push(newSkill);
    return newSkill;
  },
  
  async updateSkill(id, data) {
    const index = MockDB.skills.findIndex(s => s.id === parseInt(id));
    if (index !== -1) {
      MockDB.skills[index] = { ...MockDB.skills[index], ...data };
      return MockDB.skills[index];
    }
    return null;
  },
  
  async deleteSkill(id) {
    const index = MockDB.skills.findIndex(s => s.id === parseInt(id));
    if (index !== -1) {
      MockDB.skills.splice(index, 1);
      return true;
    }
    return false;
  },
  
  // EXCHANGES
  async getExchanges(params = {}) {
    let exchanges = [...MockDB.exchanges];
    
    if (params.userId) {
      const uid = parseInt(params.userId);
      exchanges = exchanges.filter(e => e.senderId === uid || e.receiverId === uid);
    }
    
    exchanges.sort((a, b) => b.createdAt - a.createdAt);
    
    // Populate with skill and user details
    return exchanges.map(e => ({
      ...e,
      skill: MockDB.skills.find(s => s.id === e.skillId),
      sender: MockDB.users.find(u => u.id === e.senderId),
      receiver: MockDB.users.find(u => u.id === e.receiverId)
    }));
  },
  
  async createExchange(exchangeData) {
    const newExchange = {
      ...exchangeData,
      id: MockDB.exchanges.length + 1,
      status: 'pending',
      createdAt: Date.now()
    };
    MockDB.exchanges.push(newExchange);
    return newExchange;
  },
  
  async updateExchange(id, data) {
    const index = MockDB.exchanges.findIndex(e => e.id === parseInt(id));
    if (index !== -1) {
      MockDB.exchanges[index] = { ...MockDB.exchanges[index], ...data };
      return MockDB.exchanges[index];
    }
    return null;
  },
  
  async deleteExchange(id) {
    const index = MockDB.exchanges.findIndex(e => e.id === parseInt(id));
    if (index !== -1) {
      MockDB.exchanges.splice(index, 1);
      return true;
    }
    return false;
  }
};

// ---------- AUTH FUNCTIONS ----------
async function login(email, password) {
  const users = await api.getUsers();
  const user = users.find(u => u.email === email && u.password === password);
  
  if (user) {
    const { password, ...safeUser } = user;
    currentUser = safeUser;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(safeUser));
    return { success: true, user: safeUser };
  }
  
  return { success: false, error: 'Invalid email or password' };
}

function logout() {
  currentUser = null;
  localStorage.removeItem(STORAGE_KEY);
  renderNavbar();
  window.location.href = '/';
}

async function register(userData) {
  const users = await api.getUsers();
  const existingUser = users.find(u => u.email === userData.email);
  
  if (existingUser) {
    return { success: false, error: 'Email already registered' };
  }
  
  const newUser = await api.createUser(userData);
  const { password, ...safeUser } = newUser;
  currentUser = safeUser;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(safeUser));
  return { success: true, user: safeUser };
}

// ---------- NAVBAR RENDER ----------
function renderNavbar() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;
  
  const isLoggedIn = !!currentUser;
  
  let html = `
    <a href="/" class="logo">
      <i class="fas fa-handshake"></i> SkillBarter
    </a>
    <ul class="nav-links">
  `;
  
  if (!isLoggedIn) {
    html += `
      <li><a href="/" class="${window.location.pathname === '/' ? 'active' : ''}"><i class="fas fa-home"></i> Home</a></li>
      <li><a href="/about.html" class="${window.location.pathname === '/about.html' ? 'active' : ''}"><i class="fas fa-info-circle"></i> About</a></li>
      <li><a href="/browse.html" class="${window.location.pathname === '/browse.html' ? 'active' : ''}"><i class="fas fa-search"></i> Browse Skills</a></li>
      <li><a href="/login.html" class="btn btn-outline btn-sm"><i class="fas fa-sign-in-alt"></i> Login</a></li>
      <li><a href="/register.html" class="btn btn-sm"><i class="fas fa-user-plus"></i> Register</a></li>
    `;
  } else {
    html += `
      <li><a href="/" class="${window.location.pathname === '/' ? 'active' : ''}"><i class="fas fa-home"></i> Home</a></li>
      <li><a href="/browse.html" class="${window.location.pathname === '/browse.html' ? 'active' : ''}"><i class="fas fa-search"></i> Browse</a></li>
      <li><a href="/post-skill.html" class="${window.location.pathname === '/post-skill.html' ? 'active' : ''}"><i class="fas fa-plus-circle"></i> Post Skill</a></li>
      <li><a href="/my-skills.html" class="${window.location.pathname === '/my-skills.html' ? 'active' : ''}"><i class="fas fa-code"></i> My Skills</a></li>
      <li><a href="/exchanges.html" class="${window.location.pathname === '/exchanges.html' ? 'active' : ''}"><i class="fas fa-arrows-spin"></i> Exchanges</a></li>
      <li class="profile-dropdown">
        <a href="#"><i class="fas fa-user-circle"></i> ${currentUser.name.split(' ')[0]} ▼</a>
        <div class="dropdown-content glass">
          <a href="/profile.html"><i class="fas fa-gear"></i> Profile Settings</a>
          <a href="#" id="logoutBtn"><i class="fas fa-sign-out"></i> Logout</a>
        </div>
      </li>
    `;
  }
  
  html += `</ul>`;
  navbar.innerHTML = html;
  
  // Attach logout handler
  if (isLoggedIn) {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        logout();
      });
    }
  }
}

// ---------- UTILITIES ----------
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  if (!toast) {
    // Create toast if doesn't exist
    const newToast = document.createElement('div');
    newToast.id = 'toast';
    newToast.className = 'toast';
    newToast.style.background = type === 'success' ? '#1e293b' : '#dc2626';
    newToast.textContent = message;
    document.body.appendChild(newToast);
    
    setTimeout(() => {
      newToast.remove();
    }, 3000);
  } else {
    toast.style.background = type === 'success' ? '#1e293b' : '#dc2626';
    toast.textContent = message;
    toast.style.display = 'block';
    
    setTimeout(() => {
      toast.style.display = 'none';
    }, 3000);
  }
}

function showModal(message, onConfirm) {
  const modal = document.getElementById('confirmModal');
  const modalMessage = document.getElementById('modalMessage');
  const confirmBtn = document.getElementById('modalConfirm');
  const cancelBtn = document.getElementById('modalCancel');
  
  if (!modal) return;
  
  modalMessage.textContent = message;
  modal.style.display = 'flex';
  
  const handleConfirm = () => {
    onConfirm();
    modal.style.display = 'none';
    confirmBtn.removeEventListener('click', handleConfirm);
    cancelBtn.removeEventListener('click', handleCancel);
  };
  
  const handleCancel = () => {
    modal.style.display = 'none';
    confirmBtn.removeEventListener('click', handleConfirm);
    cancelBtn.removeEventListener('click', handleCancel);
  };
  
  confirmBtn.addEventListener('click', handleConfirm);
  cancelBtn.addEventListener('click', handleCancel);
  
  // Close modal when clicking outside
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.style.display = 'none';
      confirmBtn.removeEventListener('click', handleConfirm);
      cancelBtn.removeEventListener('click', handleCancel);
    }
  });
}

// Format date relative to now
function timeAgo(timestamp) {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  
  let interval = seconds / 31536000;
  if (interval > 1) return Math.floor(interval) + ' years ago';
  
  interval = seconds / 2592000;
  if (interval > 1) return Math.floor(interval) + ' months ago';
  
  interval = seconds / 86400;
  if (interval > 1) return Math.floor(interval) + ' days ago';
  
  interval = seconds / 3600;
  if (interval > 1) return Math.floor(interval) + ' hours ago';
  
  interval = seconds / 60;
  if (interval > 1) return Math.floor(interval) + ' minutes ago';
  
  return 'just now';
}

// Check authentication and redirect
function requireAuth() {
  if (!currentUser) {
    window.location.href = '/login.html';
    return false;
  }
  return true;
}

// Initialize on every page
document.addEventListener('DOMContentLoaded', () => {
  renderNavbar();
});

// Export for use in other files
window.app = {
  currentUser,
  api,
  login,
  logout,
  register,
  showToast,
  showModal,
  timeAgo,
  requireAuth
};