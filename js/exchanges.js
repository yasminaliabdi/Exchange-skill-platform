// ===== EXCHANGES PAGE LOGIC =====

document.addEventListener('DOMContentLoaded', async () => {
  // Check authentication
  if (!window.app.requireAuth()) return;

  // DOM Elements
  const exchangesContainer = document.getElementById('exchangesContainer');
  const emptyState = document.getElementById('emptyState');
  const tabReceived = document.getElementById('tabReceived');
  const tabSent = document.getElementById('tabSent');

  let currentTab = 'received'; // 'received' or 'sent'

  // Load exchanges
  async function loadExchanges() {
    try {
      exchangesContainer.innerHTML = `
        <div class="text-center" style="padding: 3rem;">
          <i class="fas fa-spinner fa-spin fa-3x" style="color: #1d4ed8;"></i>
          <p style="margin-top: 1rem; color: #475569;">Loading exchanges...</p>
        </div>
      `;
      
      const exchanges = await window.app.api.getExchanges({ userId: window.app.currentUser.id });
      
      // Filter based on tab
      let filteredExchanges = exchanges;
      if (currentTab === 'received') {
        filteredExchanges = exchanges.filter(e => e.receiverId === window.app.currentUser.id);
      } else {
        filteredExchanges = exchanges.filter(e => e.senderId === window.app.currentUser.id);
      }
      
      if (!filteredExchanges || filteredExchanges.length === 0) {
        exchangesContainer.style.display = 'none';
        emptyState.style.display = 'block';
        return;
      }
      
      exchangesContainer.style.display = 'block';
      emptyState.style.display = 'none';
      
      // Render exchanges
      exchangesContainer.innerHTML = filteredExchanges.map(exchange => {
        const isReceived = exchange.receiverId === window.app.currentUser.id;
        const otherUser = isReceived ? exchange.sender : exchange.receiver;
        const statusColor = {
          'pending': 'badge-warning',
          'accepted': 'badge-success',
          'rejected': 'badge-danger',
          'completed': 'badge-success'
        }[exchange.status] || 'badge-warning';
        
        const statusText = exchange.status.charAt(0).toUpperCase() + exchange.status.slice(1);
        
        return `
          <div class="card" style="margin-bottom: 1.5rem;">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem;">
              <div style="display: flex; gap: 1rem; align-items: center;">
                <div class="skill-avatar" style="background: ${isReceived ? '#7c3aed' : '#2563eb'};">
                  ${otherUser?.name?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div>
                  <h3 style="font-size: 1.2rem; margin-bottom: 0.2rem;">
                    ${exchange.skill?.title || 'Skill'}
                  </h3>
                  <p style="color: #64748b; font-size: 0.9rem;">
                    <strong>${isReceived ? 'From' : 'To'}:</strong> ${otherUser?.name || 'User'}
                  </p>
                </div>
              </div>
              <span class="badge ${statusColor}">${statusText}</span>
            </div>
            
            <div style="background: #f8fafc; padding: 1.2rem; border-radius: 16px; margin-top: 1rem;">
              <p style="font-style: italic; color: #33475b;">"${exchange.message || 'No message provided'}"</p>
            </div>
            
            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 1rem; flex-wrap: wrap; gap: 1rem;">
              <span style="font-size: 0.85rem; color: #64748b;">
                <i class="fas fa-clock"></i> ${window.app.timeAgo(exchange.createdAt)}
              </span>
              
              <div style="display: flex; gap: 0.8rem;">
                ${isReceived && exchange.status === 'pending' ? `
                  <button class="btn btn-sm accept-exchange" data-id="${exchange.id}">
                    <i class="fas fa-check-circle"></i> Accept
                  </button>
                  <button class="btn btn-outline btn-sm reject-exchange" data-id="${exchange.id}">
                    <i class="fas fa-times-circle"></i> Reject
                  </button>
                ` : ''}
                
                ${!isReceived && exchange.status === 'pending' ? `
                  <button class="btn btn-outline btn-sm cancel-exchange" data-id="${exchange.id}">
                    <i class="fas fa-ban"></i> Cancel
                  </button>
                ` : ''}
                
                ${exchange.status === 'accepted' ? `
                  <button class="btn btn-sm complete-exchange" data-id="${exchange.id}">
                    <i class="fas fa-check-double"></i> Mark Completed
                  </button>
                ` : ''}
              </div>
            </div>
          </div>
        `;
      }).join('');
      
      // Attach event listeners
      document.querySelectorAll('.accept-exchange').forEach(btn => {
        btn.addEventListener('click', () => updateExchangeStatus(btn.dataset.id, 'accepted'));
      });
      
      document.querySelectorAll('.reject-exchange').forEach(btn => {
        btn.addEventListener('click', () => updateExchangeStatus(btn.dataset.id, 'rejected'));
      });
      
      document.querySelectorAll('.cancel-exchange').forEach(btn => {
        btn.addEventListener('click', () => updateExchangeStatus(btn.dataset.id, 'cancelled'));
      });
      
      document.querySelectorAll('.complete-exchange').forEach(btn => {
        btn.addEventListener('click', () => updateExchangeStatus(btn.dataset.id, 'completed'));
      });
      
    } catch (error) {
      console.error('Failed to load exchanges:', error);
      exchangesContainer.innerHTML = `
        <div style="text-align: center; padding: 3rem; color: #dc2626;">
          <i class="fas fa-exclamation-triangle fa-3x"></i>
          <p style="margin-top: 1rem;">Failed to load exchanges. Please refresh.</p>
        </div>
      `;
    }
  }

  // Update exchange status
  async function updateExchangeStatus(exchangeId, status) {
    try {
      await window.app.api.updateExchange(exchangeId, { status });
      
      let message = '';
      switch(status) {
        case 'accepted': message = 'Exchange request accepted!'; break;
        case 'rejected': message = 'Exchange request rejected'; break;
        case 'cancelled': message = 'Exchange request cancelled'; break;
        case 'completed': message = 'Exchange marked as completed!'; break;
      }
      
      window.app.showToast(message);
      loadExchanges(); // Reload the list
      
    } catch (error) {
      console.error('Failed to update exchange:', error);
      window.app.showToast('Failed to update exchange status', 'error');
    }
  }

  // Tab switching
  tabReceived.addEventListener('click', () => {
    currentTab = 'received';
    tabReceived.classList.add('btn');
    tabReceived.classList.remove('btn-outline');
    tabSent.classList.add('btn-outline');
    tabSent.classList.remove('btn');
    loadExchanges();
  });

  tabSent.addEventListener('click', () => {
    currentTab = 'sent';
    tabSent.classList.add('btn');
    tabSent.classList.remove('btn-outline');
    tabReceived.classList.add('btn-outline');
    tabReceived.classList.remove('btn');
    loadExchanges();
  });

  // Initial load
  await loadExchanges();
});