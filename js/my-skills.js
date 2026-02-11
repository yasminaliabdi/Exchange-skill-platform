// ===== MY SKILLS PAGE LOGIC =====

document.addEventListener('DOMContentLoaded', async () => {
  // Check authentication
  if (!window.app.requireAuth()) return;

  const mySkillsGrid = document.getElementById('mySkillsGrid');
  const emptyState = document.getElementById('emptyState');

  // Load user's skills
  async function loadMySkills() {
    try {
      const skills = await window.app.api.getSkills({ userId: window.app.currentUser.id });
      
      if (!skills || skills.length === 0) {
        mySkillsGrid.style.display = 'none';
        emptyState.style.display = 'block';
        return;
      }
      
      mySkillsGrid.style.display = 'grid';
      emptyState.style.display = 'none';
      
      mySkillsGrid.innerHTML = skills.map(skill => `
        <div class="card skill-card">
          <div class="skill-header">
            <div class="skill-avatar" style="background: linear-gradient(145deg, #2563eb, #38bdf8);">
              <i class="fas fa-code"></i>
            </div>
            <div class="skill-info">
              <h3 class="skill-title">${skill.title}</h3>
              <span class="skill-category">${skill.category}</span>
            </div>
          </div>
          <p style="color: #475569;">${skill.description.substring(0, 100)}${skill.description.length > 100 ? '...' : ''}</p>
          <div class="skill-meta">
            <span><i class="fas fa-clock"></i> ${skill.availability}</span>
            <span><i class="fas fa-location-dot"></i> ${skill.location || 'Remote'}</span>
          </div>
          <div class="skill-actions">
            <button class="btn btn-sm edit-skill" data-id="${skill.id}">
              <i class="fas fa-edit"></i> Edit
            </button>
            <button class="btn btn-outline btn-sm delete-skill" data-id="${skill.id}">
              <i class="fas fa-trash"></i> Delete
            </button>
            <a href="/exchanges.html?skill=${skill.id}" class="btn btn-outline btn-sm">
              <i class="fas fa-arrows-spin"></i> Requests
            </a>
          </div>
          <div class="skill-meta" style="font-size: 0.75rem; color: #94a3b8;">
            <span><i class="fas fa-calendar"></i> Posted ${window.app.timeAgo(skill.createdAt)}</span>
          </div>
        </div>
      `).join('');
      
      // Attach event listeners
      document.querySelectorAll('.edit-skill').forEach(btn => {
        btn.addEventListener('click', () => openEditModal(btn.dataset.id));
      });
      
      document.querySelectorAll('.delete-skill').forEach(btn => {
        btn.addEventListener('click', () => confirmDelete(btn.dataset.id));
      });
      
    } catch (error) {
      console.error('Failed to load skills:', error);
      mySkillsGrid.innerHTML = `
        <div style="grid-column: span 3; text-align: center; padding: 3rem; color: #dc2626;">
          <i class="fas fa-exclamation-triangle fa-3x"></i>
          <p style="margin-top: 1rem;">Failed to load your skills. Please refresh.</p>
        </div>
      `;
    }
  }

  // Open edit modal with skill data
  window.openEditModal = async function(skillId) {
    try {
      const skill = await window.app.api.getSkill(skillId);
      
      document.getElementById('editSkillId').value = skill.id;
      document.getElementById('editTitle').value = skill.title;
      document.getElementById('editCategory').value = skill.category;
      document.getElementById('editDescription').value = skill.description;
      document.getElementById('editAvailability').value = skill.availability;
      document.getElementById('editLocation').value = skill.location || '';
      
      document.getElementById('editSkillModal').style.display = 'flex';
    } catch (error) {
      console.error('Failed to load skill details:', error);
      window.app.showToast('Failed to load skill details', 'error');
    }
  };

  // Close edit modal
  window.closeEditModal = function() {
    document.getElementById('editSkillModal').style.display = 'none';
  };

  // Handle edit form submission
  document.getElementById('editSkillForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const skillId = document.getElementById('editSkillId').value;
    
    try {
      await window.app.api.updateSkill(skillId, {
        title: document.getElementById('editTitle').value,
        category: document.getElementById('editCategory').value,
        description: document.getElementById('editDescription').value,
        availability: document.getElementById('editAvailability').value,
        location: document.getElementById('editLocation').value
      });
      
      window.app.showToast('Skill updated successfully!');
      closeEditModal();
      loadMySkills(); // Reload the list
      
    } catch (error) {
      console.error('Failed to update skill:', error);
      window.app.showToast('Failed to update skill', 'error');
    }
  });

  // Confirm delete
  function confirmDelete(skillId) {
    window.app.showModal('Are you sure you want to delete this skill? This action cannot be undone.', async () => {
      try {
        await window.app.api.deleteSkill(skillId);
        window.app.showToast('Skill deleted successfully!');
        loadMySkills(); // Reload the list
      } catch (error) {
        console.error('Failed to delete skill:', error);
        window.app.showToast('Failed to delete skill', 'error');
      }
    });
  }

  // Initial load
  await loadMySkills();
});