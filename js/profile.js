// ===== PROFILE PAGE LOGIC =====

document.addEventListener('DOMContentLoaded', () => {
  // Check authentication
  if (!window.app.requireAuth()) return;

  const profileForm = document.getElementById('profileForm');
  const logoutBtn = document.getElementById('logoutBtn');
  const deleteAccountBtn = document.getElementById('deleteAccountBtn');

  // Update profile
  profileForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const saveBtn = document.getElementById('saveProfileBtn');
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    
    try {
      // Update user profile
      const updatedUser = {
        ...window.app.currentUser,
        name: document.getElementById('profileName').value,
        email: document.getElementById('profileEmail').value,
        bio: document.getElementById('profileBio').value,
        location: document.getElementById('profileLocation').value
      };
      
      // Check password change
      const currentPassword = document.getElementById('currentPassword').value;
      const newPassword = document.getElementById('newPassword').value;
      const confirmPassword = document.getElementById('confirmPassword').value;
      
      if (newPassword || confirmPassword || currentPassword) {
        // Validate password change
        if (!currentPassword) {
          window.app.showToast('Please enter your current password', 'error');
          saveBtn.disabled = false;
          saveBtn.innerHTML = '<i class="fas fa-save"></i> Save Changes';
          return;
        }
        
        if (newPassword !== confirmPassword) {
          window.app.showToast('New passwords do not match', 'error');
          saveBtn.disabled = false;
          saveBtn.innerHTML = '<i class="fas fa-save"></i> Save Changes';
          return;
        }
        
        if (newPassword.length < 6) {
          window.app.showToast('Password must be at least 6 characters', 'error');
          saveBtn.disabled = false;
          saveBtn.innerHTML = '<i class="fas fa-save"></i> Save Changes';
          return;
        }
        
        // In a real app, verify current password and update
        updatedUser.password = newPassword;
      }
      
      // Update in mock DB
      await window.app.api.updateUser(window.app.currentUser.id, updatedUser);
      
      // Update local storage and global state
      const { password, ...safeUser } = updatedUser;
      window.app.currentUser = safeUser;
      localStorage.setItem(window.app.STORAGE_KEY, JSON.stringify(safeUser));
      
      window.app.showToast('Profile updated successfully!');
      
      // Clear password fields
      document.getElementById('currentPassword').value = '';
      document.getElementById('newPassword').value = '';
      document.getElementById('confirmPassword').value = '';
      
    } catch (error) {
      console.error('Failed to update profile:', error);
      window.app.showToast('Failed to update profile', 'error');
    } finally {
      saveBtn.disabled = false;
      saveBtn.innerHTML = '<i class="fas fa-save"></i> Save Changes';
    }
  });

  // Logout
  logoutBtn.addEventListener('click', (e) => {
    e.preventDefault();
    window.app.logout();
  });

  // Delete account
  deleteAccountBtn.addEventListener('click', () => {
    window.app.showModal('Are you absolutely sure? This will permanently delete your account and all your skills and exchanges.', async () => {
      try {
        // Delete user's skills
        const skills = await window.app.api.getSkills({ userId: window.app.currentUser.id });
        for (const skill of skills) {
          await window.app.api.deleteSkill(skill.id);
        }
        
        // In a real app, also delete exchanges and user record
        // For mock, just log out
        window.app.logout();
        window.app.showToast('Account deleted successfully');
        
        setTimeout(() => {
          window.location.href = '/';
        }, 1500);
        
      } catch (error) {
        console.error('Failed to delete account:', error);
        window.app.showToast('Failed to delete account', 'error');
      }
    });
  });
});