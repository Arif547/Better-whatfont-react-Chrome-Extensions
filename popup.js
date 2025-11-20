// popup.js - Fixed popup controller
(() => {
  const TOGGLE_KEY = 'bwf_enabled';
  let enabled = false;

  const toggleSwitch = document.getElementById('toggle-switch');
  const statusLabel = document.getElementById('status-label');
  const statusIndicator = document.getElementById('status-indicator');
  const statusText = document.getElementById('status-text');
  const copyBtn = document.getElementById('copy-btn');

  // Update UI based on enabled state
  const updateUI = () => {
    if (enabled) {
      toggleSwitch.classList.add('on');
      statusLabel.textContent = 'Active';
      statusIndicator.classList.remove('inactive');
      statusText.textContent = '🎯 Click on text to inspect';
    } else {
      toggleSwitch.classList.remove('on');
      statusLabel.textContent = 'Off';
      statusIndicator.classList.add('inactive');
      statusText.textContent = 'Click the toggle to activate';
    }
  };

  // Load saved state from storage
  const loadState = () => {
    if (chrome.storage && chrome.storage.local) {
      chrome.storage.local.get([TOGGLE_KEY], (result) => {
        enabled = result[TOGGLE_KEY] === true;
        updateUI();
      });
    }
  };

  // Save state to storage
  const saveState = (newState) => {
    enabled = newState;
    if (chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({ [TOGGLE_KEY]: enabled });
    }
    updateUI();
  };

  // Check status from active tab
  const checkTabStatus = async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab && tab.id) {
        chrome.tabs.sendMessage(tab.id, { action: 'getStatus' }, (response) => {
          if (!chrome.runtime.lastError && response) {
            enabled = response.enabled || false;
            updateUI();
          }
        });
      }
    } catch (e) {
      console.log('Could not check tab status:', e);
    }
  };

  // Initialize - load state first, then check tab
  loadState();
  setTimeout(checkTabStatus, 100);

  // Toggle switch click handler
  toggleSwitch.addEventListener('click', async () => {
    const newState = !enabled;
    saveState(newState);

    console.log('BWF Popup: Toggle clicked, new state:', newState);

    // Send message to content script
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab && tab.id) {
        console.log('BWF Popup: Sending message to tab', tab.id);
        
        chrome.tabs.sendMessage(tab.id, { 
          action: 'toggle', 
          enabled: newState 
        }, (response) => {
          if (chrome.runtime.lastError) {
            console.log('BWF Popup: Content script not responding:', chrome.runtime.lastError.message);
            console.log('BWF Popup: This is normal on first load. Refresh the page.');
            showMessage('Please refresh the page');
          } else {
            console.log('BWF Popup: Toggle successful:', response);
          }
        });
      }
    } catch (e) {
      console.error('BWF Popup: Error toggling:', e);
    }
  });

  // Copy tooltip content handler
  copyBtn.addEventListener('click', async () => {
    const originalText = copyBtn.textContent;
    
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tab || !tab.id) {
        showMessage('Please focus a tab first');
        return;
      }

      chrome.scripting.executeScript(
        {
          target: { tabId: tab.id },
          func: () => {
            const tooltip = document.querySelector('#bwf-tooltip');
            if (!tooltip || tooltip.style.display === 'none') {
              return null;
            }
            return tooltip.innerText;
          }
        },
        (results) => {
          try {
            if (chrome.runtime.lastError) {
              showMessage('Cannot access this page');
              return;
            }

            const text = results && results[0] && results[0].result;
            
            if (text) {
              navigator.clipboard.writeText(text).then(() => {
                copyBtn.textContent = '✓ Copied!';
                copyBtn.style.background = 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)';
                setTimeout(() => {
                  copyBtn.textContent = originalText;
                  copyBtn.style.background = '';
                }, 2000);
              }).catch(() => {
                showMessage('Copy failed');
              });
            } else {
              showMessage('No tooltip visible. Click on text first.');
            }
          } catch (e) {
            showMessage('Failed to copy');
          }
        }
      );
    } catch (e) {
      showMessage('Please focus a tab first');
    }
  });

  // Helper to show temporary messages
  const showMessage = (msg) => {
    const originalText = copyBtn.textContent;
    copyBtn.textContent = msg;
    setTimeout(() => {
      copyBtn.textContent = originalText;
    }, 2000);
  };
})();