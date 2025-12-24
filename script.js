let balance = 0;
let currentChip = 5000;
let timeLeft = 20;
let gameState = 'WAIT';
let myBetSide = null; // Cửa mình đã chọn (TAI hoặc XIU)
let betMoney = 0;     // Tổng tiền mình đã cược
let timerLoop;
let adminResult = null;
let spaceHits = 0, lastSpaceTime = 0;

// Admin Space x3
window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        const now = Date.now();
        if (now - lastSpaceTime < 500) spaceHits++; else spaceHits = 1;
        lastSpaceTime = now;
        if (spaceHits >= 3) {
            const panel = document.getElementById('adminPanel');
            panel.style.display = (panel.style.display === 'none') ? 'block' : 'none';
            spaceHits = 0;
        }
    }
});

function setNextResult(res) { adminResult = res; document.getElementById('adminPanel').style.display = 'none'; }
function updateUI() { 
    document.getElementById('balance').innerText = balance.toLocaleString();
    // Reset hiển thị cược
    if (gameState !== 'BETTING') {
        document.getElementById('betTai').innerText = "0";
        document.getElementById('betXiu').innerText = "0";
    }
}

function closeGift() { document.getElementById('giftOverlay').style.display = 'none'; balance = 100000; updateUI(); startRound(); }
function openDeposit() { document.getElementById('depositOverlay').style.display = 'flex'; }
function closeDeposit() { document.getElementById('depositOverlay').style.display = 'none'; balance += 500000; updateUI(); }

function startRound() {
    gameState = 'BETTING'; 
    timeLeft = 20; 
    myBetSide = null; 
    betMoney = 0;
    
    document.querySelectorAll('.bet-zone').forEach(s => s.classList.remove('active', 'winner'));
    updateUI(); // Reset số tiền cược trên bàn về 0

    const bowl = document.getElementById('bowl'); 
    bowl.style.display = 'none'; 
    bowl.style.top = '-8px'; bowl.style.left = '-8px';
    
    document.getElementById('timer-box').style.display = 'flex';
    document.getElementById('topStatus').innerText = "MỜI ĐẶT CƯỢC";
    
    timerLoop = setInterval(() => {
        timeLeft--; 
        document.getElementById('timer').innerText = timeLeft;
        if (timeLeft <= 0) { 
            clearInterval(timerLoop); 
            rollDice(); 
        }
    }, 1000);
}

// LOGIC CƯỢC MỚI: TRỪ TIỀN NGAY & CỘNG DỒN
function placeBet(side) {
    if (gameState !== 'BETTING' || timeLeft <= 5) return;
    
    // Nếu đã cược cửa kia thì chặn
    if (myBetSide && myBetSide !== side) {
        alert("Bạn chỉ được cược 1 cửa!");
        return;
    }

    if (balance < currentChip) {
        alert("Số dư không đủ!");
        return;
    }

    // Trừ tiền ngay lập tức
    balance -= currentChip;
    betMoney += currentChip;
    myBetSide = side;

    updateUI(); // Cập nhật số dư

    // Cập nhật số tiền hiển thị trên bàn
    document.querySelectorAll('.bet-zone').forEach(z => z.classList.remove('active'));
    document.getElementById(`zone-${side}`).classList.add('active');
    
    if (side === 'TAI') {
        document.getElementById('betTai').innerText = betMoney.toLocaleString();
    } else {
        document.getElementById('betXiu').innerText = betMoney.toLocaleString();
    }
}

function selectChip(amount, el) {
    currentChip = amount;
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    el.classList.add('active');
}

function selectAllIn(el) {
    if(balance > 0) {
        selectChip(balance, el);
    }
}

function rollDice() {
    gameState = 'SHAKE'; 
    document.getElementById('timer-box').style.display = 'none';
    document.getElementById('bowl').style.display = 'block';
    
    let res = [];
    if (adminResult === 'TAI') res = [5, 4, 3]; 
    else if (adminResult === 'XIU') res = [1, 2, 2];
    else res = [Math.floor(Math.random()*6)+1, Math.floor(Math.random()*6)+1, Math.floor(Math.random()*6)+1];
    adminResult = null;
    
    document.getElementById('d1').setAttribute('data-val', res[0]);
    document.getElementById('d2').setAttribute('data-val', res[1]);
    document.getElementById('d3').setAttribute('data-val', res[2]);

    document.getElementById('topStatus').innerText = "HÃY NẶN BÁT";
    setupBowlDrag(res);
}

function setupBowlDrag(res) {
    const bowl = document.getElementById('bowl');
    let isDragging = false, startX, startY, initTop, initLeft;

    const start = (e) => {
        isDragging = true;
        const t = e.touches ? e.touches[0] : e;
        startX = t.clientX; startY = t.clientY;
        initTop = parseInt(window.getComputedStyle(bowl).top);
        initLeft = parseInt(window.getComputedStyle(bowl).left);
        bowl.style.cursor = 'grabbing';
    };

    const move = (e) => {
        if (!isDragging) return;
        if(e.cancelable) e.preventDefault();
        const t = e.touches ? e.touches[0] : e;
        let dx = t.clientX - startX, dy = t.clientY - startY;
        bowl.style.left = (initLeft + dx) + "px"; bowl.style.top = (initTop + dy) + "px";
        if (Math.sqrt(dx*dx + dy*dy) > 130) { isDragging = false; bowl.style.display = 'none'; endRound(res); }
    };

    bowl.onmousedown = start; window.onmousemove = move; window.onmouseup = () => isDragging = false;
    bowl.ontouchstart = start; window.ontouchmove = move; window.ontouchend = () => isDragging = false;
}

function endRound(res) {
    const total = res.reduce((a, b) => a + b, 0), win = total >= 11 ? 'TAI' : 'XIU';
    document.getElementById(`zone-${win}`).classList.add('winner');
    
    // Logic trả thưởng: Hoàn vốn + Lãi
    if (myBetSide === win) {
        // Ví dụ: Cược 10k. Balance đã trừ 10k. 
        // Thắng: Nhận lại 10k gốc + 10k lãi = 20k.
        balance += betMoney * 2; 
        document.getElementById('topStatus').innerText = `THẮNG +${(betMoney).toLocaleString()}`;
    } else if (myBetSide) {
        // Thua: Tiền đã trừ lúc đặt cược rồi nên không làm gì cả
        document.getElementById('topStatus').innerText = "THUA!";
    } else {
        document.getElementById('topStatus').innerText = `KẾT QUẢ: ${total}`;
    }
    
    updateUI();
    let dot = document.createElement('div'); dot.className = `dot ${win.toLowerCase()}`;
    document.getElementById('history-dots').appendChild(dot);
    setTimeout(startRound, 5000);
}