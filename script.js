// ================= 1. ตั้งค่าเชื่อมต่อระบบ Supabase =================
// ⚠️ อย่าลืมนำ URL และ ANON_KEY จริงจากหน้าแดชบอร์ด Supabase ของคุณมาใส่ตรงนี้
const SUPABASE_URL = "https://uqscpauzontpmwrbchrr.supabase.co";
const SUPABASE_KEY = "sb_publishable_WOPUcXLHglUM4dgOP9NR7Q_yr6zdXOg";
const supabase = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// ตัวแปรสำหรับคุมสถานะแอปพลิเคชัน
let currentRoomId = "room_demo_123"; // ในระบบจริงสามารถสุ่มไอดีห้องให้ผู้ใช้ได้
let currentRole = null;              // เก็บสถานะว่าผู้ใช้เลือกเป็นฝั่งไหน
let quoteInterval = null;
let breathingInterval = null;
let supabaseSubscription = null;     // เก็บตัวแปรสตรีม Real-time สำหรับปิดเมื่อเลิกคุย

// ================= 2. ฟังก์ชันควบคุมการสลับหน้าเว็บ =================
function switchView(viewId) {
    const sections = document.querySelectorAll('.view-section');
    sections.forEach(section => {
        section.classList.remove('active');
    });

    const targetSection = document.getElementById(viewId);
    if (targetSection) {
        targetSection.classList.add('active');
        
        // ถ้าผู้ใช้สลับมาที่หน้าห้องแชท ให้รันระบบแชทจริงทันที
        if (viewId === 'chat-page') {
            initChatPage();
        }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function toggleDarkMode() {
    document.body.classList.toggle('dark-theme');
}

// ================= 3. ข้อมูลเวกเตอร์ SVG น้องก้อนเมฆดุ๊กดิ๊ก =================
const cloudSVG = {
    inhale: `<svg viewBox="0 0 100 100" width="100%" height="100%">
        <path d="M25,65 C12,65 8,52 18,42 C12,25 30,12 48,22 C58,8 82,14 85,32 C96,36 98,52 86,65 Z" fill="#e0f2fe" filter="drop-shadow(0 4px 6px rgba(186, 230, 253, 0.5))" stroke="#bae6fd" stroke-width="1.5"/>
        <circle cx="38" cy="46" r="4" fill="#2d3748"/><circle cx="62" cy="46" r="4" fill="#2d3748"/>
        <circle cx="32" cy="52" r="5" fill="#fca5a5" opacity="0.7"/><circle cx="68" cy="52" r="5" fill="#fca5a5" opacity="0.7"/>
        <circle cx="50" cy="52" r="4" fill="#2d3748"/>
    </svg>`,
    exhale: `<svg viewBox="0 0 100 100" width="100%" height="100%">
        <path d="M25,65 C12,65 8,52 18,42 C12,25 30,12 48,22 C58,8 82,14 85,32 C96,36 98,52 86,65 Z" fill="#e0f2fe" filter="drop-shadow(0 4px 6px rgba(186, 230, 253, 0.5))" stroke="#bae6fd" stroke-width="1.5"/>
        <path d="M34,46 Q38,42 42,46" stroke="#2d3748" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M58,46 Q62,42 66,46" stroke="#2d3748" stroke-width="3" fill="none" stroke-linecap="round"/>
        <circle cx="32" cy="52" r="5" fill="#fca5a5" opacity="0.7"/><circle cx="68" cy="52" r="5" fill="#fca5a5" opacity="0.7"/>
        <path d="M44,53 Q50,59 56,53" stroke="#2d3748" stroke-width="3" fill="none" stroke-linecap="round"/>
    </svg>`
};

const cloudQuotes = [
    "วันนี้เหนื่อยไหม? ไม่เป็นไรนะ มาเริ่มต้นใหม่ด้วยกัน 🌤️",
    "เก่งมากแล้วที่ผ่านวันนี้มาได้ พักผ่อนให้เต็มที่นะ 🍃",
    "ใจเย็นๆ นะ ท้องฟ้าหลังฝนตกมักจะสดใสเสมอ 🌈",
    "ไม่ว่าเรื่องอะไรจะเกิดขึ้น น้องก้อนเมฆจะอยู่ข้างๆ คุณเอง ☁️",
    "ปล่อยวางเรื่องเครียดๆ แล้วสูดหายใจเข้าลึกๆ นะครับ 🧘",
    "คุณเป็นคนที่ยอดเยี่ยมที่สุดในแบบของคุณเองนะ ✨"
];

// ================= 4. ระบบการเลือกสถานะและฝึกหายใจ =================
function startMatching(roleName) {
    currentRole = roleName;
    
    document.getElementById('role-selection').style.display = 'none';
    document.getElementById('role-instruction').innerText = `คุณกำลังรอในฐานะ: ${roleName}`;
    document.getElementById('breathing-companion').style.display = 'flex';
    
    document.getElementById('queue-timer').innerText = "กำลังเชื่อมต่อคิวค้นหาผู้ฟังจริง...";
    document.getElementById('cloud-mascot-container').innerHTML = cloudSVG.inhale;

    initBreathingGuide();
    
    // จำลองสถานการณ์: ส่งสัญญาณว่าจับคู่สำเร็จหลังจากเข้าหน้าหายใจไป 4 วินาที
    // 💡 (หากคุณทำระบบคิวบน Backend เสร็จ สามารถลบ Timeout ตัวนี้ออกแล้วสั่งรันฟังก์ชัน matchSuccess() จากฝั่ง Backend แทนได้เลย)
    setTimeout(() => {
        matchSuccess();
    }, 4000);
}

function cancelMatching() {
    clearInterval(breathingInterval);
    document.getElementById('cloud-mascot-container').innerHTML = "";
    document.getElementById('role-selection').style.display = 'flex';
    document.getElementById('breathing-companion').style.display = 'none';
    document.getElementById('role-instruction').innerText = 'ยินดีต้อนรับทุกท่าน เข้าสู่การปรึกษาแบบไม่เปิดเผยตัวตน คุณสามารถเลือกได้ว่าวันนี้จะทำอะไร';
    switchView('home-page');
}

function initBreathingGuide() {
    const textElement = document.getElementById('breathing-text');
    const container = document.getElementById('cloud-mascot-container');
    
    textElement.innerText = "หายใจเข้าช้าๆ... 🧘";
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

function matchSuccess() {
    clearInterval(breathingInterval);
    document.getElementById('queue-timer').innerText = "จับคู่สำเร็จ!";
    document.getElementById('breathing-text').innerText = "กำลังพาท่านเข้าสู่ห้องคุยสด...";
    
    setTimeout(() => {
        // ล้างกล่องแชทเก่าออกทั้งหมดเพื่อเริ่มบทสนทนาใหม่
        document.getElementById('chat-messages-container').innerHTML = "";
        
        // คืนค่าหน้าสเตตัสคิวกลับสู่สภาพปกติ
        document.getElementById('cloud-mascot-container').innerHTML = "";
        document.getElementById('role-selection').style.display = 'flex';
        document.getElementById('breathing-companion').style.display = 'none';
        
        switchView('chat-page');
    }, 1500);
}

// ================= 5. ระบบหน้าห้องแชท (Supabase Real-time) =================
function initChatPage() {
    // โหลดมาสคอตน้องก้อนเมฆฝั่งซ้าย
    const container = document.getElementById('chat-cloud-mascot');
    if (container) container.innerHTML = cloudSVG.inhale; 
    
    rotateCloudQuote();
    if(quoteInterval) clearInterval(quoteInterval);
    quoteInterval = setInterval(rotateCloudQuote, 7000);

    // เริ่มระบบดักฟังข้อความ Real-time จาก Supabase
    subscribeToChatRoom();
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

// ฟังก์ชันส่งข้อความแชทไปบันทึกลงฐานข้อมูล Supabase จริง
async function sendChatMessage() {
    const inputField = document.getElementById('chat-input-field');
    
    if (inputField && inputField.value.trim() !== "") {
        const textMessage = inputField.value;
        
        // ตรวจสอบ Role เพื่อตั้งชื่อฝั่งผู้ส่งให้ถูกต้อง
        const senderLabel = (currentRole === 'คนต้องการคำปรึกษา') ? 'คนที่ 1' : 'คนที่ 2';

        // ยิงข้อมูลเข้า Database
        const { error } = await supabase
            .from('messages')
            .insert([
                { 
                    sender: senderLabel, 
                    text: textMessage, 
                    room_id: currentRoomId 
                }
            ]);

        if (error) {
            console.error("เกิดข้อผิดพลาดในการส่งแชท:", error.message);
        } else {
            inputField.value = ""; // เคลียร์ช่องฟิลด์เมื่อส่งสำเร็จ
        }
    }
}

// ฟังก์ชันเปิดท่อเชื่อมต่อสตรีม Real-time เพื่อคอยส่องว่ามีแถวใหม่เพิ่มมาในฐานข้อมูลไหม
function subscribeToChatRoom() {
    // หากมีท่อเชื่อมต่อค้างอยู่ก่อนหน้านี้ให้ทำการปิดตัวเก่าก่อน
    if (supabaseSubscription) {
        supabase.removeChannel(supabaseSubscription);
    }

    supabaseSubscription = supabase
        .channel(`room:${currentRoomId}`)
        .on(
            'postgres_changes', 
            { event: 'INSERT', schema: 'public', table: 'messages', filter: `room_id=eq.${currentRoomId}` }, 
            (payload) => {
                const data = payload.new;
                
                // ค้นหาตำแหน่งเพื่อเปรียบเทียบจัดระเบียบสีฝั่งซ้าย-ขวา
                // กำหนดให้ 'คนต้องการคำปรึกษา' = คนที่ 1 (สีส้ม), 'คนให้คำปรึกษา' = คนที่ 2 (สีฟ้า)
                const myExpectedLabel = (currentRole === 'คนต้องการคำปรึกษา') ? 'คนที่ 1' : 'คนที่ 2';

                if (data.sender === myExpectedLabel) {
                    // ถ้าข้อความนั้นเราเป็นคนเขียนเอง
                    appendMessage(`${data.sender} (คุณ)`, data.text, 'msg-type-1');
                } else {
                    // ถ้าข้อความนั้นมาจากคู่สนทนาอีกฝั่ง
                    appendMessage(data.sender, data.text, 'msg-type-2');
                }
            }
        )
        .subscribe();
}

// ฟังก์ชันเรนเดอร์เนื้อหาบล็อกข้อความลงบน UI
function appendMessage(senderName, text, className) {
    const messagesContainer = document.getElementById('chat-messages-container');
    if (messagesContainer) {
        const newMsg = document.createElement('div');
        newMsg.className = `message ${className}`;
        newMsg.innerHTML = `<span class="user-label">${senderName}:</span> ${text}`;
        
        messagesContainer.appendChild(newMsg);
        messagesContainer.scrollTop = messagesContainer.scrollHeight; // ดันหน้าจอลงมาด้านล่างสุดเสมอ
    }
}

function handleChatKeyPress(event) {
    if (event.key === 'Enter') {
        sendChatMessage();
    }
}

function leaveChat() {
    // ปิดการสุ่มคำคมและตัดสายท่อแชท Real-time ทันทีเพื่อประหยัดการรับส่งข้อมูล
    if(quoteInterval) clearInterval(quoteInterval);
    if(supabaseSubscription) {
        supabase.removeChannel(supabaseSubscription);
        supabaseSubscription = null;
    }
    
    // รีเซ็ตสถานะกล่องแจ้งเตือนฝั่งขวาให้กลับมาปกติ
    const alertBox = document.getElementById('alert-status-text');
    if (alertBox) {
        alertBox.className = 'status-active';
        alertBox.innerHTML = `🟢 สัญญาณปกติ กำลังเชื่อมต่อในห้องสนทนา`;
    }
    
    switchView('home-page');
}
