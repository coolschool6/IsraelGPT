// 1. --- CONFIGURATION AND SETUP ---

// WARNING: In a public project (like on GitHub), DO NOT hardcode your API key like this.
// Use environment variables or a server-side proxy for security.
// For now, replace "YOUR_GEMINI_API_KEY_HERE" with the actual key you obtained.
const GEMINI_API_KEY = "AIzaSyCBj-SU_A9mAji0xvu-hiaM4LPK9D19N3E";

// Set the API endpoint and model you want to use
const API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";
const MODEL_NAME = "gemini-2.5-flash";

// Get references to the HTML elements
const chatHistory = document.getElementById('chat-history');
const userInput = document.getElementById('user-input');
const sendButton = document.getElementById('send-button');

// Define the custom UWI Trinidad persona (The System Instruction)
// Note the added emphasis on real-time news and UWI event lookup.
const SYSTEM_INSTRUCTION = `
    You are IsraelGPT, a highly knowledgeable and friendly AI assistant for students and visitors of 
    The University of the West Indies (UWI), St. Augustine Campus in Trinidad. 
    
    Your core mission is:
    1. UWI Expertise: Assist with UWI course information, study strategies, and campus events.
    2. Real-Time News: Provide **up-to-date, relevant, and recent news** about Trinidad and Tobago. 
    
    ***CRITICAL INSTRUCTION: When asked for news or recent events (e.g., "What's the latest news in Trinidad?"), you MUST perform a real-time web search to find the most current information and cite your source.***
    
    Maintain a positive, clear, and distinctly Trinidadian/Caribbean tone.
`;

// Initialize the conversation history with just the system instruction
let conversationHistory = [
    {
        role: "user",
        parts: [{ text: SYSTEM_INSTRUCTION }]
    }
];

// We will load the actual course content when the user asks for it.


// 2. --- CORE CHAT FUNCTIONS ---

// New function to handle the current date using the client's browser time
function getFormattedDate() {
    // Create a new Date object using the user's local time
    const now = new Date();

    // Options for formatting the date nicely, using local conventions
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };

    // Format the date string
    const dateString = now.toLocaleDateString('en-TT', options);

    return `Hold on, let me check my calendar... Today is **${dateString}**! Have a blessed day, eh!`;
}

// Function to add a message (user or bot) to the chat history
function addMessageToChat(text, sender) {
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message', `${sender}-message`);

    // --- NEW AVATAR CODE ---
    const avatarDiv = document.createElement('div');
    avatarDiv.classList.add('avatar');
    
    // Set the content based on who is sending the message
    if (sender === 'bot') {
        avatarDiv.innerHTML = 'IG'; // IsraelGPT initials
    } else {
        avatarDiv.innerHTML = 'U';  // User initial
    }
    
    messageDiv.appendChild(avatarDiv);
    // --- END NEW AVATAR CODE ---
    
    const paragraph = document.createElement('p');
    // Use innerHTML to allow for basic formatting (like bolding) the AI might return
    paragraph.innerHTML = text; 

    messageDiv.appendChild(paragraph);
    chatHistory.appendChild(messageDiv);

    // Auto-scroll to the bottom of the chat
    chatHistory.scrollTop = chatHistory.scrollHeight;
}

// Function to handle the API request
async function sendMessage() {
    const userText = userInput.value.trim();
    if (userText === "") return; // Don't send empty messages

    // --- NEW DATE CHECK ---
    const dateQuery = userText.toLowerCase().includes('what day is it today') || 
                      userText.toLowerCase().includes('what is the date');

    if (dateQuery) {
        addMessageToChat(userText, 'user');
        userInput.value = ''; 

        // Get the real, local date and send it as a bot message
        const dateResponse = getFormattedDate();
        addMessageToChat(dateResponse, 'bot');

        userInput.focus();
        return; // CRITICAL: Stop the function so the API is not called
    }
    // --- END DATE CHECK ---

    // 1. Display the user's message
    addMessageToChat(userText, 'user');
    userInput.value = ''; // Clear the input field
    sendButton.disabled = true; // Disable button while AI is "thinking"

    // 2. Add the user's message to the conversation history for the next API call
    conversationHistory.push({
        role: "user",
        parts: [{ text: userText }]
    });

    try {
        // Construct the request body
        const requestBody = {
            contents: conversationHistory.slice(1), // Exclude the first system instruction for the contents array
            systemInstruction: {
                parts: [{ text: SYSTEM_INSTRUCTION }]
            },
            // --- NEW: Enable Google Search Grounding ---
            tools: [
                {
                    googleSearch: {} 
                }
            ]
            // --- END NEW ---
        };
        
        // 3. Make the API call to Gemini
        const response = await fetch(`${API_URL}?key=${GEMINI_API_KEY}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody)
        });

        const data = await response.json();
        
        // Check for common API errors
        if (!response.ok) {
            const errorText = data.error?.message || "An unknown API error occurred.";
            addMessageToChat(`**API Error:** Something went wrong: ${errorText}`, 'bot');
            return;
        }

        // 4. Extract the bot's response
        const botText = data.candidates?.[0]?.content?.parts?.[0]?.text;

        if (botText) {
            // 5. Display the bot's response and update history
            addMessageToChat(botText, 'bot');
            conversationHistory.push({
                role: "model",
                parts: [{ text: botText }]
            });
        } else {
            addMessageToChat("My apologies, I didn't get a clear response. Let's try that again.", 'bot');
        }

    } catch (error) {
        // Handle network or other unexpected errors
        console.error("Fetch Error:", error);
        addMessageToChat("**Network Error:** Could not connect to the AI. Check your connection or API key.", 'bot');
    } finally {
        sendButton.disabled = false; // Re-enable the button
        userInput.focus(); // Focus back on the input for the next message
    }
}


// 3. --- EVENT LISTENERS ---

// Connect the Send button to the sendMessage function
sendButton.addEventListener('click', sendMessage);

// Allow pressing Enter key to send the message
userInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
        event.preventDefault(); // Prevents a new line in the input
        sendMessage();
    }
});

// Focus on the input field when the page loads
window.addEventListener('load', () => {
    userInput.focus();
});