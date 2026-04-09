
        const hiraganaData = [
            { hiragana: "あ", katakana: "ア", romaji: "a" },
            { hiragana: "い", katakana: "イ", romaji: "i" },
            { hiragana: "う", katakana: "ウ", romaji: "u" },
            { hiragana: "え", katakana: "エ", romaji: "e" },
            { hiragana: "お", katakana: "オ", romaji: "o" },
            { hiragana: "か", katakana: "カ", romaji: "ka" },
            { hiragana: "き", katakana: "キ", romaji: "ki" },
            { hiragana: "く", katakana: "ク", romaji: "ku" },
            { hiragana: "け", katakana: "ケ", romaji: "ke" },
            { hiragana: "こ", katakana: "コ", romaji: "ko" },
            { hiragana: "さ", katakana: "サ", romaji: "sa" },
            { hiragana: "し", katakana: "シ", romaji: "shi" },
            { hiragana: "す", katakana: "ス", romaji: "su" },
            { hiragana: "せ", katakana: "セ", romaji: "se" },
            { hiragana: "そ", katakana: "ソ", romaji: "so" },
            { hiragana: "た", katakana: "タ", romaji: "ta" },
            { hiragana: "ち", katakana: "チ", romaji: "chi" },
            { hiragana: "つ", katakana: "ツ", romaji: "tsu" },
            { hiragana: "て", katakana: "テ", romaji: "te" },
            { hiragana: "と", katakana: "ト", romaji: "to" },
            { hiragana: "な", katakana: "ナ", romaji: "na" },
            { hiragana: "に", katakana: "ニ", romaji: "ni" },
            { hiragana: "ぬ", katakana: "ヌ", romaji: "nu" },
            { hiragana: "ね", katakana: "ネ", romaji: "ne" },
            { hiragana: "の", katakana: "ノ", romaji: "no" }
        ];

        let gameMode = 'single';
        let currentLevel = 0;
        let selectedCards = [];
        let isPaused = false;
        let usedStudents = [];
        let gameData = JSON.parse(localStorage.getItem('gameData')) || {
            level: 0,
            usedHiragana: []
        };
        let usedHiragana = gameData.usedHiragana || [];

        let startTime = null;
        let timerInterval = null;
        let elapsedTime = 0;
        let singleTimerRunning = false;
        let currentStudent = null;
        let errorCount = 0;
        let studentStats = JSON.parse(localStorage.getItem('studentStats')) || {};
        let pkPlayers = [];
        let pkGameFinished = false;

        const correctSound = document.getElementById('correctSound');
        const wrongSound = document.getElementById('wrongSound');

        function setGameMode(mode) {
            resetTimer();
            pkPlayers.forEach(player => clearInterval(player.timerInterval));
            gameMode = mode;
            isPaused = false;
            selectedCards = [];
            pkGameFinished = false;
            document.getElementById('gameBoard').innerHTML = '';
            document.getElementById('pkBoard1').innerHTML = '';
            document.getElementById('pkBoard2').innerHTML = '';
            initPkPlayers();
            updateModeButtons();
            updateLayout();
            resetPauseButton();
            closeModal();
            closeConfirmModal();
            closePkResultModal();
        }

        function updateModeButtons() {
            document.getElementById('singleModeBtn').classList.toggle('active', gameMode === 'single');
            document.getElementById('pkModeBtn').classList.toggle('active', gameMode === 'pk');
        }

        function updateLayout() {
            const isPkMode = gameMode === 'pk';
            document.getElementById('singleStats').classList.toggle('hidden', isPkMode);
            document.getElementById('pkStats').classList.toggle('hidden', !isPkMode);
            document.getElementById('gameBoard').classList.toggle('hidden', isPkMode);
            document.getElementById('pkBoardArea').style.display = isPkMode ? 'grid' : 'none';

            if (isPkMode) {
                document.getElementById('progressLabel').textContent = '👥 模式';
                document.getElementById('currentLevel').textContent = '双人PK';
                document.getElementById('progressSuffix').textContent = '';
            } else {
                updateLevelDisplay();
            }
        }

        function resetPauseButton() {
            document.getElementById('pauseBtn').innerHTML = '⏸️ 暂停';
        }

        function startTimer() {
            clearInterval(timerInterval);
            startTime = Date.now() - elapsedTime;
            singleTimerRunning = true;
            updateSingleTimerDisplay();
            timerInterval = setInterval(updateSingleTimerDisplay, 1000);
        }

        function pauseTimer() {
            if (!singleTimerRunning) return;
            elapsedTime = Date.now() - startTime;
            singleTimerRunning = false;
            clearInterval(timerInterval);
        }

        function resetTimer() {
            clearInterval(timerInterval);
            startTime = null;
            timerInterval = null;
            elapsedTime = 0;
            singleTimerRunning = false;
            errorCount = 0;
            document.getElementById('timer').textContent = 0;
            document.getElementById('errors').textContent = 0;
            document.getElementById('score').textContent = 0;
        }

        function updateSingleTimerDisplay() {
            document.getElementById('timer').textContent = getSingleElapsedSeconds();
        }

        function getSingleElapsedSeconds() {
            if (singleTimerRunning) {
                return Math.floor((Date.now() - startTime) / 1000);
            }
            return Math.floor(elapsedTime / 1000);
        }

        function createPkPlayer(id) {
            return {
                id,
                name: `玩家${id}`,
                boardId: `pkBoard${id}`,
                selectedCards: [],
                errorCount: 0,
                score: 100,
                elapsedMs: 0,
                startTime: null,
                timerInterval: null,
                running: false,
                completed: false
            };
        }

        function initPkPlayers() {
            pkPlayers = [createPkPlayer(1), createPkPlayer(2)];
            pkGameFinished = false;
            updatePkStats();
        }

        function startPkTimer(player) {
            clearInterval(player.timerInterval);
            player.startTime = Date.now() - player.elapsedMs;
            player.running = true;
            updatePkPlayerStat(player);
            player.timerInterval = setInterval(() => updatePkPlayerStat(player), 1000);
        }

        function pausePkTimer(player) {
            if (!player.running) return;
            player.elapsedMs = Date.now() - player.startTime;
            player.running = false;
            clearInterval(player.timerInterval);
        }

        function stopPkTimer(player) {
            if (player.running) {
                player.elapsedMs = Date.now() - player.startTime;
            }
            player.running = false;
            clearInterval(player.timerInterval);
            updatePkPlayerStat(player);
        }

        function getPkElapsedSeconds(player) {
            if (player.running) {
                return Math.floor((Date.now() - player.startTime) / 1000);
            }
            return Math.floor(player.elapsedMs / 1000);
        }

        function updatePkPlayerStat(player) {
            const timeUsed = getPkElapsedSeconds(player);
            player.score = calculateScore(timeUsed, player.errorCount);
            document.getElementById(`pkTime${player.id}`).textContent = timeUsed;
            document.getElementById(`pkErrors${player.id}`).textContent = player.errorCount;
            document.getElementById(`pkScore${player.id}`).textContent = player.score;
            document.getElementById(`pkStatus${player.id}`).textContent = player.completed ? '已完成' : (player.startTime === null ? '未开始' : '进行中');
        }

        function updatePkStats() {
            pkPlayers.forEach(updatePkPlayerStat);
        }

        function calculateScore(time, errors) {
            const maxScore = 100;
            const timePenalty = Math.min(time * 0.2, 50);
            const errorPenalty = Math.min(errors * 2, 50);
            return Math.max(0, Math.round(maxScore - timePenalty - errorPenalty));
        }

        function updateStats() {
            if (!currentStudent) return;

            const timeUsed = getSingleElapsedSeconds();
            const score = calculateScore(timeUsed, errorCount);

            studentStats[currentStudent] = studentStats[currentStudent] || {
                levelsCompleted: 0,
                totalTime: 0,
                totalErrors: 0,
                bestScore: 0
            };

            const stats = studentStats[currentStudent];
            stats.levelsCompleted = currentLevel;
            stats.totalTime += timeUsed;
            stats.totalErrors += errorCount;
            stats.bestScore = Math.max(stats.bestScore, score);

            document.getElementById('score').textContent = score;
            localStorage.setItem('studentStats', JSON.stringify(studentStats));
        }

        function showStats() {
            const rows = Object.entries(studentStats).map(([name, stats]) => `
                <tr>
                    <td>${name}</td>
                    <td>${stats.levelsCompleted}</td>
                    <td>${stats.totalTime}s</td>
                    <td>${stats.totalErrors}</td>
                    <td>${stats.bestScore}</td>
                </tr>
            `).join('');

            const statsContent = document.getElementById('statsContent');
            statsContent.innerHTML = `
                <table class="stats-table">
                    <tr>
                        <th>姓名</th>
                        <th>完成关卡</th>
                        <th>总用时</th>
                        <th>总错误</th>
                        <th>最高得分</th>
                    </tr>
                    ${rows || '<tr><td colspan="5">暂无成绩数据</td></tr>'}
                </table>
            `;
            document.getElementById('statsModal').style.display = 'block';
        }

        function closeStatsModal() {
            document.getElementById('statsModal').style.display = 'none';
        }

        function exportStats() {
            const csvContent = [
                '姓名,完成关卡,总用时(秒),总错误数,最高得分',
                ...Object.entries(studentStats).map(([name, stats]) =>
                    `${name},${stats.levelsCompleted},${stats.totalTime},${stats.totalErrors},${stats.bestScore}`)
            ].join('\n');

            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = `学生成绩_${new Date().toISOString().slice(0, 10)}.csv`;
            link.click();
        }

        function startChallenge() {
            currentStudent = document.getElementById('studentName').textContent;
            currentLevel = 1;
            selectedCards = [];
            resetTimer();
            startTimer();
            closeModal();
            generateCards();
            updateLevelDisplay();
        }

        function closeModal() {
            document.getElementById('studentModal').style.display = 'none';
        }

        function closePkResultModal() {
            document.getElementById('pkResultModal').style.display = 'none';
        }

        function getSingleRoundChars() {
            const availableChars = hiraganaData.filter(char => !usedHiragana.includes(char.hiragana));
            let selectedChars = [];

            if (availableChars.length >= 10) {
                selectedChars = shuffleArray([...availableChars]).slice(0, 10);
                usedHiragana.push(...selectedChars.map(char => char.hiragana));
            } else {
                selectedChars = shuffleArray([...availableChars]);
                const remaining = 10 - selectedChars.length;
                usedHiragana.push(...selectedChars.map(char => char.hiragana));

                const remainingPool = hiraganaData.filter(char =>
                    !selectedChars.some(selected => selected.hiragana === char.hiragana)
                );

                if (remainingPool.length >= remaining) {
                    selectedChars.push(...shuffleArray([...remainingPool]).slice(0, remaining));
                } else if (remainingPool.length > 0) {
                    selectedChars.push(...Array.from({ length: remaining }, (_, index) =>
                        remainingPool[index % remainingPool.length]
                    ));
                }
            }

            gameData.usedHiragana = usedHiragana;
            localStorage.setItem('gameData', JSON.stringify(gameData));
            return selectedChars;
        }

        function getPkRoundChars() {
            return shuffleArray([...hiraganaData]).slice(0, 10);
        }

        function buildCards(selectedChars) {
            const cards = [];
            selectedChars.forEach(char => {
                cards.push({ ...char, type: 'hiragana' });
                cards.push({ ...char, type: 'katakana' });
                cards.push({ ...char, type: 'romaji' });
            });
            return shuffleArray(cards);
        }

        function renderBoard(boardElement, cards, onClick) {
            boardElement.innerHTML = '';
            cards.forEach(char => {
                const card = document.createElement('div');
                card.className = 'card';
                card.textContent = char[char.type];
                card.dataset.char = JSON.stringify(char);
                card.onclick = () => onClick(card);
                boardElement.appendChild(card);
            });
        }

        function generateCards() {
            renderBoard(document.getElementById('gameBoard'), buildCards(getSingleRoundChars()), selectCard);
        }

        function generatePkBoard(player) {
            renderBoard(document.getElementById(player.boardId), buildCards(getPkRoundChars()), card => selectPkCard(player.id, card));
        }

        function selectCard(card) {
            if (isPaused || card.classList.contains('selected') || card.style.visibility === 'hidden') return;

            card.classList.add('selected');
            selectedCards.push(card);
            
            if (selectedCards.length === 3) {
                checkMatch();
            }
        }

        function checkMatch() {
            const chars = selectedCards.map(card => JSON.parse(card.dataset.char));
            const isValid = chars.every(char =>
                char.hiragana === chars[0].hiragana &&
                char.katakana === chars[0].katakana &&
                char.romaji === chars[0].romaji
            );

            if (!isValid) {
                errorCount++;
                document.getElementById('errors').textContent = errorCount;
                selectedCards.forEach(card => card.classList.remove('selected'));
                wrongSound.play();
            } else {
                selectedCards.forEach(card => {
                    card.classList.remove('selected');
                    card.style.visibility = 'hidden';
                });
                correctSound.play();
                checkLevelComplete();
            }
            selectedCards = [];
        }

        function selectPkCard(playerId, card) {
            const player = pkPlayers.find(item => item.id === playerId);
            if (!player || isPaused || pkGameFinished || player.completed) return;
            if (card.classList.contains('selected') || card.style.visibility === 'hidden') return;

            card.classList.add('selected');
            player.selectedCards.push(card);

            if (player.selectedCards.length === 3) {
                checkPkMatch(player);
            }
        }

        function checkPkMatch(player) {
            const chars = player.selectedCards.map(card => JSON.parse(card.dataset.char));
            const isValid = chars.every(char =>
                char.hiragana === chars[0].hiragana &&
                char.katakana === chars[0].katakana &&
                char.romaji === chars[0].romaji
            );

            if (!isValid) {
                player.errorCount++;
                player.selectedCards.forEach(card => card.classList.remove('selected'));
                wrongSound.play();
            } else {
                player.selectedCards.forEach(card => {
                    card.classList.remove('selected');
                    card.style.visibility = 'hidden';
                });
                correctSound.play();
                checkPkBoardComplete(player);
            }

            player.selectedCards = [];
            updatePkPlayerStat(player);
        }

        function checkLevelComplete() {
            const remaining = document.querySelectorAll('#gameBoard .card:not([style*="visibility: hidden"])').length;
            if (remaining !== 0) return;

            updateStats();
            pauseTimer();
            currentLevel++;
            gameData.level = currentLevel;
            localStorage.setItem('gameData', JSON.stringify(gameData));
            updateLevelDisplay();

            if (currentLevel <= 5) {
                showStudentModal();
            } else {
                alert('🎉 恭喜通关！所有关卡已完成！🌸');
            }
        }

        function checkPkBoardComplete(player) {
            const remaining = document.querySelectorAll(`#${player.boardId} .card:not([style*="visibility: hidden"])`).length;
            if (remaining !== 0) return;

            player.completed = true;
            stopPkTimer(player);
            updatePkPlayerStat(player);
            checkPkGameComplete();
        }

        function checkPkGameComplete() {
            if (!pkPlayers.length || !pkPlayers.every(player => player.completed)) return;

            pkGameFinished = true;
            const [player1, player2] = pkPlayers;
            const player1Time = getPkElapsedSeconds(player1);
            const player2Time = getPkElapsedSeconds(player2);

            let resultText = '';
            if (player1.score > player2.score) {
                resultText = `玩家1获胜！<br>得分 ${player1.score} 比 ${player2.score}`;
            } else if (player2.score > player1.score) {
                resultText = `玩家2获胜！<br>得分 ${player2.score} 比 ${player1.score}`;
            } else if (player1Time < player2Time) {
                resultText = `双方同分，玩家1用时更少获胜！<br>${player1Time}秒 比 ${player2Time}秒`;
            } else if (player2Time < player1Time) {
                resultText = `双方同分，玩家2用时更少获胜！<br>${player2Time}秒 比 ${player1Time}秒`;
            } else {
                resultText = `双方平局！<br>得分都是 ${player1.score}，用时都是 ${player1Time} 秒`;
            }

            document.getElementById('pkResultContent').innerHTML = resultText;
            document.getElementById('pkResultModal').style.display = 'block';
        }

        function getUniqueStudent() {
            const students = JSON.parse(localStorage.getItem('students')) || [];
            const available = students.filter(s => !usedStudents.includes(s));
            
            if (available.length === 0) {
                alert('所有学生都已参与过游戏，请重新导入学生名单！');
                return null;
            }
            
            const student = available[Math.floor(Math.random() * available.length)];
            usedStudents.push(student);
            return student;
        }

        function showStudentModal() {
            const student = getUniqueStudent();
            if (!student) return;
            document.getElementById('studentName').textContent = student;
            document.getElementById('displayLevel').textContent = currentLevel || 1;
            document.getElementById('studentModal').style.display = 'block';
        }

        function startSingleGame() {
            currentLevel = gameData.level || 0;
            updateLevelDisplay();
            if (currentLevel === 0) {
                showStudentModal();
            } else {
                resetTimer();
                selectedCards = [];
                startTimer();
                generateCards();
            }
        }

        function startPkGame() {
            resetTimer();
            selectedCards = [];
            initPkPlayers();
            pkPlayers.forEach(player => {
                generatePkBoard(player);
                startPkTimer(player);
            });
        }

        function startGame() {
            closePkResultModal();
            closeModal();
            isPaused = false;
            resetPauseButton();
            updateLayout();

            if (gameMode === 'pk') {
                startPkGame();
            } else {
                startSingleGame();
            }
        }

        function togglePause() {
            isPaused = !isPaused;

            if (gameMode === 'pk') {
                pkPlayers.forEach(player => {
                    if (isPaused) {
                        pausePkTimer(player);
                    } else if (!player.completed && (player.startTime !== null || player.elapsedMs > 0)) {
                        startPkTimer(player);
                    }
                });
            } else if (isPaused) {
                pauseTimer();
            } else if (startTime !== null || elapsedTime > 0) {
                startTimer();
            }

            document.getElementById('pauseBtn').innerHTML = isPaused ? '▶️ 继续' : '⏸️ 暂停';
            alert(isPaused ? '⏸️ 游戏已暂停' : '▶️ 游戏继续');
        }

        function updateLevelDisplay() {
            document.getElementById('progressLabel').textContent = '❤️ 关卡';
            document.getElementById('currentLevel').textContent = currentLevel;
            document.getElementById('progressSuffix').textContent = '/5';
            document.getElementById('displayLevel').textContent = currentLevel || 1;
        }

        function showConfirmModal() {
            document.getElementById('confirmModal').style.display = 'block';
        }

        function closeConfirmModal() {
            document.getElementById('confirmModal').style.display = 'none';
        }

        function confirmRestart() {
            resetTimer();
            pkPlayers.forEach(player => clearInterval(player.timerInterval));
            try {
                localStorage.removeItem('gameData');
                localStorage.removeItem('studentStats');
            } catch (error) {
                console.error('Error removing data from localStorage:', error);
            }
            currentLevel = 0;
            currentStudent = null;
            selectedCards = [];
            usedStudents = [];
            usedHiragana = [];
            gameData = { level: 0, usedHiragana: [] };
            studentStats = {};
            pkPlayers = [];
            pkGameFinished = false;
            isPaused = false;
            document.getElementById('gameBoard').innerHTML = '';
            document.getElementById('pkBoard1').innerHTML = '';
            document.getElementById('pkBoard2').innerHTML = '';
            resetPauseButton();
            if (gameMode === 'pk') {
                initPkPlayers();
            } else {
                updateLevelDisplay();
            }
            updateLayout();
            closeConfirmModal();
            closePkResultModal();

            if (gameMode !== 'pk') {
                showStudentModal();
            }
        }

        document.getElementById('studentFile').addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();

            reader.onload = function(event) {
                try {
                    let text = event.target.result;
                    if (text.charCodeAt(0) === 0xFEFF) text = text.substr(1);
                    const students = text.split('\n').map(student => student.trim()).filter(Boolean);
                    localStorage.setItem('students', JSON.stringify(students));
                    alert('🎉 学生名单导入成功！✨');
                } catch (error) {
                    console.error('文件导入出错:', error);
                    alert('😢 学生名单导入失败，请检查文件格式。');
                }
            };

            reader.onerror = function() {
                console.error('文件读取出错:', reader.error);
                alert('😢 读取文件时发生错误，请重试。');
            };

            reader.readAsText(file, 'UTF-8');
        });

        function shuffleArray(array) {
            for (let i = array.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [array[i], array[j]] = [array[j], array[i]];
            }
            return array;
        }

        initPkPlayers();
        updateModeButtons();
        updateLayout();
    
