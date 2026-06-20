// ฟังก์ชันสลับหน้าหลัก
function switchView(viewId) {
    const sections = document.querySelectorAll('.view-section');
    sections.forEach(section => {
        section.classList.remove('active');
    });

    const targetSection = document.getElementById(viewId);
    if (targetSection) {
        targetSection.classList.add('active');
        
        if (viewId === 'chat-page') {
            initChatPage();
        }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function toggleDarkMode() {
    document.body.classList.toggle('dark-theme');
}

// ================= คลังข้อมูลเวกเตอร์ SVG น้องก้อนเมฆ =================
const cloudSVG = {
    inhale: `<svg viewBox="0 0 100 100" width="100%" height="100%">
        <path d="M25,65 C12,65 8,52 18,42 C12,25 30,12 48,22 C58,8 82,14 85,32 C96,36 98,52 86,65 Z" fill="#e0f2fe" filter="drop-shadow(0 4px 6px rgba(186, 230, 253, 0.5))" stroke="#bae6fd" stroke-width="1.5"/>
        <circle cx="38" cy="46" r="4" fill="#2d3748"/>
        <circle cx="62" cy="46" r="4" fill="#2d3748"/>
        <circle cx="32" cy="52" r="5" fill="#fca5a5" opacity="0.7"/>
        <circle cx="68" cy="52" r="5" fill="#fca5a5" opacity="0.7"/>
        <circle cx="50" cy="52" r="4" fill="#2d3748"/>
    </svg>`,
    exhale: `<svg viewBox="0 0 100 100" width="100%" height="100%">
        <path d="M25,65 C12,65 8,52 18,42 C12,25 30,12 48,22 C58,8 82,14 85,32 C96,36 98,52 86,65 Z" fill="#e0f2fe" filter="drop-shadow(0 4px 6px rgba(186, 230, 253, 0.5))" stroke="#bae6fd" stroke-width="1.5"/>
        <path d="M34,46 Q38,42 42,46" stroke="#2d3748" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M58,46 Q62,42 66,46" stroke="#2d3748" stroke-width="3" fill="none" stroke-linecap="round"/>
        <circle cx="32" cy="52" r="5" fill="#fca5a5" opacity="0.7"/>
        <circle cx="68" cy="52" r="5" fill="#fca5a5" opacity="0.7"/>
        <path d="M44,53 Q50,59 56,53" stroke="#2d3748" stroke-width="3" fill="none" stroke-linecap="round"/>
    </svg>`
};

// ================= คลังคำคมให้กำลังใจหน้าห้องแชท =================
const cloudQuotes = [
    "วันนี้เหนื่อยไหม? ไม่เป็นไรนะ มาเริ่มต้นใหม่ด้วยกัน 🌤️",
    "เก่งมากแล้วที่ผ่านวันนี้มาได้ พักผ่อนให้เต็มที่นะ 🍃",
    "ใจเย็นๆ นะ ท้องฟ้าหลังฝนตกมักจะสดใสเสมอ 🌈",
    "ไม่ว่าเรื่องอะไรจะเกิดขึ้น น้องก้อนเมฆจะอยู่ข้างๆ คุณเอง ☁️",
    "ปล่อยวางเรื่องเครียดๆ แล้วสูดหายใจเข้าลึกๆ นะครับ 🧘",
    "คุณเป็นคนที่ยอดเยี่ยมที่สุดในแบบของคุณเองนะ ✨"
];

let breathingInterval = null;
let quoteInterval = null;
let currentRole = null;

// เริ่มต้นระบบเข้าคิวรอจับคู่จริง
function startMatching(roleName) {
    currentRole = roleName;
    
    document.getElementById('role-selection').style.display = 'none';
    document.getElementById('role-instruction').innerText = `คุณกำลังรอในฐานะ: ${roleName}`;
    document.getElementById('breathing-companion').style.display = 'flex';
    
    // เปลี่ยนข้อความบอกสถานะคิวให้รอแบบเรียลไทม์ (ไม่มีเลขนับถอยหลังปลอมแล้ว)
    document.getElementById('queue-timer').innerText = "กำลังค้นหาคนคุยด้วยใจจดใจจ่อ...";
    document.getElementById('cloud-mascot-container').innerHTML = cloudSVG.inhale;

    initBreathingGuide();
    
    /* =======================================================
       💡 [พื้นที่สำหรับ Developer] เชื่อมต่อ Backend ของคุณตรงนี้
       =======================================================
       ตัวอย่างการส่งข้อมูลไป Server เมื่อกดจับคู่:
       
       sendDataToBackend({
           action: "join_queue",
           role: currentRole
       });
       
       และเมื่อ Server ส่ง Event กลับมาว่า "จับคู่สำเร็จแล้ว" 
       ให้คุณรันฟังก์ชัน matchSuccess(); ได้เลยครับ
    */
}

// ฟังก์ชันยกเลิกคิวการจับคู่
function cancelMatching() {
    clearInterval(breathingInterval);
    
    document.getElementById('cloud-mascot-container').innerHTML = "";
    document.getElementById('role-selection').style.display = 'flex';
    document.getElementById('breathing-companion').style.display = 'none';
    document.getElementById('role-instruction').innerText = 'ยินดีต้อนรับทุกท่าน เข้าสู่การปรึกษาแบบไม่เปิดเผยตัวตน คุณสามารถเลือกได้ว่าวันนี้จะทำอะไร';
    
    /* 💡 [พื้นที่สำหรับ Developer]
       ส่งข้อมูลไปบอก Server เพื่อดึง User ออกจาก Queue จริง:
       socket.emit("leave_queue");
    */
    
    switchView('home-page');
}

// แอนิเมชันนำทางฝึกหายใจระหว่างรอคู่สาย
function initBreathingGuide() {
    const textElement = document.getElementById('breathing-text');
    const container = document.getElementById('cloud-mascot-container');
    
    textElement.innerText = "หายใจเข้าช้าๆ... 🧘";
    container.innerHTML = cloudSVG.inhale;
    
    let isInhaling = true;
    
    if(breathingInterval) clearInterval(breathingInterval);
    breathingInterval = setInterval(() => {
        isInhaling = !isInhaling;
        if (isInhaling) {
            textElement.innerText = "หายใจเข้าช้าๆ... 🧘";
            container.innerHTML = cloudSVG.inhale;
        } else {
            textElement.innerText = "ผ่อนลมหายใจออก... 🍃";
            container.innerHTML = cloudSVG.exhale;
        }
    }, 4000);
}

// ฟังก์ชันที่จะถูกเรียกใช้งานเมื่อ Backend จับคู่สำเร็จจริง (สั่งรันจากสคริปต์ภายนอก/Socket ได้เลย)
function matchSuccess() {
    clearInterval(breathingInterval);
    document.getElementById('queue-timer').innerText = "จับคู่สำเร็จแล้ว!";
    document.getElementById('breathing-text').innerText = "กำลังเข้าสู่ห้องคุยสด...";
    
    setTimeout(() => {
        // ล้างห้องแชทเก่าก่อนเริ่มคุยใหม่
        document.getElementById('chat-messages-container').innerHTML = "";
        
        // เคลียร์หน้าสเตตัสคิวแล้วย้ายไปหน้าแชทจริง
        document.getElementById('cloud-mascot-container').innerHTML = "";
        document.getElementById('role-selection').style.display = 'flex';
        document.getElementById('breathing-companion').style.display = 'none';
        
        switchView('chat-page');
    }, 1000);
}


// ================= ระบบสำหรับห้องแชทจริง =================

function initChatPage() {
    const container = document.getElementById('chat-cloud-mascot');
    if (container) {
        container.innerHTML = cloudSVG.inhale; 
    }
    rotateCloudQuote();
    if(quoteInterval) clearInterval(quoteInterval);
    quoteInterval = setInterval(rotateCloudQuote, 7000);
}

function rotateCloudQuote() {
    const quoteElement = document.getElementById('cloud-quote');
    if (quoteElement) {
        const randomIndex = Math.floor(Math.random() * cloudQuotes.length);
        quoteElement.style.opacity = 0;
        setTimeout(() => {
            quoteElement.innerText = cloudQuotes[randomIndex];
            quoteElement.style.opacity = 1;
        }, 300);
    }
}

// ฟังก์ชันกดส่งข้อความ (เมื่อพิมพ์แล้วกดส่ง หรือกด Enter)
function sendChatMessage() {
    const inputField = document.getElementById('chat-input-field');
    
    if (inputField && inputField.value.trim() !== "") {
        const textMessage = inputField.value;
        
        // เรนเดอร์ข้อความฝั่งตัวเอง (คนที่ 1) ขึ้นหน้าจอทันที
        appendMessage('คนที่ 1 (คุณ)', textMessage, 'msg-type-1');
        
        /* 💡 [พื้นที่สำหรับ Developer]
           ส่งข้อความไปยัง Server จริงเพื่อให้ส่งต่อไปยังคู่แชท:
           socket.emit("send_message", { msg: textMessage });
        */
        
        inputField.value = ""; 
    }
}

// ฟังก์ชันสร้างกล่องข้อความบน UI (ใช้รองรับทั้งส่งเองและรับมาจากคนอื่น)
function appendMessage(senderName, text, className) {
    const messagesContainer = document.getElementById('chat-messages-container');
    if (messagesContainer) {
        const newMsg = document.createElement('div');
        newMsg.className = `message ${className}`;
        newMsg.innerHTML = `<span class="user-label">${senderName}:</span> ${text}`;
        
        messagesContainer.appendChild(newMsg);
        messagesContainer.scrollTop = messagesContainer.scrollHeight; // ดันสกรอลล์ลงล่างสุด
    }
}

/* 💡 [พื้นที่สำหรับ Developer]
   เมื่อรับข้อมูลมาจาก Server ว่าอีกฝั่งส่งแชทมา ให้เอาฟังก์ชันนี้ไปผูก:
   
   socket.on("receive_message", (data) => {
       appendMessage('คนที่ 2', data.msg, 'msg-type-2');
   });
*/

function handleChatKeyPress(event) {
    if (event.key === 'Enter') {
        sendChatMessage();
    }
}

// ฟังก์ชันเปลี่ยนสถานะกล่องขวาเมื่อมีคนกดออกจากแชทจริง (ผูกเข้ากับ Event ของ Socket ได้เลย)
function handleUserDisconnect() {
    const alertBox = document.getElementById('alert-status-text');
    if (alertBox) {
        alertBox.className = 'status-disconnected';
        alertBox.innerHTML = `⚠️ คู่สนทนาของคุณได้ออกจากห้องไปแล้ว ระบบกำลังจะปิดห้องสนทนานี้`;
    }
}

// ฟังก์ชันออกจากห้องแชทเมื่อกดปุ่มกลับหน้าหลัก
function leaveChat() {
    if(quoteInterval) clearInterval(quoteInterval);
    
    const alertBox = document.getElementById('alert-status-text');
    if (alertBox) {
        alertBox.className = 'status-active';
        alertBox.innerHTML = `🟢 สัญญาณปกติ กำลังเชื่อมต่อในห้องสนทนา`;
    }
    
    /* 💡 [พื้นที่สำหรับ Developer]
       แจ้งบอก Server ว่าเราปิดแชทแล้ว:
       socket.emit("leave_chat");
    */
    
    switchView('home-page');
}