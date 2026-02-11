// ===== BROWSE SKILLS PAGE LOGIC =====

document.addEventListener('DOMContentLoaded', async () => {
  // DOM Elements
  const skillsGrid = document.getElementById('skillsGrid');
  const skillsCount = document.getElementById('skillsCount');
  const emptyState = document.getElementById('emptyState');
  const searchInput = document.getElementById('searchInput');
  const categoryFilter = document.getElementById('categoryFilter');
  const searchBtn = document.getElementById('searchBtn');
  const clearFilters = document.getElementById('clearFilters');

  let allSkills = [];
  let filteredSkills = [];

  // Load skills from API
  async function loadSkills() {
    try {
      skillsGrid.innerHTML = `
        <div class="text-center" style="grid-column: span 3; padding: 3rem;">
          <i class="fas fa-spinner fa-spin fa-3x" style="color: #1d4ed8;"></i>
          <p style="margin-top: 1rem; color: #475569;">Loading skills...</p>
        </div>
      `;
      
      allSkills = await window.app.api.getSkills();
      
      // Populate with user details
      allSkills = allSkills.map(skill => ({
        ...skill,
        user: window.app.MockDB.users.find(u => u.id === skill.userId) || { name: 'Anonymous', id: 0 }
      }));
      
      renderSkills(allSkills);
    } catch (error) {
      console.error('Failed to load skills:', error);
      skillsGrid.innerHTML = `
        <div style="grid-column: span 3; text-align: center; padding: 3rem; color: #dc2626;">
          <i class="fas fa-exclamation-triangle fa-3x"></i>
          <p style="margin-top: 1rem;">Failed to load skills. Please refresh the page.</p>
        </div>
      `;
    }
  }

  // Render skills to grid
  function renderSkills(skills) {
    filteredSkills = skills;
    
    if (!skills || skills.length === 0) {
      skillsGrid.style.display = 'none';
      emptyState.style.display = 'block';
      skillsCount.textContent = '0 skills available';
      return;
    }
    
    skillsGrid.style.display = 'grid';
    emptyState.style.display = 'none';
    skillsCount.textContent = `${skills.length} skill${skills.length !== 1 ? 's' : ''} available`;
    
    skillsGrid.innerHTML = skills.map(skill => {
      const initial = skill.user?.name?.charAt(0).toUpperCase() || 'U';
      const isOwner = window.app.currentUser && window.app.currentUser.id === skill.userId;
      
      return `
        <div class="card skill-card">
          <div class="skill-header">
            <div class="skill-avatar">${initial}</div>
            <div class="skill-info">
              <h3 class="skill-title">${skill.title}</h3>
              <span class="skill-category">${skill.category || 'General'}</span>
            </div>
          </div>
          <p style="color: #475569; min-height: 60px;">
            ${skill.description.length > 120 ? skill.description.substring(0, 120) + '...' : skill.description}
          </p>
          <div class="skill-meta">
            <span><i class="fas fa-user"></i> ${skill.user?.name || 'User'}</span>
            <span><i class="fas fa-clock"></i> ${skill.availability || 'Flexible'}</span>
            ${skill.location ? `<span><i class="fas fa-location-dot"></i> ${skill.location}</span>` : ''}
          </div>
          <div class="skill-actions">
            <button class="btn btn-sm view-skill" data-id="${skill.id}">
              <i class="fas fa-eye"></i> Details
            </button>
            ${!isOwner && window.app.currentUser ? 
              `<button class="btn btn-outline btn-sm request-skill" data-id="${skill.id}" data-user="${skill.userId}">
                <i class="fas fa-handshake"></i> Request
              </button>` : 
              isOwner ? 
              `<span class="badge" style="background: #dbeafe;">Your Skill</span>` : 
              !window.app.currentUser ?
              `<button class="btn btn-outline btn-sm" onclick="window.location.href='/login.html'">
                <i class="fas fa-sign-in-alt"></i> Login to Request
              </button>` : ''
            }
          </div>
          <div class="skill-meta" style="font-size: 0.75rem; color: #94a3b8; margin-top: 0.3rem;">
            <span><i class="fas fa-calendar"></i> Posted ${window.app.timeAgo(skill.createdAt)}</span>
          </div>
        </div>
      `;
    }).join('');
    
    // Attach event listeners
    document.querySelectorAll('.view-skill').forEach(btn => {
      btn.addEventListener('click', () => viewSkillDetails(btn.dataset.id));
    });
    
    document.querySelectorAll('.request-skill').forEach(btn => {
      btn.addEventListener('click', () => requestSkill(btn.dataset.id, btn.dataset.user));
    });
  }

  // Filter skills based on search and category
  function filterSkills() {
    const searchTerm = searchInput.value.toLowerCase();
    const category = categoryFilter.value;
    
    let filtered = [...allSkills];
    
    if (searchTerm) {
      filtered = filtered.filter(s => 
        s.title.toLowerCase().includes(searchTerm) || 
        s.description.toLowerCase().includes(searchTerm)
      );
    }
    
    if (category) {
      filtered = filtered.filter(s => s.category === category);
    }
    
    renderSkills(filtered);
  }

  // View skill details modal
  function viewSkillDetails(skillId) {
    const skill = allSkills.find(s => s.id === parseInt(skillId));
    if (!skill) return;
    
    const modal = document.getElementById('confirmModal');
    const modalMessage = document.getElementById('modalMessage');
    const confirmBtn = document.getElementById('modalConfirm');
    const cancelBtn = document.getElementById('modalCancel');
    
    modalMessage.innerHTML = `
      <div style="text-align: left;">
        <h3 style="margin-bottom: 0.5rem; color: #0b2b4a;">${skill.title}</h3>
        <p style="margin-bottom: 1rem; color: #475569;">${skill.description}</p>
        <div style="background: #f8fafc; padding: 1rem; border-radius: 16px;">
          <p><strong>👤 Provider:</strong> ${skill.user?.name || 'Anonymous'}</p>
          <p><strong>📅 Availability:</strong> ${skill.availability || 'Flexible'}</p>
          ${skill.location ? `<p><strong>📍 Location:</strong> ${skill.location}</p>` : ''}
          <p><strong>🏷️ Category:</strong> ${skill.category || 'General'}</p>
          <p><strong>⏰ Posted:</strong> ${window.app.timeAgo(skill.createdAt)}</p>
        </div>
      </div>
    `;
    
    confirmBtn.textContent = 'Request Exchange';
    confirmBtn.style.background = '#1d4ed8';
    cancelBtn.textContent = 'Close';
    
    modal.style.display = 'flex';
    
    const handleConfirm = () => {
      if (!window.app.currentUser) {
        window.location.href = '/login.html';
      } else {
        requestSkill(skill.id, skill.userId);
      }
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
    
    // Click outside to close
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.style.display = 'none';
        confirmBtn.removeEventListener('click', handleConfirm);
        cancelBtn.removeEventListener('click', handleCancel);
      }
    });
  }

  // Request a skill exchange
  async function requestSkill(skillId, ownerId) {
    if (!window.app.currentUser) {
      window.location.href = '/login.html';
      return;
    }
    
    if (window.app.currentUser.id === parseInt(ownerId)) {
      window.app.showToast('You cannot request your own skill', 'error');
      return;
    }
    
    // Simple prompt for message
    const message = prompt('Send a message to the skill owner:', `Hi! I'm interested in exchanging skills.`);
    
    if (message) {
      try {
        await window.app.api.createExchange({
          skillId: parseInt(skillId),
          senderId: window.app.currentUser.id,
          receiverId: parseInt(ownerId),
          message: message
        });
        
        window.app.showToast('Exchange request sent successfully!');
        
        // Redirect to exchanges page after 1.5s
        setTimeout(() => {
          window.location.href = '/exchanges.html';
        }, 1500);
      } catch (error) {
        console.error('Failed to send request:', error);
        window.app.showToast('Failed to send request. Please try again.', 'error');
      }
    }
  }

  // Clear all filters
  function resetFilters() {
    searchInput.value = '';
    categoryFilter.value = '';
    renderSkills(allSkills);
  }

  // Initialize page
  await loadSkills();
  
  // Event listeners
  searchBtn.addEventListener('click', filterSkills);
  clearFilters.addEventListener('click', resetFilters);
  
  // Search on enter key
  searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      filterSkills();
    }
  });
  
  // Category filter change
  categoryFilter.addEventListener('change', filterSkills);
});