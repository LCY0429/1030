// 測驗系統狀態
let quizState = 'loading'; // loading, quizzing, finished, error
let questionsTable;        // 儲存 CSV 載入的 p5.Table 物件
let questions = [];        // 儲存整理後的題庫陣列
let currentQIndex = 0;     // 目前問題索引
let score = 0;             // 學生分數
let isAnimating = false;   // 控制是否正在進行特效動畫
let selectedOption = null; // 儲存選中的選項 (A, B, C, D)
let animationTimer = 0;    // 用於控制動畫時間

// 特效相關變數
let cursorParticles = [];  // 游標拖尾粒子
let optionRects = [];      // 選項按鈕的繪圖資訊 (x, y, w, h)
let resultAnimationTimer = 0; // 結果動畫計時器
let resultText = "";       // 結果頁面顯示的文字
let totalScore = 0;        // 總題數

// --- 預載入：載入題庫 CSV ---
function preload() {
    // 載入 data/questions.csv 檔案。使用 'csv' 格式，且假設第一行是 'header'
    // loadTable 會自動處理雙引號內的逗號
    questionsTable = loadTable('questions.csv', 'csv', 'header', (table) => {
        // 檢查是否成功載入
        if (table.getRowCount() > 0) {
            totalScore = table.getRowCount();
            for (let i = 0; i < table.getRowCount(); i++) {
                let row = table.getRow(i);
                questions.push({
                    question: row.get('question'),
                    options: [
                        { label: 'A', text: row.get('optionA') },
                        { label: 'B', text: row.get('optionB') },
                        { label: 'C', text: row.get('optionC') },
                        { label: 'D', text: row.get('optionD') }
                    ],
                    // 正確答案
                    answer: row.get('answer') 
                });
            }
            quizState = 'quizzing'; // 載入成功，開始測驗
        } else {
            quizState = 'error'; // 載入失敗或檔案空白
        }
    }, (error) => {
        console.error("載入 CSV 失敗:", error);
        quizState = 'error';
    });
}

// --- 初始化設定 ---
function setup() {
    createCanvas(800, 600);
    // 隱藏 p5.js 預設游標
    noCursor();
    textAlign(CENTER, CENTER);
    textSize(20);
}

// --- 主繪圖迴圈 ---
function draw() {
    background(255);

    // 顯示自訂游標特效
    drawCursorEffect();

    switch (quizState) {
        case 'loading':
            drawLoadingScreen();
            break;
        case 'quizzing':
            drawQuizScreen();
            break;
        case 'finished':
            drawResultScreen();
            break;
        case 'error':
            drawErrorScreen();
            break;
    }
}

// --- 繪圖函式：讀取中 ---
function drawLoadingScreen() {
    fill(50);
    textSize(32);
    text("載入題庫中... 請稍候。", width / 2, height / 2);
}

// --- 繪圖函式：錯誤 ---
function drawErrorScreen() {
    fill(200, 0, 0);
    textSize(32);
    text("錯誤：無法載入題庫檔案！", width / 2, height / 2);
}

// --- 繪圖函式：測驗中 ---
function drawQuizScreen() {
    let q = questions[currentQIndex];

    // 1. 繪製問題編號和分數
    fill(50);
    textSize(24);
    textAlign(LEFT);
    text(`第 ${currentQIndex + 1} / ${totalScore} 題`, 50, 30);
    textAlign(RIGHT);
    text(`分數: ${score} / ${totalScore}`, width - 50, 30);
    textAlign(CENTER, CENTER);

    // 2. 繪製問題內容
    textSize(30);
    text(q.question, width / 2, 120);

    // 3. 繪製選項
    let startY = 200;
    let buttonH = 60;
    optionRects = []; // 重置選項按鈕位置

    for (let i = 0; i < q.options.length; i++) {
        let opt = q.options[i];
        let x = width / 2 - 300;
        let y = startY + i * (buttonH + 20);
        let w = 600;
        let h = buttonH;

        optionRects.push({ x: x, y: y, w: w, h: h, label: opt.label, text: opt.text });

        let isHover = mouseX > x && mouseX < x + w && mouseY > y && mouseY < y + h;
        let isSelected = selectedOption === opt.label;
        let isCorrectOption = (opt.text === q.answer); // 正確答案的選項

        // 選項區塊顏色和特效
        if (isAnimating) {
            // 答案判斷特效
            if (isSelected) {
                // 選中答案的閃爍效果
                fill(frameCount % 10 < 5 ? (isCorrectOption ? color(100, 255, 100) : color(255, 100, 100)) : color(200));
            } else if (isCorrectOption) {
                // 正確答案的閃爍提示
                fill(frameCount % 10 < 5 ? color(100, 255, 100, 150) : color(240));
            } else {
                fill(240); 
            }
        } else if (isHover) {
            // 滑鼠懸停特效
            fill(220, 240, 255); 
        } else {
            fill(240);
        }

        stroke(50);
        strokeWeight(2);
        rect(x, y, w, h, 10); // 圓角矩形

        // 繪製選項文字
        fill(50);
        textSize(20);
        textAlign(LEFT, CENTER);
        text(`${opt.label}. ${opt.text}`, x + 20, y + h / 2);
        textAlign(CENTER, CENTER);
    }
}

// --- 繪圖函式：結果畫面 ---
function drawResultScreen() {
    // 1. 繪製最終分數
    fill(50);
    textSize(40);
    text(`測驗結束！您的總分是: ${score} / ${totalScore}`, width / 2, height / 4);

    // 2. 根據分數顯示不同動畫/鼓勵畫面
    let percentage = score / totalScore;
    let cheerColor;

    if (percentage === 1.0) {
        resultText = "🥇 太棒了！飲食均衡大師！100分！";
        cheerColor = color(255, 215, 0); // 金色
        drawPraiseAnimation(cheerColor);
    } else if (percentage >= 0.6) {
        resultText = "👍 表現優異！繼續保持均衡飲食的好習慣！";
        cheerColor = color(0, 150, 255); // 藍色
        drawEncouragementAnimation(cheerColor);
    } else {
        resultText = "🌟 不錯的開始！再接再厲，多學習均衡飲食知識！";
        cheerColor = color(255, 100, 100); // 紅色
        drawEncouragementAnimation(cheerColor);
    }

    // 3. 繪製鼓勵文字
    fill(cheerColor);
    textSize(36);
    text(resultText, width / 2, height / 2);
    
    // 4. 重玩按鈕
    let btnW = 150, btnH = 50;
    let btnX = width / 2 - btnW / 2;
    let btnY = height * 0.75;
    
    let isHover = mouseX > btnX && mouseX < btnX + btnW && mouseY > btnY && mouseY < btnY + btnH;
    
    fill(isHover ? 100 : 200);
    stroke(50);
    rect(btnX, btnY, btnW, btnH, 10);
    
    fill(50);
    textSize(20);
    text("重新測驗", width / 2, btnY + btnH / 2);
}

// --- 動畫函式：高分稱讚動畫 (彩虹粒子爆發) ---
function drawPraiseAnimation(c) {
    resultAnimationTimer++;
    // 在畫面中央產生爆發粒子
    if (resultAnimationTimer === 1) { 
        for (let i = 0; i < 100; i++) {
            cursorParticles.push(new Particle(width / 2, height / 2, true));
        }
    }
    
    // 更新並繪製粒子
    for (let i = cursorParticles.length - 1; i >= 0; i--) {
        cursorParticles[i].update();
        cursorParticles[i].display();
        // 只有滿分動畫會持續產生少量新粒子
        if (resultAnimationTimer % 20 === 0 && resultAnimationTimer < 200) {
             cursorParticles.push(new Particle(width / 2, height / 2, true));
        }
        if (cursorParticles[i].isFinished()) {
            cursorParticles.splice(i, 1);
        }
    }
}

// --- 動畫函式：鼓勵動畫 (跳動愛心) ---
function drawEncouragementAnimation(c) {
    
    push();
    translate(width / 2, height * 0.65);
    // 根據時間產生縮放的跳動效果
    let scaleFactor = 1 + sin(frameCount * 0.1) * 0.1;
    scale(scaleFactor);
    
    // 繪製愛心
    fill(c);
    noStroke();
    
    // 愛心形狀
    beginShape();
    vertex(0, 0);
    bezierVertex(50, -50, 100, 25, 0, 100);
    bezierVertex(-100, 25, -50, -50, 0, 0);
    endShape(CLOSE);
    
    pop();
}


// --- 游標特效 ---
function drawCursorEffect() {
    // 產生新的游標拖尾粒子
    // 只有在非動畫/非結果頁面時產生游標粒子
    if (!isAnimating && quizState === 'quizzing' && frameCount % 3 === 0) {
        cursorParticles.push(new Particle(mouseX, mouseY));
    }

    // 更新並繪製游標粒子
    for (let i = cursorParticles.length - 1; i >= 0; i--) {
        cursorParticles[i].update();
        cursorParticles[i].display();
        if (cursorParticles[i].isFinished()) {
            cursorParticles.splice(i, 1);
        }
    }

    // 繪製主要的游標點
    if (quizState !== 'finished') {
        noStroke();
        fill(255, 50, 100, 200); // 半透明紅色圓圈
        ellipse(mouseX, mouseY, 15, 15);
    }
}


// --- 粒子類別 (用於游標和稱讚動畫) ---
class Particle {
    constructor(x, y, isPraise = false) {
        this.position = createVector(x, y);
        this.velocity = isPraise 
            ? p5.Vector.random2D().mult(random(3, 8)) // 稱讚動畫：向四面八方散開
            : p5.Vector.random2D().mult(random(0.5, 1.5)); // 游標特效：微小隨機移動
        this.lifespan = 255;
        this.size = isPraise ? random(5, 15) : random(3, 8);
        this.c = isPraise ? color(random(255), random(255), random(255), this.lifespan) : color(0, 100, 200, this.lifespan); // 稱讚用彩虹色，游標用藍色
    }

    update() {
        this.position.add(this.velocity);
        this.lifespan -= (this.isPraise ? 3 : 8); // 稱讚粒子活久一點
        this.c.setAlpha(this.lifespan);
    }

    display() {
        noStroke();
        fill(this.c);
        ellipse(this.position.x, this.position.y, this.size, this.size);
    }

    isFinished() {
        return this.lifespan < 0;
    }
}


// --- 滑鼠點擊事件 ---
function mouseClicked() {
    if (isAnimating) return; // 動畫中不接受點擊

    if (quizState === 'quizzing') {
        // 檢查是否點擊了選項
        for (let rect of optionRects) {
            if (mouseX > rect.x && mouseX < rect.x + rect.w && mouseY > rect.y && mouseY < rect.y + rect.h) {
                // 選中選項，進入答案判斷和特效階段
                selectedOption = rect.label;
                checkAnswer(rect.label);
                break;
            }
        }
    } else if (quizState === 'finished') {
        // 檢查是否點擊了重玩按鈕
        let btnW = 150, btnH = 50;
        let btnX = width / 2 - btnW / 2;
        let btnY = height * 0.75;
        if (mouseX > btnX && mouseX < btnX + btnW && mouseY > btnY && mouseY < btnY + btnH) {
            resetQuiz();
        }
    }
}

// --- 答案判斷與處理 ---
function checkAnswer(optionLabel) {
    isAnimating = true;
    let currentQ = questions[currentQIndex];
    let selectedText = currentQ.options.find(opt => opt.label === optionLabel).text;
    let isCorrect = selectedText === currentQ.answer;

    if (isCorrect) {
        score++;
    }

    // 顯示答案特效 (閃爍或短暫停留)
    setTimeout(() => {
        isAnimating = false;
        selectedOption = null; // 清除選中的選項
        moveToNextQuestion();
    }, 1500); // 特效顯示 1.5 秒
}

// --- 跳至下一題或結束 ---
function moveToNextQuestion() {
    currentQIndex++;
    if (currentQIndex < questions.length) {
        // 繼續下一題
    } else {
        // 測驗結束
        quizState = 'finished';
        resultAnimationTimer = 0; // 重置動畫計時器
        cursorParticles = []; // 清空游標粒子 (為結果動畫做準備)
    }
}

// --- 重置測驗 ---
function resetQuiz() {
    quizState = 'quizzing';
    currentQIndex = 0;
    score = 0;
    isAnimating = false;
    selectedOption = null;
    cursorParticles = []; // 清空所有粒子
    resultAnimationTimer = 0;
}