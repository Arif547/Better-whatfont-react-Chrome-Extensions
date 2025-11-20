// background.js - Handle keyboard shortcuts and commands
const TOGGLE_KEY = 'bwf_enabled';

// Listen for command from keyboard shortcut
chrome.commands.onCommand.addListener((command) => {
    if (command === 'toggle-inspector') {
        console.log('BWF Background: Keyboard shortcut triggered');

        // Get current state
        chrome.storage.local.get([TOGGLE_KEY], (result) => {
            const currentState = result[TOGGLE_KEY] === true;
            const newState = !currentState;

            // Save new state
            chrome.storage.local.set({ [TOGGLE_KEY]: newState });

            console.log('BWF Background: Toggle from', currentState, 'to', newState);

            // Send message to active tab
            chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                if (tabs[0]) {
                    chrome.tabs.sendMessage(tabs[0].id, {
                        action: 'toggle',
                        enabled: newState
                    }, (response) => {
                        if (chrome.runtime.lastError) {
                            console.log('BWF Background: Content script not ready');
                        } else {
                            console.log('BWF Background: Toggle successful', response);
                        }
                    });
                }
            });
        });
    }
});

// Listen for extension icon click
chrome.action.onClicked.addListener((tab) => {
    console.log('BWF Background: Extension icon clicked');

    // Get current state and toggle
    chrome.storage.local.get([TOGGLE_KEY], (result) => {
        const currentState = result[TOGGLE_KEY] === true;
        const newState = !currentState;

        // Save new state
        chrome.storage.local.set({ [TOGGLE_KEY]: newState });

        console.log('BWF Background: Icon click toggle from', currentState, 'to', newState);

        // Send message to the tab
        chrome.tabs.sendMessage(tab.id, {
            action: 'toggle',
            enabled: newState
        }, (response) => {
            if (chrome.runtime.lastError) {
                console.log('BWF Background: Content script not ready, refresh page');
            } else {
                console.log('BWF Background: Toggle successful', response);
            }
        });
    });
});

console.log('BWF Background: Service worker loaded');