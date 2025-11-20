const { useState, useEffect } = React;

function ToggleSwitch({ enabled, onChange }) {
  return (
    <div 
      className={`switch ${enabled ? 'on' : ''}`} 
      role="button" 
      onClick={() => onChange(!enabled)}
      aria-label={enabled ? 'Disable inspector' : 'Enable inspector'}
    >
      <div className="knob" />
    </div>
  );
}

function App() {
  const [enabled, setEnabled] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(['bwf_enabled'], (res) => {
        const v = res && typeof res.bwf_enabled !== 'undefined' ? !!res.bwf_enabled : true;
        setEnabled(v);
      });
    }
  }, []);

  useEffect(() => {
    if (chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({ bwf_enabled: enabled });
    }
  }, [enabled]);

  const copyTooltipContent = async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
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
            const text = results && results[0] && results[0].result;
            if (text) {
              navigator.clipboard.writeText(text).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              });
            } else {
              alert('No tooltip visible. Hover over text on the page first.');
            }
          } catch (e) {
            alert('Failed to copy. Please try again.');
          }
        }
      );
    } catch (e) {
      alert('Please focus a tab first, then try again.');
    }
  };

  return (
    <div className="container">
      <div className="header">
        <h1>Better WhatFont</h1>
        <div className="toggle">
          <div className="toggle-label">{enabled ? 'On' : 'Off'}</div>
          <ToggleSwitch enabled={enabled} onChange={setEnabled} />
        </div>
      </div>

      <div className="info-section">
        <div className="info-title">Features</div>
        <ul className="feature-list">
          <li>Font family & typography details</li>
          <li>Letter-spacing & word-spacing</li>
          <li>Line-height & text transform</li>
          <li>Color with visual preview</li>
          <li>One-click CSS copy</li>
        </ul>
      </div>

      <button className="button" onClick={copyTooltipContent}>
        {copied ? '✓ Copied!' : 'Copy Last Tooltip'}
      </button>

      <div className="small">
        Tip: Press <b>Shift+F</b> on any page to quickly toggle the inspector.
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);